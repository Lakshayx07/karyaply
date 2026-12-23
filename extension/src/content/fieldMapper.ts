import type { FieldKey, UserProfile } from '../types';

export interface FieldMappingRule {
  key: FieldKey;
  patterns: RegExp[];
  weight: number;
  autocomplete?: string[];
}

export const FIELD_RULES: FieldMappingRule[] = [
  {
    key: 'email',
    autocomplete: ['email'],
    weight: 1.0,
    patterns: [/\be-?mail\b/, /email\s*address/],
  },
  {
    key: 'phone',
    autocomplete: ['tel', 'tel-national'],
    weight: 0.98,
    patterns: [/\bphone\b/, /\bmobile\b/, /\bcontact\s*(?:no|number)\b/, /\bwhatsapp\b/, /\btel\b/],
  },
  {
    key: 'linkedin',
    weight: 0.99,
    patterns: [/linkedin/],
  },
  {
    key: 'github',
    weight: 0.99,
    patterns: [/github/, /git\s*profile/],
  },
  {
    key: 'portfolio',
    autocomplete: ['url'],
    weight: 0.92,
    patterns: [/portfolio/, /personal\s*site/, /personal\s*web/, /\bwebsite\b/, /blog\s*url/, /project\s*link/],
  },
  {
    key: 'firstName',
    autocomplete: ['given-name'],
    weight: 0.96,
    patterns: [/first\s*name/, /given\s*name/, /\bfname\b/, /forename/],
  },
  {
    key: 'lastName',
    autocomplete: ['family-name'],
    weight: 0.96,
    patterns: [/last\s*name/, /family\s*name/, /surname/, /\blname\b/],
  },
  {
    key: 'fullName',
    autocomplete: ['name'],
    weight: 0.9,
    patterns: [/full\s*name/, /your\s*name/, /candidate\s*name/, /applicant\s*name/, /\bname\b/],
  },
  {
    key: 'postalCode',
    autocomplete: ['postal-code'],
    weight: 0.94,
    patterns: [/postal\s*code/, /zip\s*code/, /\bpin\s*code\b/, /\bpincode\b/, /\bzip\b/],
  },
  {
    key: 'city',
    autocomplete: ['address-level2'],
    weight: 0.92,
    patterns: [/\bcity\b/, /\btown\b/, /current\s*city/],
  },
  {
    key: 'state',
    autocomplete: ['address-level1'],
    weight: 0.92,
    patterns: [/\bstate\b/, /\bprovince\b/, /\bregion\b/],
  },
  {
    key: 'country',
    autocomplete: ['country', 'country-name'],
    weight: 0.92,
    patterns: [/\bcountry\b/, /\bnationality\b/],
  },
  {
    key: 'location',
    autocomplete: ['street-address'],
    weight: 0.85,
    patterns: [/\blocation\b/, /\baddress\b/, /where\s*are\s*you\s*based/, /current\s*location/],
  },
  {
    key: 'college',
    weight: 0.95,
    patterns: [/university/, /\bcollege\b/, /\bschool\b/, /institution/, /alma\s*mater/, /institute/],
  },
  {
    key: 'degree',
    weight: 0.92,
    patterns: [/\bdegree\b/, /qualification/, /education\s*level/],
  },
  {
    key: 'branch',
    weight: 0.93,
    patterns: [/\bmajor\b/, /\bbranch\b/, /field\s*of\s*study/, /\bspecialization\b/, /\bdiscipline\b/, /\bstream\b/],
  },
  {
    key: 'graduationYear',
    weight: 0.95,
    patterns: [/grad(?:uation)?\s*year/, /passing\s*year/, /year\s*of\s*passing/, /class\s*of/, /expected\s*grad/, /completion\s*year/],
  },
  {
    key: 'cgpa',
    weight: 0.96,
    patterns: [/\bcgpa\b/, /\bgpa\b/, /grade\s*point/, /percentage/, /\bscore\b/],
  },
  {
    key: 'currentCompany',
    autocomplete: ['organization'],
    weight: 0.9,
    patterns: [/current\s*company/, /current\s*employer/, /organization/, /most\s*recent\s*company/],
  },
  {
    key: 'currentRole',
    autocomplete: ['organization-title'],
    weight: 0.88,
    patterns: [/current\s*role/, /current\s*title/, /job\s*title/, /headline/],
  },
  {
    key: 'yearsOfExperience',
    weight: 0.9,
    patterns: [/years\s*of\s*experience/, /total\s*experience/, /\byoe\b/, /work\s*experience\s*in\s*years/],
  },
  {
    key: 'skills',
    weight: 0.88,
    patterns: [/\bskills\b/, /tech\s*stack/, /technologies/, /programming\s*languages/],
  },
  {
    key: 'workAuthorization',
    weight: 0.93,
    patterns: [/legally\s*authorized/, /work\s*authorization/, /eligible\s*to\s*work/, /right\s*to\s*work/],
  },
  {
    key: 'needsSponsorship',
    weight: 0.95,
    patterns: [/visa\s*sponsorship/, /require\s*sponsorship/, /need\s*sponsorship/, /sponsorship/],
  },
  {
    key: 'willingToRelocate',
    weight: 0.93,
    patterns: [/relocat/, /open\s*to\s*moving/],
  },
  {
    key: 'noticePeriod',
    weight: 0.92,
    patterns: [/notice\s*period/, /earliest\s*start/, /when\s*can\s*you\s*start/, /availability/],
  },
  {
    key: 'expectedCtc',
    weight: 0.9,
    patterns: [/expected\s*(?:ctc|salary|stipend|compensation)/, /salary\s*expectation/, /desired\s*(?:salary|pay|stipend)/],
  },
  {
    key: 'coverLetter',
    weight: 0.92,
    patterns: [/cover\s*letter/, /additional\s*info/, /anything\s*else/],
  },
  {
    key: 'whyCompany',
    weight: 0.9,
    patterns: [/why\s*(?:do\s*you\s*want|should\s*we|this\s*company|this\s*role|join|us)/, /interest\s*in\s*this\s*role/, /tell\s*us\s*about\s*yourself/],
  },
  {
    key: 'summary',
    weight: 0.8,
    patterns: [/\bsummary\b/, /\bbio\b/, /about\s*you/, /brief\s*intro/],
  },
];

