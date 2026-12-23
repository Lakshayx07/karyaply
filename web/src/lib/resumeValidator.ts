import { extractSkills } from './atsMatcher';

export type ResumeValidationStatus = 'valid' | 'warning' | 'rejected';

export interface ResumeValidationResult {
  status: ResumeValidationStatus;
  confidence: number;
  title: string;
  reason: string;
  detectedSignals: string[];
  issues: string[];
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXT = ['.pdf', '.txt', '.md'];

const SECTION_KEYWORDS = [
  'education', 'experience', 'work experience', 'projects', 'project', 'skills',
  'technical skills', 'internship', 'intern', 'summary', 'objective', 'profile',
  'certifications', 'certification', 'achievements', 'achievement', 'awards',
  'coursework', 'academic', 'hackathon', 'volunteer', 'publications', 'languages',
];

const DEGREE_KEYWORDS = [
  'b.tech', 'btech', 'b.e', 'm.tech', 'mtech', 'bca', 'mca', 'b.sc', 'bsc', 'm.sc',
  'bachelor', 'master', 'university', 'college', 'institute of technology', 'cgpa', 'gpa',
];

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'implemented', 'created', 'engineered',
  'deployed', 'optimized', 'reduced', 'improved', 'managed', 'led', 'automated',
  'collaborated', 'integrated', 'maintained', 'launched',
];

const NON_RESUME_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'bill / invoice', regex: /\b(invoice|gstin|subtotal|total amount due|tax invoice|bill number|electricity bill|receipt no)\b/i },
  { label: 'bank statement', regex: /\b(bank statement|account balance|ifsc code|neft|imps|upi ref|opening balance|closing balance)\b/i },
  { label: 'travel ticket / booking', regex: /\b(boarding pass|pnr\s*(?:no|number)?|flight number|seat number|departure gate|itinerary)\b/i },
  { label: 'medical report / prescription', regex: /\b(prescription|patient name|diagnosis|dosage|mg tablet|hospital|clinic|dr\.)\b/i },
  { label: 'ID card / official certificate', regex: /\b(aadhaar|aadhar|unique identification|pan card|passport number|voter id|driving licence)\b/i },
  { label: 'family / personal document', regex: /\b(family photo|family album|happy birthday|wedding invitation|save the date|marriage invitation|grocery list|shopping list|recipe|ingredients|tablespoon|teaspoon)\b/i },
  { label: 'legal / rental agreement', regex: /\b(rent agreement|lease agreement|landlord|tenant|stamp paper|notary)\b/i },
];

export function validateFileMeta(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext));
  const isPdfMime = file.type === 'application/pdf';
  const isTextMime = file.type.startsWith('text/');

  if (!hasAllowedExt && !isPdfMime && !isTextMime) {
    return `"${file.name}" is not a supported resume format. Please upload a PDF, TXT, or MD file.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes). Please select a valid resume file.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" is larger than 10 MB. Please upload a compact resume PDF.`;
  }
  return null;
}

export function validateResumeText(fileName: string, rawText: string): ResumeValidationResult {
  const text = rawText.replace(/\s+/g, ' ').trim();
  const lower = text.toLowerCase();

  if (text.length < 40) {
    return {
      status: 'rejected',
      confidence: 0,
      title: 'No readable resume text found',
      reason: `We couldn't extract enough text from "${fileName}". It looks like a blank page, a photo-only PDF, or a scanned image. Please upload a text-based PDF resume.`,
      detectedSignals: [],
      issues: ['No extractable text (minimum 40 characters required)'],
    };
  }

  const detectedSignals: string[] = [];
  const issues: string[] = [];

  // Strong non-resume red-flag check
  const redFlags = NON_RESUME_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);

  // Resume signal checks
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/.test(text);
  const hasLinks = /linkedin\.com|github\.com/i.test(text);

  const sectionHits = SECTION_KEYWORDS.filter((kw) => new RegExp(`\\b${kw.replace('.', '\\.')}\\b`, 'i').test(lower));
  const degreeHits = DEGREE_KEYWORDS.filter((kw) => lower.includes(kw));
  const verbHits = ACTION_VERBS.filter((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower));
  const skills = extractSkills(text);

  let score = 0;

  if (hasEmail) {
    score += 18;
    detectedSignals.push('Email address');
  } else {
    issues.push('No email address found');
  }

  if (hasPhone) {
    score += 12;
    detectedSignals.push('Phone number');
  } else {
    issues.push('No phone number found');
  }

  if (hasLinks) {
    score += 10;
    detectedSignals.push('LinkedIn / GitHub link');
  }

  if (sectionHits.length >= 3) {
    score += 28;
    detectedSignals.push(`${sectionHits.length} resume sections`);
  } else if (sectionHits.length >= 1) {
    score += 14;
    detectedSignals.push(`Section: ${sectionHits[0]}`);
  } else {
    issues.push('Missing resume headings (Education, Experience, Projects, Skills)');
  }

  if (degreeHits.length >= 1) {
    score += 12;
    detectedSignals.push('Education / degree info');
  } else {
    issues.push('No education or university details detected');
  }

  if (skills.length >= 3) {
    score += 15;
    detectedSignals.push(`${skills.length} technical skills`);
  } else if (skills.length >= 1) {
    score += 8;
    detectedSignals.push(`${skills.length} skill keyword${skills.length === 1 ? '' : 's'}`);
  } else {
    issues.push('No recognized skills detected');
  }

  if (verbHits.length >= 2) {
    score += 10;
    detectedSignals.push('Experience/project action verbs');
  }

  // Penalize non-resume documents strongly
  if (redFlags.length > 0) {
    score -= redFlags.length * 35;
    issues.unshift(`Looks like a ${redFlags.join(' / ')} instead of a resume`);
  }

  const confidence = Math.max(0, Math.min(100, score));

  // Clear rejection rules
  if (redFlags.length > 0 && sectionHits.length < 3) {
    return {
      status: 'rejected',
      confidence,
      title: `This doesn’t look like a resume`,
      reason: `"${fileName}" appears to be a ${redFlags.join(' / ')} rather than a resume. Please upload your actual CV or resume PDF.`,
      detectedSignals,
      issues,
    };
  }

  if (confidence < 35 || (sectionHits.length === 0 && skills.length < 2)) {
    return {
      status: 'rejected',
      confidence,
      title: 'File rejected — not a valid resume',
      reason: `"${fileName}" is missing key resume markers like Education, Skills, Projects, or contact details. Upload your actual resume (PDF or TXT) so Karyaply can score it accurately.`,
      detectedSignals,
      issues,
    };
  }

  // Borderline resume — warn but let user override
  if (confidence < 60) {
    return {
      status: 'warning',
      confidence,
      title: 'Limited resume details detected',
      reason: `"${fileName}" might be an incomplete or unconventional resume. You can upload a clearer resume or continue and fill missing fields manually.`,
      detectedSignals,
      issues,
    };
  }

  return {
    status: 'valid',
    confidence,
    title: 'Resume verified',
    reason: `Strong resume structure detected in "${fileName}".`,
    detectedSignals,
    issues: [],
  };
}
