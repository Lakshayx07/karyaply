import type { UserProfile } from '../types/app';

export type EntryKind = 'education' | 'experience' | 'projects';

export interface ResumeEntry {
  id: string;
  title: string;
  organization: string;
  location: string;
  dates: string;
  details: string;
  url: string;
}

export interface ResumeDraft {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  skills: string;
  achievements: string;
  education: ResumeEntry[];
  experience: ResumeEntry[];
  projects: ResumeEntry[];
}

export function newResumeEntry(): ResumeEntry {
  return { id: crypto.randomUUID(), title: '', organization: '', location: '', dates: '', details: '', url: '' };
}

export function startResumeDraft(profile: UserProfile): ResumeDraft {
  const fromUpload = Boolean(profile.resumeFileName) && !/^sample-(?:btech-)?resume\.(?:pdf|txt)$/i.test(profile.resumeFileName);
  const hasEducation = fromUpload && Boolean(profile.college && profile.degree);
  return {
    name: fromUpload ? profile.fullName : '',
    email: fromUpload ? profile.email : '',
    phone: fromUpload ? profile.phone : '',
    location: fromUpload ? profile.location : '',
    linkedin: fromUpload ? profile.linkedin : '',
    github: fromUpload ? profile.github : '',
    portfolio: fromUpload ? profile.portfolio : '',
    summary: fromUpload ? profile.summary : '',
    skills: fromUpload ? profile.skills.join(', ') : '',
    achievements: '',
    education: hasEducation ? [{
      ...newResumeEntry(),
      title: [profile.degree, profile.branch].filter(Boolean).join(', '),
      organization: profile.college,
      dates: profile.graduationYear,
      details: profile.cgpa ? 'CGPA: ' + profile.cgpa : '',
    }] : [],
    experience: [],
    projects: [],
  };
}

export interface ResumeLink {
  label: string;
  url: string;
}

export interface ResumeSection {
  title: string;
  text?: string;
  lines?: string[];
  entries?: {
    title: string;
    context: string;
    dates: string;
    points: string[];
    link?: ResumeLink;
  }[];
}

function splitLines(text: string): string[] {
  return text.split(/\r?\n/).map((line) => line.trim().replace(/^(?:[-*•]\s+)/, '')).filter(Boolean);
}

function webLink(value: string, fallbackLabel: string): ResumeLink | undefined {
  const text = value.trim();
  if (!text) return undefined;
  try {
    const url = new URL(/^[a-z]+:/i.test(text) ? text : 'https://' + text);
    if (!['https:', 'http:'].includes(url.protocol)) return undefined;
    const label = (url.host.replace(/^www\./i, '') + url.pathname.replace(/\/$/, '')).replace(/%20/g, ' ');
    return { label: label.length <= 52 ? label : fallbackLabel, url: url.href };
  } catch {
    return undefined;
  }
}

export function resumeContent(draft: ResumeDraft) {
  const sections: ResumeSection[] = [];
  if (draft.summary.trim()) sections.push({ title: 'Summary', text: draft.summary.trim() });

  const groups: [EntryKind, string][] = [['experience', 'Experience'], ['education', 'Education'], ['projects', 'Projects']];
  for (const [kind, title] of groups) {
    const entries = draft[kind].flatMap((entry) => {
      if (!entry.title.trim()) return [];
      return [{
        title: entry.title.trim(),
        context: [entry.organization.trim(), entry.location.trim()].filter(Boolean).join(' | '),
        dates: entry.dates.trim(),
        points: splitLines(entry.details),
        link: webLink(entry.url, 'Project link'),
      }];
    });
    if (entries.length) sections.push({ title, entries });
  }

  const skills = [...new Set(draft.skills.split(/[,;\n]/).map((skill) => skill.trim()).filter(Boolean))];
  if (skills.length) sections.push({ title: 'Technical skills', text: skills.join(' · ') });
  const achievements = splitLines(draft.achievements);
  if (achievements.length) sections.push({ title: 'Achievements', lines: achievements });

  const links = [
    webLink(draft.linkedin, 'LinkedIn'),
    webLink(draft.github, 'GitHub'),
    webLink(draft.portfolio, 'Portfolio'),
  ].filter((link): link is ResumeLink => Boolean(link));

  return {
    name: draft.name.trim(),
    contact: [draft.email.trim(), draft.phone.trim(), draft.location.trim()].filter(Boolean).join(' | '),
    links,
    sections,
  };
}

export type ResumeContent = ReturnType<typeof resumeContent>;