export function getElementLabelText(el: HTMLElement): string {
  const parts: string[] = [];

  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label?.textContent) parts.push(label.textContent);
  }

  const wrappingLabel = el.closest('label');
  if (wrappingLabel?.textContent) parts.push(wrappingLabel.textContent);

  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) parts.push(ariaLabel);

  const ariaLabelledBy = el.getAttribute('aria-labelledby');
  if (ariaLabelledBy) {
    for (const id of ariaLabelledBy.split(/\s+/)) {
      const ref = document.getElementById(id);
      if (ref?.textContent) parts.push(ref.textContent);
    }
  }

  const placeholder = el.getAttribute('placeholder');
  if (placeholder) parts.push(placeholder);

  const name = el.getAttribute('name');
  if (name) parts.push(name.replace(/[_-]/g, ' '));

  if (el.id) parts.push(el.id.replace(/[_-]/g, ' '));

  const fieldContainer = el.closest('[data-automation-id], .field, .form-group, .application-question, fieldset');
  if (fieldContainer) {
    const heading = fieldContainer.querySelector('label, legend, .label, [class*="label"]');
    if (heading?.textContent && !parts.includes(heading.textContent)) {
      parts.push(heading.textContent);
    }
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function getDisplayLabel(el: HTMLElement): string {
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label?.textContent?.trim()) return label.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria.slice(0, 60);
  const placeholder = el.getAttribute('placeholder')?.trim();
  if (placeholder) return placeholder.slice(0, 60);
  const name = el.getAttribute('name')?.trim();
  if (name) return name.replace(/[_-]/g, ' ').slice(0, 60);
  return el.id || el.tagName.toLowerCase();
}

export function classifyField(el: HTMLElement): { key: FieldKey; confidence: number } | null {
  const inputType = (el.getAttribute('type') || '').toLowerCase();
  if (['hidden', 'submit', 'button', 'reset', 'password', 'file', 'image'].includes(inputType)) {
    return null;
  }

  const autocomplete = (el.getAttribute('autocomplete') || '').toLowerCase();
  const haystack = getElementLabelText(el).toLowerCase();
  if (!haystack && !autocomplete && inputType !== 'email' && inputType !== 'tel') {
    return null;
  }

  if (inputType === 'email') return { key: 'email', confidence: 0.99 };
  if (inputType === 'tel') return { key: 'phone', confidence: 0.97 };

  let best: { key: FieldKey; confidence: number } | null = null;

  for (const rule of FIELD_RULES) {
    if (rule.autocomplete && autocomplete && rule.autocomplete.includes(autocomplete)) {
      const score = rule.weight;
      if (!best || score > best.confidence) best = { key: rule.key, confidence: score };
      continue;
    }

    for (const pattern of rule.patterns) {
      if (pattern.test(haystack)) {
        // Avoid matching "fullName" over "firstName" / "lastName" / "company name"
        if (rule.key === 'fullName' && /\b(first|last|company|user|file|middle)\b/.test(haystack)) {
          continue;
        }
        const score = rule.weight * (haystack.length < 40 ? 1.0 : 0.92);
        if (!best || score > best.confidence) best = { key: rule.key, confidence: Math.round(score * 100) / 100 };
        break;
      }
    }
  }

  return best;
}

export function resolveProfileValue(key: FieldKey, profile: UserProfile): string {
  switch (key) {
    case 'firstName':
      return profile.firstName || profile.fullName.split(/\s+/)[0] || '';
    case 'lastName':
      return profile.lastName || profile.fullName.split(/\s+/).slice(1).join(' ') || '';
    case 'fullName':
      return profile.fullName || `${profile.firstName} ${profile.lastName}`.trim();
    case 'location':
      return profile.location || [profile.city, profile.state, profile.country].filter(Boolean).join(', ');
    case 'skills':
      return profile.skills.join(', ');
    case 'whyCompany':
      return (
        profile.customAnswers.whyCompany ||
        `I am excited to contribute my skills in ${profile.skills.slice(0, 4).join(', ') || 'software engineering'} to your team and learn in a high-impact environment.`
      );
    case 'coverLetter':
      return (
        profile.customAnswers.whyCompany ||
        profile.summary ||
        `I am a ${profile.degree || 'B.Tech'} student skilled in ${profile.skills.slice(0, 5).join(', ') || 'full-stack development'}.`
      );
    default:
      return String(profile[key as keyof UserProfile] ?? '');
  }
}
