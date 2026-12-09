import { auth } from '@/lib/firebase';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export type BackendUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  email_send_consent?: boolean;
  email_track_consent?: boolean;
  consent_updated_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type SyncAuthResponse = {
  user: BackendUser;
  isNewUser: boolean;
  hasResume: boolean;
  resumeUrl: string | null;
};

export type UserProfile = {
  user_id: string;
  name: string;
  email: string;
  education: string;
  companies: string;
  skills: string;
  interests: string;
  goal: string;
  background: string;
  resume_url?: string;
  resume_file_name?: string;
  updated_at?: string;
};

export type ExtractedResumeFields = {
  name: string;
  email: string;
  education: string;
  companies: string;
  skills: string;
  interests: string;
  goal: string;
  background: string;
};

export type ResumeUploadResponse = {
  resumeUrl: string;
  resumeFileName: string;
  extracted?: ExtractedResumeFields;
  profile: UserProfile;
};

export type SaveProfilePayload = {
  name: string;
  email: string;
  education: string;
  companies: string;
  skills: string;
  interests: string;
  goal: string;
  background: string;
};

type ApiFetchOptions = RequestInit & {
  token?: string;
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const authToken = token ?? (await auth?.currentUser?.getIdToken());

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body && !(rest.body instanceof FormData)) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (authToken) {
    mergedHeaders.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export async function syncUserWithBackend(idToken: string): Promise<SyncAuthResponse> {
  return apiFetch<SyncAuthResponse>('/api/auth/sync', {
    method: 'POST',
    token: idToken,
  });
}

export async function fetchCurrentUser(idToken: string): Promise<BackendUser | null> {
  const data = await apiFetch<{ user: BackendUser | null }>('/api/auth/me', {
    method: 'GET',
    token: idToken,
  });
  return data.user;
}

export async function fetchProfile(): Promise<UserProfile | null> {
  const data = await apiFetch<{ profile: UserProfile | null }>('/api/profile', {
    method: 'GET',
  });
  return data.profile;
}

export async function saveProfile(payload: SaveProfilePayload): Promise<UserProfile> {
  const data = await apiFetch<{ profile: UserProfile }>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.profile;
}

export type Founder = {
  id: string;
  name: string;
  role: string;
  company: string;
  country: string;
  sector: string;
  domain: string;
  email?: string;
  education: string;
  experience: string;
  description: string;
  skills: string[];
  source: string;
  checkedAt: string;
  photo?: string;
};

export async function fetchFounders(): Promise<Founder[]> {
  const data = await apiFetch<{ founders: Founder[] }>('/api/founders', {
    method: 'GET',
  });
  return data.founders;
}

export async function fetchFounderById(id: string): Promise<Founder> {
  const data = await apiFetch<{ founder: Founder }>(`/api/founders/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  return data.founder;
}

export function getFounderInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function getFounderDomainHref(domain: string): string {
  const trimmed = domain.trim();
  if (!trimmed) return '#';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export async function uploadResume(file: File): Promise<ResumeUploadResponse> {
  const formData = new FormData();
  formData.append('resume', file);

  return apiFetch<ResumeUploadResponse>('/api/profile/resume', {
    method: 'POST',
    body: formData,
  });
}

export async function saveAuthConsent(payload: {
  emailSendConsent: boolean;
  emailTrackConsent: boolean;
}): Promise<BackendUser> {
  const data = await apiFetch<{ user: BackendUser }>('/api/auth/consent', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export type SendFounderEmailResponse = {
  success: boolean;
  messageId: string | null;
  threadId: string | null;
  tracked: boolean;
};

export async function sendFounderEmail(payload: {
  founderId: string;
  toEmail: string;
  subject: string;
  body: string;
  gmailAccessToken: string;
  threadId?: string;
}): Promise<SendFounderEmailResponse> {
  return apiFetch<SendFounderEmailResponse>('/api/outreach/send', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type OutreachRecord = {
  founderId: string;
  founderName: string;
  company: string;
  role: string;
  sector: string;
  domain: string;
  subject: string;
  body: string;
  status: string;
  notes: string;
  recipientEmail: string;
  gmailMessageId: string;
  gmailThreadId: string;
  replySnippet: string;
  updatedAt: string;
};

export async function fetchOutreachRecords(): Promise<OutreachRecord[]> {
  const data = await apiFetch<{ drafts: OutreachRecord[] }>('/api/outreach', {
    method: 'GET',
  });
  return data.drafts;
}

export type ThreadMessage = {
  id: string;
  direction: 'sent' | 'received';
  from: string;
  subject: string;
  date: string;
  body: string;
};

export type CheckGmailRepliesResponse = {
  checkedCount: number;
  newRepliesCount: number;
  replies: Array<{
    founderId: string;
    threadId: string;
    snippet: string;
    messages?: ThreadMessage[];
  }>;
};

export async function checkGmailReplies(gmailAccessToken: string): Promise<CheckGmailRepliesResponse> {
  return apiFetch<CheckGmailRepliesResponse>('/api/outreach/check-replies', {
    method: 'POST',
    body: JSON.stringify({ gmailAccessToken }),
  });
}
