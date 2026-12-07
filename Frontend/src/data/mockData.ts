export type FounderMatch = {
  id: string;
  founderName: string;
  startupName: string;
  title: string;
  sector: string;
  location: string;
  background: string;
  reason: string;
  score: number;
  draftId: string;
};

export type OutreachDraft = {
  id: string;
  founderName: string;
  startupName: string;
  subject: string;
  body: string;
};

export type OutreachItem = {
  id: string;
  personName: string;
  status: string;
  updatedAt: string;
  draftId: string;
};

export const mockMatches: FounderMatch[] = [
  {
    id: 'aanya-desai',
    founderName: 'Aanya Desai',
    startupName: 'Northstar AI',
    title: 'Founder & CEO',
    sector: 'AI & ML',
    location: 'Bengaluru, India',
    background: 'Building practical AI tools that help small teams work smarter.',
    reason: 'Your interest in applied AI and early-stage products is a strong fit.',
    score: 96,
    draftId: 'draft-aanya',
  },
  {
    id: 'rohan-mehta',
    founderName: 'Rohan Mehta',
    startupName: 'FinPath',
    title: 'Co-founder',
    sector: 'Fintech',
    location: 'Mumbai, India',
    background: 'Creating accessible financial tools for independent businesses.',
    reason: 'Your experience with customer research could support the next stage of growth.',
    score: 91,
    draftId: 'draft-rohan',
  },
  {
    id: 'meera-iyer',
    founderName: 'Meera Iyer',
    startupName: 'VitalLoop',
    title: 'Founder',
    sector: 'Healthtech',
    location: 'Pune, India',
    background: 'Making preventive healthcare easier to access and understand.',
    reason: 'Your healthcare and community interests align with the founding team.',
    score: 88,
    draftId: 'draft-meera',
  },
  {
    id: 'arjun-rao',
    founderName: 'Arjun Rao',
    startupName: 'LearnSpring',
    title: 'Co-founder & CEO',
    sector: 'Edtech',
    location: 'Hyderabad, India',
    background: 'Developing tools that make career-focused learning more accessible.',
    reason: 'Your background in education and product design may be relevant.',
    score: 84,
    draftId: 'draft-arjun',
  },
];

const initialDrafts: OutreachDraft[] = mockMatches.map((match) => ({
  id: match.draftId,
  founderName: match.founderName,
  startupName: match.startupName,
  subject: `A note about ${match.startupName}`,
  body: `Hi ${match.founderName.split(' ')[0]},\n\nI came across ${match.startupName} and was interested in your work in ${match.sector}. My experience and interests seem relevant to what you're building, and I'd love to learn more about your plans.\n\nWould you be open to a short conversation?\n\nBest,\n[Your name]`,
}));

const DRAFTS_STORAGE_KEY = 'outreachpilot.demo.drafts';

function isOutreachDraft(value: unknown): value is OutreachDraft {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'founderName' in value &&
    typeof value.founderName === 'string' &&
    'startupName' in value &&
    typeof value.startupName === 'string' &&
    'subject' in value &&
    typeof value.subject === 'string' &&
    'body' in value &&
    typeof value.body === 'string'
  );
}

export function getLocalDrafts(): OutreachDraft[] {
  const savedDrafts = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
  if (savedDrafts === null) return initialDrafts.map((draft) => ({ ...draft }));

  const parsed: unknown = JSON.parse(savedDrafts);
  if (!Array.isArray(parsed) || !parsed.every(isOutreachDraft)) {
    throw new Error('Saved draft data is invalid. Clear this browser’s local data to reset the demo.');
  }
  return parsed;
}

export function saveLocalDraft(draft: OutreachDraft): void {
  const drafts = getLocalDrafts();
  const updatedDrafts = drafts.some((item) => item.id === draft.id)
    ? drafts.map((item) => (item.id === draft.id ? draft : item))
    : [...drafts, draft];
  window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(updatedDrafts));
}

export const mockOutreach: OutreachItem[] = mockMatches.slice(0, 2).map((match) => ({
  id: match.id,
  personName: match.founderName,
  status: 'draft_ready',
  updatedAt: '2026-12-01',
  draftId: match.draftId,
}));
