const express = require('express');
const multer = require('multer');
const { supabase } = require('../config/supabase');
const { authenticateFirebaseToken } = require('../middleware/auth');
const { uploadResumeBuffer } = require('../config/cloudinary');
const { parseResumePdf } = require('../utils/resumeParser');

const router = express.Router();

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const isAllowedMime = ALLOWED_MIME_TYPES.has(file.mimetype);
    const isPdfByExt = file.originalname?.toLowerCase().endsWith('.pdf');
    if (isAllowedMime || (file.mimetype === 'application/octet-stream' && isPdfByExt)) {
      return cb(null, true);
    }
    return cb(new Error('Only PDF or image files (PNG, JPG, WebP) up to 5 MB are allowed.'));
  },
});

router.use(authenticateFirebaseToken);

// Get the authenticated user's background profile
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', req.user.uid)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({ profile: data || null });
  } catch (err) {
    console.error('Error fetching profile:', err);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
});

// Create or update the authenticated user's background profile
router.put('/', async (req, res) => {
  const payload = {
    user_id: req.user.uid,
    name: String(req.body.name ?? '').trim(),
    email: String(req.body.email ?? '').trim(),
    education: String(req.body.education ?? '').trim(),
    companies: String(req.body.companies ?? '').trim(),
    skills: String(req.body.skills ?? '').trim(),
    interests: String(req.body.interests ?? '').trim(),
    goal: String(req.body.goal ?? '').trim(),
    background: String(req.body.background ?? '').slice(0, 30000),
    updated_at: new Date().toISOString(),
  };

  if (typeof req.body.resume_url === 'string') {
    payload.resume_url = req.body.resume_url.trim();
  }
  if (typeof req.body.resume_file_name === 'string') {
    payload.resume_file_name = req.body.resume_file_name.trim();
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({ profile: data });
  } catch (err) {
    console.error('Error saving profile:', err);
    return res.status(500).json({ error: 'Failed to save profile' });
  }
});

// Upload resume (PDF or image up to 5 MB) to Cloudinary and store URL in Supabase
router.post('/resume', (req, res) => {
  upload.single('resume')(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size exceeds the 5 MB limit.' });
      }
      return res.status(400).json({ error: uploadErr.message || 'Invalid file upload.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Please select a PDF or image file to upload.' });
    }

    const isPdf =
      req.file.mimetype === 'application/pdf' ||
      req.file.originalname.toLowerCase().endsWith('.pdf');
    const safeUid = req.user.uid.replace(/[^a-zA-Z0-9_-]/g, '_');
    const publicId = isPdf ? `resume-${safeUid}-${Date.now()}.pdf` : `resume-${safeUid}-${Date.now()}`;

    try {
      const now = new Date().toISOString();

      // Verify Supabase tables exist and ensure user record exists before uploading to Cloudinary
      const { error: userUpsertError } = await supabase
        .from('users')
        .upsert(
          {
            id: req.user.uid,
            email: req.user.email,
            full_name: req.user.name,
            avatar_url: req.user.picture,
            updated_at: now,
          },
          { onConflict: 'id' }
        );

      if (userUpsertError) {
        console.error('Error syncing user before resume upload:', userUpsertError);
        const message =
          userUpsertError.code === 'PGRST205'
            ? 'Supabase tables are missing. Run Backend/schema.sql in your Supabase SQL Editor.'
            : `Failed to sync user in database: ${userUpsertError.message}`;
        return res.status(500).json({ error: message });
      }

      const { data: existingProfile, error: lookupError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', req.user.uid)
        .maybeSingle();

      if (lookupError) {
        console.error('Error checking existing profile:', lookupError);
        const message =
          lookupError.code === 'PGRST205'
            ? 'Supabase table "profiles" is missing. Run Backend/schema.sql in your Supabase SQL Editor.'
            : `Failed to check user profile in database: ${lookupError.message}`;
        return res.status(500).json({ error: message });
      }

      let extracted = {
        name: '',
        email: '',
        education: '',
        companies: '',
        skills: '',
        interests: '',
        goal: '',
        background: '',
      };

      if (isPdf) {
        try {
          extracted = await parseResumePdf(req.file.buffer);
        } catch (parseErr) {
          console.warn('PDF text extraction skipped:', parseErr.message);
        }
      }

      const result = await uploadResumeBuffer(req.file.buffer, {
        publicId,
        resourceType: isPdf ? 'raw' : 'image',
      });

      const resumeUrl = result.secure_url;
      const resumeFileName = String(req.file.originalname || (isPdf ? 'resume.pdf' : 'resume')).slice(0, 255);

      let savedProfile = null;
      if (existingProfile) {
        const updates = {
          resume_url: resumeUrl,
          resume_file_name: resumeFileName,
          updated_at: now,
        };

        if (!existingProfile.name && (extracted.name || req.user.name)) {
          updates.name = extracted.name || req.user.name;
        }
        if (!existingProfile.email && (extracted.email || req.user.email)) {
          updates.email = extracted.email || req.user.email;
        }
        if (!existingProfile.education && extracted.education) {
          updates.education = extracted.education;
        }
        if (!existingProfile.companies && extracted.companies) {
          updates.companies = extracted.companies;
        }
        if (!existingProfile.skills && extracted.skills) {
          updates.skills = extracted.skills;
        }
        if (!existingProfile.interests && extracted.interests) {
          updates.interests = extracted.interests;
        }
        if (!existingProfile.goal && extracted.goal) {
          updates.goal = extracted.goal;
        }
        if (extracted.background) {
          updates.background = extracted.background;
        }

        const { data, error } = await supabase
          .from('profiles')
          .update(updates)
          .eq('user_id', req.user.uid)
          .select()
          .single();

        if (error) {
          console.error('Error updating profile resume URL:', error);
          return res.status(500).json({ error: `Failed to save resume URL: ${error.message}` });
        }
        savedProfile = data;
      } else {
        const { data, error } = await supabase
          .from('profiles')
          .insert({
            user_id: req.user.uid,
            name: extracted.name || req.user.name || '',
            email: req.user.email || extracted.email || '',
            education: extracted.education || '',
            companies: extracted.companies || '',
            skills: extracted.skills || '',
            interests: extracted.interests || '',
            goal: extracted.goal || '',
            background: extracted.background || '',
            resume_url: resumeUrl,
            resume_file_name: resumeFileName,
            updated_at: now,
          })
          .select()
          .single();

        if (error) {
          console.error('Error saving profile resume URL:', error);
          return res.status(500).json({ error: `Failed to save resume URL: ${error.message}` });
        }
        savedProfile = data;
      }

      return res.json({
        resumeUrl,
        resumeFileName,
        extracted,
        profile: savedProfile,
      });
    } catch (err) {
      console.error('Resume upload failed:', err);
      return res.status(500).json({ error: err.message || 'Failed to upload resume to Cloudinary.' });
    }
  });
});

module.exports = router;

