const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticateFirebaseToken } = require('../middleware/auth');

const router = express.Router();

// Sync Firebase Google user with Supabase users table on sign-in / sign-up
router.post('/sync', authenticateFirebaseToken, async (req, res) => {
  const { uid, email, name, picture } = req.user;

  try {
    const { data: existingUser, error: lookupError } = await supabase
      .from('users')
      .select('id')
      .eq('id', uid)
      .maybeSingle();

    if (lookupError) {
      console.error('Supabase user lookup error:', lookupError);
      const message =
        lookupError.code === 'PGRST205'
          ? 'Supabase table "users" is missing. Run Backend/schema.sql in your Supabase SQL Editor.'
          : `Failed to check user record: ${lookupError.message}`;
      return res.status(500).json({ error: message });
    }

    const isNewUser = !existingUser;

    const { data, error } = await supabase
      .from('users')
      .upsert(
        {
          id: uid,
          email,
          full_name: name,
          avatar_url: picture,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (error) {
      console.error('Supabase user sync error:', error.message);
      return res.status(500).json({ error: 'Failed to sync user profile' });
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('resume_url')
      .eq('user_id', uid)
      .maybeSingle();

    return res.json({
      user: data,
      isNewUser,
      hasResume: Boolean(profileData?.resume_url),
      resumeUrl: profileData?.resume_url || null,
    });
  } catch (err) {
    console.error('Unexpected error in /api/auth/sync:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user consent for sending and tracking outreach emails
router.put('/consent', authenticateFirebaseToken, async (req, res) => {
  const { uid } = req.user;
  const emailSendConsent = Boolean(req.body?.emailSendConsent);
  const emailTrackConsent = Boolean(req.body?.emailTrackConsent);
  const now = new Date().toISOString();

  try {
    let { data, error } = await supabase
      .from('users')
      .update({
        email_send_consent: emailSendConsent,
        email_track_consent: emailTrackConsent,
        consent_updated_at: now,
        updated_at: now,
      })
      .eq('id', uid)
      .select()
      .single();

    if (error && error.message?.includes('consent_updated_at')) {
      ({ data, error } = await supabase
        .from('users')
        .update({
          email_send_consent: emailSendConsent,
          email_track_consent: emailTrackConsent,
          updated_at: now,
        })
        .eq('id', uid)
        .select()
        .single());
    }

    if (error) {
      console.error('Supabase consent update error:', error.message);
      const isMissingColumn =
        error.code === 'PGRST204' || error.message?.includes('schema cache');
      return res.status(500).json({
        error: isMissingColumn
          ? 'Supabase users table is missing consent columns. Run the ALTER TABLE statements in Backend/schema.sql in your Supabase SQL Editor.'
          : `Failed to save consent: ${error.message}`,
      });
    }

    return res.json({ user: data });
  } catch (err) {
    console.error('Unexpected error in /api/auth/consent:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current authenticated user profile
router.get('/me', authenticateFirebaseToken, async (req, res) => {
  const { uid } = req.user;

  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (error) {
      console.error('Supabase fetch user error:', error.message);
      return res.status(500).json({ error: 'Failed to fetch user profile' });
    }

    return res.json({ user: data || req.user });
  } catch (err) {
    console.error('Unexpected error in /api/auth/me:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

