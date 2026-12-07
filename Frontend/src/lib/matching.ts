import type { Founder, UserProfile } from '@/lib/api';

export type FounderRelevance = {
  scorePts: number;
  matchingSkills: string[];
  sectorMatch: boolean;
  educationMatch: boolean;
  reasons: string[];
};

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9+#]+/)
      .filter((token) => token.length > 1)
  );
}

export function computeFounderRelevance(
  founder: Founder,
  profile: UserProfile | null
): FounderRelevance {
  if (!profile) {
    return {
      scorePts: 5,
      matchingSkills: [],
      sectorMatch: false,
      educationMatch: false,
      reasons: founder.skills.length > 0 ? [`Focus areas: ${founder.skills.slice(0, 3).join(', ')}`] : [],
    };
  }

  const profileTokens = tokenize(
    `${profile.skills} ${profile.interests} ${profile.background} ${profile.goal}`
  );
  const interestTokens = tokenize(`${profile.interests} ${profile.goal}`);
  const eduTokens = tokenize(profile.education || '');

  const matchingSkills = founder.skills.filter((skill) =>
    skill
      .toLowerCase()
      .split(/[^a-z0-9+#]+/)
      .some((part) => profileTokens.has(part))
  );

  const sectorTokens = founder.sector.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const sectorMatch = sectorTokens.some((token) => interestTokens.has(token) || profileTokens.has(token));

  const founderEduTokens = (founder.education || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  const educationMatch = founderEduTokens.some((token) => eduTokens.has(token));

  let scorePts = 5;
  scorePts += Math.min(matchingSkills.length * 5, 15);
  if (sectorMatch) scorePts += 10;
  if (educationMatch) scorePts += 10;

  const reasons: string[] = [];
  if (matchingSkills.length > 0) {
    reasons.push(`Relevant skills: ${matchingSkills.join(', ')}`);
  } else if (founder.skills.length > 0) {
    reasons.push(`Focus areas: ${founder.skills.slice(0, 3).join(', ')}`);
  }

  if (sectorMatch) {
    reasons.push(`Your interest in ${founder.sector.toLowerCase()}`);
  }

  if (educationMatch && founder.education) {
    reasons.push(`Shared institution: ${founder.education}`);
  }

  return {
    scorePts,
    matchingSkills,
    sectorMatch,
    educationMatch,
    reasons,
  };
}

export function buildAutoOutreachEmail(
  founder: Founder,
  profile: UserProfile | null,
  fallbackSenderName: string
): { subject: string; body: string } {
  const founderFirstName = founder.name.trim().split(/\s+/)[0] || founder.name;
  const senderName = profile?.name?.trim() || fallbackSenderName || 'A candidate';
  const { matchingSkills } = computeFounderRelevance(founder, profile);

  const interestLine =
    matchingSkills.length > 0
      ? `My background in ${matchingSkills.join(', ')} aligns closely with what you are building at ${founder.company}.`
      : `I have been following ${founder.company}'s work in ${founder.sector} and would love to connect.`;

  const goalLine = profile?.goal?.trim()
    ? `I am currently looking for ${profile.goal.trim()} opportunities.`
    : `I would love to explore how I could contribute to ${founder.company}.`;

  const skillsLine = profile?.skills?.trim() ? `\nKey skills: ${profile.skills.trim()}` : '';

  return {
    subject: `Connecting regarding ${founder.company}`,
    body: `Hi ${founderFirstName},\n\n${interestLine} ${goalLine}${skillsLine}\n\nWould you be open to a brief 15-minute chat?\n\nBest regards,\n${senderName}`,
  };
}
