const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticateFirebaseToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateFirebaseToken);

function mapFounderRow(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    company: row.company,
    country: row.country || 'India',
    sector: row.sector,
    domain: row.domain,
    email: row.email || '',
    education: row.education || '',
    experience: row.experience || '',
    description: row.description || '',
    skills: Array.isArray(row.skills) ? row.skills : [],
    source: row.source || '',
    checkedAt: row.checked_at || '2026-12-06',
    photo: row.photo || undefined,
  };
}

// List all Indian startup founders from Supabase
router.get('/', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('founders')
      .select('*')
      .order('company', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const founders = (data || []).map(mapFounderRow);
    return res.json({ founders });
  } catch (err) {
    console.error('Error fetching founders:', err);
    return res.status(500).json({ error: 'Failed to load founders' });
  }
});

// Get a single founder by ID from Supabase
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('founders')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    if (!data) {
      return res.status(404).json({ error: 'Founder not found' });
    }

    return res.json({ founder: mapFounderRow(data) });
  } catch (err) {
    console.error('Error fetching founder:', err);
    return res.status(500).json({ error: 'Failed to load founder' });
  }
});

module.exports = router;

