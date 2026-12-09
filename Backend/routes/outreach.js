const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticateFirebaseToken } = require('../middleware/auth');
const {
  decodeHtmlEntities,
  sendGmailMessage,
  fetchGmailConversation,
} = require('../utils/gmail');

const router = express.Router();

const VALID_STATUSES = ['Draft', 'Test prepared', 'Test sent', 'Replied', 'Closed'];

router.use(authenticateFirebaseToken);

// List all outreach drafts / tracking records for the authenticated user
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('outreach_drafts')
      .select('*, founders(name, company, role, sector, domain)')
      .eq('user_id', req.user.uid)
      .order('updated_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const drafts = (data || []).map((row) => ({
      founderId: row.founder_id,
      founderName: row.founders?.name || row.founder_id,
      company: row.founders?.company || '',
      role: row.founders?.role || '',
      sector: row.founders?.sector || '',
      domain: row.founders?.domain || '',
      subject: row.subject,
      body: row.body,
      status: row.status,
      notes: row.notes || '',
      recipientEmail: row.recipient_email || '',
      gmailMessageId: row.gmail_message_id || '',
      gmailThreadId: row.gmail_thread_id || '',
      replySnippet: row.reply_snippet || '',
      updatedAt: row.updated_at,
    }));

    return res.json({ drafts });
  } catch (err) {
    console.error('Error fetching outreach drafts:', err);
    return res.status(500).json({ error: 'Failed to load outreach drafts' });
  }
});

// Upsert an outreach draft or update its status/notes
router.put('/:founderId', async (req, res) => {
  const { founderId } = req.params;
  const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : 'Draft';

  const payload = {
    user_id: req.user.uid,
    founder_id: founderId,
    subject: String(req.body.subject ?? '').slice(0, 300),
    body: String(req.body.body ?? '').slice(0, 10000),
    status,
    notes: String(req.body.notes ?? '').slice(0, 2000),
    updated_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('outreach_drafts')
      .upsert(payload, { onConflict: 'user_id,founder_id' })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({
      draft: {
        founderId: data.founder_id,
        subject: data.subject,
        body: data.body,
        status: data.status,
        notes: data.notes || '',
        updatedAt: data.updated_at,
      },
    });
  } catch (err) {
    console.error('Error saving outreach draft:', err);
    return res.status(500).json({ error: 'Failed to save outreach draft' });
  }
});

// Send an email via the user's Gmail account and optionally track it
router.post('/send', async (req, res) => {
  const { founderId, toEmail, subject, body, gmailAccessToken, threadId } = req.body || {};

  if (!founderId || typeof founderId !== 'string') {
    return res.status(400).json({ error: 'founderId is required' });
  }
  if (!toEmail || typeof toEmail !== 'string' || !toEmail.includes('@')) {
    return res.status(400).json({ error: 'A valid recipient email address is required' });
  }
  if (!subject || typeof subject !== 'string' || !body || typeof body !== 'string') {
    return res.status(400).json({ error: 'Subject and message body are required' });
  }
  if (!gmailAccessToken || typeof gmailAccessToken !== 'string') {
    return res.status(401).json({
      error: 'Gmail authorization required. Please connect your Google account to send emails.',
      code: 'GMAIL_AUTH_REQUIRED',
    });
  }

  try {
    const { data: userRow, error: userError } = await supabase
      .from('users')
      .select('email, email_send_consent, email_track_consent')
      .eq('id', req.user.uid)
      .maybeSingle();

    if (userError) {
      return res.status(500).json({ error: `Failed to verify user consent: ${userError.message}` });
    }

    if (!userRow?.email_send_consent) {
      return res.status(403).json({
        error: 'Email sending consent has not been granted yet.',
        code: 'CONSENT_REQUIRED',
      });
    }

    const { ok, status, payload: gmailPayload } = await sendGmailMessage({
      gmailAccessToken,
      from: userRow.email || req.user.email || undefined,
      to: toEmail.trim(),
      subject: subject.slice(0, 300),
      body: body.slice(0, 10000),
      threadId,
    });

    if (!ok) {
      const gmailMessage =
        gmailPayload?.error?.message || `Gmail API returned status ${status}`;
      const httpStatus = status === 401 || status === 403 ? 401 : 502;
      return res.status(httpStatus).json({
        error: `Could not send Gmail: ${gmailMessage}`,
        code: httpStatus === 401 ? 'GMAIL_AUTH_REQUIRED' : 'GMAIL_SEND_FAILED',
      });
    }

    const tracked = Boolean(userRow.email_track_consent);
    if (tracked) {
      const now = new Date().toISOString();
      const baseRecord = {
        user_id: req.user.uid,
        founder_id: founderId,
        subject: subject.slice(0, 300),
        body: body.slice(0, 10000),
        status: 'Test sent',
        notes: `Sent via Gmail to ${toEmail.trim()} on ${now} (Message ID: ${gmailPayload?.id || 'unknown'})`,
        updated_at: now,
      };

      const { error: upsertError } = await supabase
        .from('outreach_drafts')
        .upsert(
          {
            ...baseRecord,
            recipient_email: toEmail.trim(),
            gmail_message_id: gmailPayload?.id || '',
            gmail_thread_id: gmailPayload?.threadId || '',
          },
          { onConflict: 'user_id,founder_id' }
        );

      if (upsertError) {
        const { error: fallbackError } = await supabase
          .from('outreach_drafts')
          .upsert(baseRecord, { onConflict: 'user_id,founder_id' });
        if (fallbackError) {
          console.warn('Email sent via Gmail, but failed to record outreach tracking:', fallbackError.message);
        }
      }
    }

    return res.json({
      success: true,
      messageId: gmailPayload?.id || null,
      threadId: gmailPayload?.threadId || null,
      tracked,
    });
  } catch (err) {
    console.error('Error sending Gmail outreach:', err);
    return res.status(500).json({ error: 'Failed to send email via Gmail' });
  }
});

