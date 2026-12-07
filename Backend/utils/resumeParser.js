const pdfParse = require('pdf-parse');

const SKILL_DICTIONARY = [
  'javascript',
  'typescript',
  'react',
  'react native',
  'next.js',
  'vue',
  'angular',
  'node.js',
  'express',
  'python',
  'django',
  'flask',
  'fastapi',
  'java',
  'spring boot',
  'c++',
  'golang',
  'rust',
  'sql',
  'postgresql',
  'mysql',
  'mongodb',
  'redis',
  'supabase',
  'firebase',
  'graphql',
  'rest api',
  'api',
  'docker',
  'kubernetes',
  'aws',
  'gcp',
  'azure',
  'tailwind',
  'html',
  'css',
  'git',
  'ci/cd',
  'linux',
  'machine learning',
  'deep learning',
  'nlp',
  'llm',
  'pytorch',
  'tensorflow',
  'data science',
  'pandas',
  'numpy',
  'product management',
  'figma',
  'ui/ux',
  'fintech',
  'payments',
  'edtech',
  'saas',
  'engineering',
];

const SECTOR_DICTIONARY = [
  'fintech',
  'edtech',
  'saas',
  'consumer',
  'healthtech',
  'ai',
  'ecommerce',
  'devtools',
  'b2b',
  'payments',
  'investing',
  'logistics',
  'climate',
  'gaming',
];

const ROLE_PATTERNS = [
  { regex: /\b(software\s+engineering\s+intern|swe\s+intern)\b/i, label: 'Software Engineering Intern' },
  { regex: /\b(full[\s-]?stack\s+(?:engineer|developer))\b/i, label: 'Full Stack Engineer' },
  { regex: /\b(front[\s-]?end\s+(?:engineer|developer))\b/i, label: 'Frontend Engineer' },
  { regex: /\b(back[\s-]?end\s+(?:engineer|developer))\b/i, label: 'Backend Engineer' },
  { regex: /\b(software\s+(?:engineer|developer))\b/i, label: 'Software Engineer' },
  { regex: /\b(product\s+manager|product\s+management\s+intern|apm)\b/i, label: 'Product Role' },
  { regex: /\b(data\s+scientist|machine\s+learning\s+engineer|ml\s+engineer|ai\s+engineer)\b/i, label: 'AI / ML Engineer' },
  { regex: /\b(ui\/ux\s+designer|product\s+designer)\b/i, label: 'Product / UI-UX Designer' },
];

const SECTION_HEADINGS = new Set([
  'education',
  'experience',
  'work experience',
  'professional experience',
  'internships',
  'skills',
  'technical skills',
  'projects',
  'achievements',
  'certifications',
  'summary',
  'objective',
  'publications',
  'extracurriculars',
]);

function normalizeResumeText(rawText) {
  return String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchDictionaryTerms(text, terms) {
  const lower = text.toLowerCase();
  const found = [];

  for (const term of terms) {
    const escaped = escapeRegex(term);
    const pattern = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, 'i');
    if (pattern.test(lower)) {
      found.push(term);
    }
  }

  return found;
}

function extractName(lines) {
  for (const line of lines.slice(0, 6)) {
    const cleaned = line.trim();
    if (!cleaned || cleaned.length < 3 || cleaned.length > 50) continue;
    if (/@|http|www\.|\d/.test(cleaned)) continue;
    if (SECTION_HEADINGS.has(cleaned.toLowerCase())) continue;
    if (/^(resume|curriculum vitae|cv)$/i.test(cleaned)) continue;

    const words = cleaned.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      return cleaned;
    }
  }
  return '';
}

function extractSectionLines(lines, startKeywords) {
  const collected = [];
  let inSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const lower = line.toLowerCase().replace(/[:\-–—]+$/, '').trim();

    if (startKeywords.some((kw) => lower === kw || lower.startsWith(`${kw} `))) {
      inSection = true;
      continue;
    }

    if (inSection && SECTION_HEADINGS.has(lower)) {
      break;
    }

    if (inSection) {
      collected.push(line);
    }
  }

  return collected;
}

function extractEducation(lines) {
  const sectionLines = extractSectionLines(lines, ['education', 'academic background']);
  const candidates = sectionLines.length > 0 ? sectionLines : lines;
  const institutionRegex =
    /\b(iit|nit|iiit|bits|university|institute of technology|college|school of|b\.?tech|b\.?e\.|m\.?tech|mba|b\.?sc|m\.?sc|bachelor|master)\b/i;

  const results = [];
  for (const line of candidates) {
    if (institutionRegex.test(line)) {
      const cleaned = line
        .replace(/^(•|-|\*)\s*/, '')
        .replace(/\s*\|\s*/g, ', ')
        .slice(0, 90)
        .trim();
      if (cleaned && !results.includes(cleaned)) {
        results.push(cleaned);
      }
      if (results.length >= 2) break;
    }
  }

  return results.join('; ');
}

function extractCompanies(lines) {
  const expLines = extractSectionLines(lines, [
    'experience',
    'work experience',
    'professional experience',
    'internships',
  ]);
  if (expLines.length === 0) return '';

  const companies = [];
  for (const line of expLines) {
    if (line.startsWith('•') || line.startsWith('- ') || line.startsWith('* ')) continue;
    if (line.length > 90) continue;

    // Match "Role at Company" or "Company | Role" or "Company — Role"
    const atMatch = line.match(/\bat\s+([A-Z][A-Za-z0-9&.\- ]{1,35})/);
    if (atMatch) {
      const name = atMatch[1].split(/[,|–—(]/)[0].trim();
      if (name && !companies.includes(name)) companies.push(name);
    } else if (/[|–—]/.test(line)) {
      const parts = line.split(/[|–—]/).map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        if (
          part.length >= 2 &&
          part.length <= 35 &&
          !/\b(20\d{2}|19\d{2}|present|intern|engineer|developer|manager|analyst|remote)\b/i.test(part)
        ) {
          if (!companies.includes(part)) companies.push(part);
          break;
        }
      }
    }

    if (companies.length >= 4) break;
  }

  return companies.join(', ');
}

function extractGoal(text) {
  for (const { regex, label } of ROLE_PATTERNS) {
    if (regex.test(text)) {
      return label;
    }
  }
  return '';
}

function extractFieldsFromText(rawText) {
  const normalized = normalizeResumeText(rawText);
  if (!normalized) {
    return {
      name: '',
      email: '',
      education: '',
      companies: '',
      skills: '',
      interests: '',
      goal: '',
      background: '',
    };
  }

  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);
  const emailMatch = normalized.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  const skills = matchDictionaryTerms(normalized, SKILL_DICTIONARY);
  const interests = matchDictionaryTerms(normalized, SECTOR_DICTIONARY);

  return {
    name: extractName(lines),
    email: emailMatch ? emailMatch[0] : '',
    education: extractEducation(lines),
    companies: extractCompanies(lines),
    skills: skills.slice(0, 12).join(', '),
    interests: interests.slice(0, 6).join(', '),
    goal: extractGoal(normalized),
    background: normalized.slice(0, 4000),
  };
}

async function parseResumePdf(buffer) {
  const parsed = await pdfParse(buffer);
  return extractFieldsFromText(parsed?.text || '');
}

module.exports = {
  parseResumePdf,
  extractFieldsFromText,
};
