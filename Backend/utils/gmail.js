const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

function encodeMimeEmail({ to, from, subject, body }) {
  const safeSubject = /[^\x20-\x7E]/.test(subject)
    ? `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`
    : subject;

  const lines = [
    ...(from ? [`From: ${from}`] : []),
    `To: ${to}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    'X-OutreachPilot: sent',
    '',
    body,
  ];

  return Buffer.from(lines.join('\r\n'), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function stripQuotedReply(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n');
  const kept = [];
  for (const line of normalized.split('\n')) {
    if (/^On .+wrote:\s*$/i.test(line.trim())) break;
    if (/^-{2,}\s*Forwarded message\s*-{2,}$/i.test(line.trim())) break;
    if (line.trim().startsWith('>')) continue;
    kept.push(line);
  }
  return kept
    .join('\n')
    .trim()
    .replace(/\s+On\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s+.+?\s+wrote:[\s\S]*$/i, '')
    .trim();
}

function decodeBase64Url(data) {
  if (!data) return '';
  const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(base64, 'base64').toString('utf8');
}

function extractMessageText(payload) {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const plain = extractMessageText(part);
      if (plain) return plain;
    }
  }
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    const html = decodeBase64Url(payload.body.data);
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<\/div>/gi, '\n')
      .replace(/<div[^>]*>/gi, '')
      .replace(/<[^>]+>/g, '');
  }
  return '';
}

function cleanGmailMessageBody(msg) {
  const rawBody = extractMessageText(msg?.payload) || msg?.snippet || '';
  return stripQuotedReply(decodeHtmlEntities(rawBody)).slice(0, 2000);
}

async function sendGmailMessage({ gmailAccessToken, from, to, subject, body, threadId }) {
  const raw = encodeMimeEmail({ from, to, subject, body });
  const gmailBody = { raw };
  if (threadId && typeof threadId === 'string' && threadId.trim()) {
    gmailBody.threadId = threadId.trim();
  }

  const response = await fetch(`${GMAIL_API_BASE}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${gmailAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gmailBody),
  });

  const payload = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, payload };
}

async function fetchGmailConversation({
  gmailAccessToken,
  threadId,
  subject,
  userEmail,
  recipientEmail,
  initialMessageId,
}) {
  const threadIds = new Set([threadId]);
  const baseSubject = String(subject || '').replace(/^(re:\s*)+/i, '').trim();

  if (baseSubject) {
    const searchRes = await fetch(
      `${GMAIL_API_BASE}/threads?q=${encodeURIComponent(`subject:"${baseSubject}"`)}&maxResults=10`,
      { headers: { Authorization: `Bearer ${gmailAccessToken}` } }
    );
    if (searchRes.ok) {
      const searchData = await searchRes.json().catch(() => null);
      for (const t of searchData?.threads || []) {
        if (t?.id) threadIds.add(t.id);
      }
    }
  }

  const rawMessagesMap = new Map();
  for (const tid of threadIds) {
    const threadRes = await fetch(
      `${GMAIL_API_BASE}/threads/${encodeURIComponent(tid)}?format=full`,
      { headers: { Authorization: `Bearer ${gmailAccessToken}` } }
    );

    if (threadRes.status === 401 || threadRes.status === 403) {
      const errPayload = await threadRes.json().catch(() => null);
      return {
        authError:
          errPayload?.error?.message || 'Gmail authorization expired. Please reconnect Google.',
      };
    }

    if (!threadRes.ok) continue;
    const threadData = await threadRes.json().catch(() => null);
    for (const msg of threadData?.messages || []) {
      if (msg?.id && !rawMessagesMap.has(msg.id)) {
        rawMessagesMap.set(msg.id, msg);
      }
    }
  }

  const messages = Array.from(rawMessagesMap.values());
  const isSelfTest =
    Boolean(userEmail) &&
    Boolean(recipientEmail) &&
    recipientEmail.toLowerCase() === userEmail;

  const threadMessages = [...messages]
    .sort((a, b) => Number(a.internalDate || 0) - Number(b.internalDate || 0))
    .map((msg, idx) => {
      const labels = Array.isArray(msg.labelIds) ? msg.labelIds : [];
      const headers = Array.isArray(msg.payload?.headers) ? msg.payload.headers : [];
      const fromHeader = headers.find((h) => h.name?.toLowerCase() === 'from')?.value || '';
      const subjectHeader = headers.find((h) => h.name?.toLowerCase() === 'subject')?.value || '';
      const dateHeader = headers.find((h) => h.name?.toLowerCase() === 'date')?.value || '';
      const isOutreachPilotSent = headers.some(
        (h) => h.name?.toLowerCase() === 'x-outreachpilot'
      );
      const hasInReplyTo = headers.some((h) => h.name?.toLowerCase() === 'in-reply-to');
      const isFromSelf = userEmail && fromHeader.toLowerCase().includes(userEmail);

      let isReply = false;
      if (isSelfTest) {
        if (isOutreachPilotSent || msg.id === initialMessageId || idx === 0) {
          isReply = false;
        } else {
          isReply = hasInReplyTo || !labels.includes('SENT') || idx > 0;
        }
      } else {
        isReply = !labels.includes('SENT') && !isFromSelf;
      }

      return {
        id: msg.id,
        direction: isReply ? 'received' : 'sent',
        from: fromHeader,
        subject: subjectHeader,
        date: dateHeader,
        body: cleanGmailMessageBody(msg),
      };
    });

  return { authError: null, messages, threadMessages };
}

module.exports = {
  decodeHtmlEntities,
  sendGmailMessage,
  fetchGmailConversation,
};