// Check Gmail threads for replies to sent outreach emails
router.post('/check-replies', async (req, res) => {
  const { gmailAccessToken } = req.body || {};

  if (!gmailAccessToken || typeof gmailAccessToken !== 'string') {
    return res.status(401).json({
      error: 'Gmail authorization required to check replies.',
      code: 'GMAIL_AUTH_REQUIRED',
    });
  }

  try {
    const { data: userRow } = await supabase
      .from('users')
      .select('email')
      .eq('id', req.user.uid)
      .maybeSingle();

    const userEmail = (userRow?.email || req.user.email || '').toLowerCase();

    const { data: drafts, error: draftsError } = await supabase
      .from('outreach_drafts')
      .select('founder_id, subject, status, recipient_email, gmail_message_id, gmail_thread_id')
      .eq('user_id', req.user.uid)
      .neq('gmail_thread_id', '');

    if (draftsError) {
      return res.status(500).json({ error: draftsError.message });
    }

    const trackedThreads = (drafts || []).filter((d) => Boolean(d.gmail_thread_id));
    let newRepliesCount = 0;
    const replies = [];

    for (const draft of trackedThreads) {
      const { authError, messages, threadMessages } = await fetchGmailConversation({
        gmailAccessToken,
        threadId: draft.gmail_thread_id,
        subject: draft.subject,
        userEmail,
        recipientEmail: draft.recipient_email,
        initialMessageId: draft.gmail_message_id,
      });

      if (authError) {
        return res.status(401).json({
          error: authError,
          code: 'GMAIL_AUTH_REQUIRED',
        });
      }

      const incomingMessages = threadMessages.filter((m) => m.direction === 'received');
      const latestIncoming = incomingMessages[incomingMessages.length - 1];

      if (latestIncoming) {
        const snippet =
          latestIncoming.body || decodeHtmlEntities(messages[messages.length - 1]?.snippet || '');
        if (draft.status !== 'Replied') {
          newRepliesCount += 1;
        }
        await supabase
          .from('outreach_drafts')
          .update({
            status: 'Replied',
            reply_snippet: snippet,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', req.user.uid)
          .eq('founder_id', draft.founder_id);
      }

      replies.push({
        founderId: draft.founder_id,
        threadId: draft.gmail_thread_id,
        snippet: latestIncoming?.body || '',
        messages: threadMessages,
      });
    }

    return res.json({
      checkedCount: trackedThreads.length,
      newRepliesCount,
      replies,
    });
  } catch (err) {
    console.error('Error checking Gmail replies:', err);
    return res.status(500).json({ error: 'Failed to check Gmail replies' });
  }
});

// Delete an outreach draft
router.delete('/:founderId', async (req, res) => {
  const { founderId } = req.params;

  try {
    const { error } = await supabase
      .from('outreach_drafts')
      .delete()
      .eq('user_id', req.user.uid)
      .eq('founder_id', founderId);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('Error deleting outreach draft:', err);
    return res.status(500).json({ error: 'Failed to delete outreach draft' });
  }
});

module.exports = router;
