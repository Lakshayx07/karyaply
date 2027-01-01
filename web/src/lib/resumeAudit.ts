import { extractSkills } from './atsMatcher';

export interface AuditFeedbackItem {
  id: string;
  category: string;
  severity: 'high' | 'medium';
  title: string;
  remark: string;
  solution: string;
  evidence?: string;
  rewrite?: string;
}

interface ResumeAuditResult {
  score: number;
  grade: 'Excellent' | 'Strong' | 'Average' | 'Needs Work' | 'Weak';
  wordCount: number;
  metricsCount: number;
  weakPhrasesFound: string[];
  breakdown: Array<{ label: string; score: number; max: number }>;
  improvements: AuditFeedbackItem[];
  strengths: string[];
}

const STRONG_VERBS = /\b(?:built|developed|engineered|designed|implemented|optimized|reduced|increased|scaled|shipped|deployed|automated|architected|launched|led|spearheaded|migrated|integrated|accelerated|streamlined|refactored|delivered|authored)\b/gi;
const WEAK_PHRASES = /\b(?:responsible for|worked on|helped with|assisted in|team player|hard[ -]?working|passionate learner|fast learner|go-getter|synergy|duties included|tried to)\b/gi;
const METRICS = /\b\d+(?:[,.]\d+)*\+?(?:\s*%|\s*(?:ms|seconds|minutes|users|students|downloads|requests|customers|repositories|repos|tests|stars|hours|days)\b)/gi;
const BULLETS = /(?:^|\s)[•●▪◦]\s*|^\s*[-*]\s+/gm;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE = /(?:^|[\s|:])((?:\+\d{1,3}[ .-]?)?(?:\(\d{2,5}\)[ .-]?)?\d{3,5}[ .-]?\d{3,5})(?![.\dA-Za-z])/m;
const LINKEDIN = /\b(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i;
const GITHUB = /\b(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i;
const SECTION_NAMES = 'education|academics|qualifications|(?:technical )?skills|technical toolkit|technologies|(?:selected )?projects?|(?:work |professional )?experience|internships?|work history|achievements?|certifications?|awards?|summary|objective|coursework|hackathons?|interests|languages|volunt(?:eer|eering)';
const EDUCATION_HEADINGS = /^(?:education|academics|qualifications)$/i;
const SKILL_HEADINGS = /^(?:(?:technical )?skills|technical toolkit|technologies)$/i;
const EXPERIENCE_HEADINGS = /^(?:(?:selected )?projects?|(?:work |professional )?experience|internships?|work history)$/i;

function detectedSections(text: string) {
  const headings = [...text.matchAll(new RegExp(`^\\s{0,8}(?:#{1,6}[ \\t]+)?(${SECTION_NAMES})[ \\t]*(?::[ \\t]*|$)`, 'gim'))];
  return headings.map((match, index) => ({
    heading: match[1],
    content: text.slice(match.index + match[0].length, headings[index + 1]?.index).trim(),
  }));
}

function sentenceSnippets(text: string) {
  return text.replace(BULLETS, '\n')
    .split(/\n|\s*\|\s*|(?<=[.!?])\s+(?=[A-Z])/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length >= 12 && part.length <= 240 && !EMAIL.test(part));
}

function rewriteContribution(line: string) {
  // Change wording only when the replacement preserves the level of ownership.
  if (/^worked on\s+\S/i.test(line)) return line.replace(/^worked on/i, 'Contributed to');
  if (/^helped with\s+\S/i.test(line)) return line.replace(/^helped with/i, 'Supported');
  if (/^assisted in\s+\S/i.test(line)) return line.replace(/^assisted in/i, 'Contributed to');
  return undefined;
}

export function auditResumeText(resumeText: string): ResumeAuditResult {
  const text = resumeText.replace(/\r\n?/g, '\n').trim();
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const improvements: AuditFeedbackItem[] = [];
  const strengths: string[] = [];
  const breakdown: ResumeAuditResult['breakdown'] = [];

  const sections = detectedSections(text);
  const snippets = sentenceSnippets(text);
  const education = sections.find(({ heading }) => EDUCATION_HEADINGS.test(heading));
  const skillSection = sections.find(({ heading }) => SKILL_HEADINGS.test(heading));
  const experience = sections.find(({ heading }) => EXPERIENCE_HEADINGS.test(heading));
  const extraSection = sections.some(({ heading }) => /^(?:achievements?|certifications?|awards?|summary|objective|coursework|hackathons?)$/i.test(heading));
  // Some PDF extracts collapse all lines. Treat likely labels as clues in that case.
  const flattened = !text.includes('\n');
  const hasEducation = Boolean(education) || (flattened && /\beducation\b/i.test(text));
  const hasSkills = Boolean(skillSection) || (flattened && /\b(?:technical )?skills\b/i.test(text));
  const hasExperience = Boolean(experience) || (flattened && /\b(?:projects|experience|internships|work history)\b/i.test(text));

  const email = text.match(EMAIL)?.[0];
  const phone = [...(text.matchAll(new RegExp(PHONE.source, 'gm')))].map((match) => match[1])
    .find((value) => /^\d{10,15}$/.test(value.replace(/\D/g, '')));
  const linkedin = text.match(LINKEDIN)?.[0];
  const github = text.match(GITHUB)?.[0];
  const contact = [email, phone].filter(Boolean).join(' | ');
  const contactMissing = [email ? '' : 'email address', phone ? '' : 'phone number'].filter(Boolean);
  const matches = [email, phone, linkedin, github].filter(Boolean).length;
  const lengthScore = wordCount >= 260 && wordCount <= 700 ? 5 : wordCount >= 140 && wordCount <= 900 ? 2 : 0;
  breakdown.push({ label: 'Contact & length', score: matches * 2.5 + lengthScore, max: 15 });

  if (contactMissing.length) {
    improvements.push({
      id: 'contact',
      category: 'Contact',
      severity: 'high',
      title: `Check your ${contactMissing.join(' and ')}`,
      remark: `The extracted text did not contain a recognizable ${contactMissing.join(' or ')}.`,
      solution: 'Check the original file. Put the correct contact details near your name as selectable text.',
      evidence: contact || undefined,
      rewrite: contact ? `Contact
${contact}` : undefined,
    });
  } else {
    strengths.push('Email address and phone number detected');
  }

  if (lengthScore < 5) {
    const brief = wordCount < 260;
    improvements.push({
      id: 'length',
      category: 'Length',
      severity: 'medium',
      title: `Extracted length is ${wordCount} words`,
      remark: brief
        ? 'The extracted text is below the reference range used in this check. Some details may have been missed during extraction.'
        : 'The extracted text is above the reference range used in this check.',
      solution: brief
        ? 'Compare the extracted text with the original. If anything important is missing, add specific details you can verify about your work.'
        : 'Trim repeated information and keep the details most relevant to the role you want.',
    });
  }

  const missing = [hasEducation ? '' : 'Education', hasSkills ? '' : 'Skills', hasExperience ? '' : 'Projects or Experience'].filter(Boolean);
  breakdown.push({
    label: 'Section headings',
    score: (hasEducation ? 6 : 0) + (hasSkills ? 5 : 0) + (hasExperience ? 6 : 0) + (extraSection ? 3 : 0),
    max: 20,
  });

  if (missing.length) {
    improvements.push({
      id: 'sections',
      category: 'Structure',
      severity: 'high',
      title: `Review section labels: ${missing.join(', ')}`,
      remark: `These labels could not be identified in the extracted text: ${missing.join(', ')}.`,
      solution: 'Check how the headings appear in the original. Use clear labels for the sections you already have.',
    });
  } else if (!flattened) {
    strengths.push('Education, skills, and project or experience headings detected');
  }

  // Use the vocabulary for detection, but show only terms that occur literally in the source.
  const skills = extractSkills(text).flatMap((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = text.match(new RegExp(`(?:^|[^\\w])(${escaped})(?!\\w)`, 'i'));
    return match ? [match[1]] : [];
  });
  breakdown.push({ label: 'Recognized technical terms', score: Math.min(25, Math.round(skills.length / 13 * 25)), max: 25 });
  if (skills.length < 11) {
    const source = skillSection?.content;
    improvements.push({
      id: 'skills',
      category: 'Skills',
      severity: 'medium',
      title: `${skills.length} technical terms recognized`,
      remark: skills.length
        ? `The checker recognized these terms in the resume: ${skills.join(', ')}.`
        : 'The checker did not recognize any terms from its technical vocabulary in the extracted text.',
      solution: 'Check that the skills you already have are easy to find and connect them to the work where you used them.',
      evidence: source && source.length <= 240 ? source : undefined,
      rewrite: source && source.length <= 240 ? `Skills\n${source}` : undefined,
    });
  } else {
    strengths.push(`${skills.length} technical terms recognized`);
  }

  const metrics = text.match(METRICS) ?? [];
  const metricsCount = metrics.length;
  const impactPoints = [2, 6, 10, 14, 17, 20];
  breakdown.push({ label: 'Numbers & measures', score: impactPoints[Math.min(metricsCount, 5)], max: 20 });
  if (metricsCount < 3) {
    const evidence = snippets.find((part) => part.match(METRICS));
    improvements.push({
      id: 'metrics',
      category: 'Impact',
      severity: 'medium',
      title: metricsCount ? `Review ${metricsCount} detected measure${metricsCount === 1 ? '' : 's'}` : 'Review how you describe results',
      remark: metricsCount
        ? `Recognized measures in the resume: ${metrics.join(', ')}. Check whether they are tied to a result.`
        : 'The extracted text did not contain an outcome in a number format this checker recognizes.',
      solution: 'Explain the outcome in your own words. Add a number only if you can verify it.',
      evidence,
    });
  } else {
    strengths.push(`${metricsCount} number or measure references detected`);
  }

  const strongVerbs = new Set((text.match(STRONG_VERBS) ?? []).map((verb) => verb.toLowerCase()));
  const weakPhrasesFound = [...new Set((text.match(WEAK_PHRASES) ?? []).map((phrase) => phrase.toLowerCase()))];
  const verbScore = Math.min(10, Math.max(0, Math.min(10, strongVerbs.size * 2) - weakPhrasesFound.length * 2));
  breakdown.push({ label: 'Action wording', score: verbScore, max: 10 });

  if (weakPhrasesFound.length) {
    const evidence = snippets.find((part) => rewriteContribution(part)) ??
      snippets.find((part) => part.match(WEAK_PHRASES));
    improvements.push({
      id: 'weak-phrases',
      category: 'Writing',
      severity: 'medium',
      title: 'Make your contribution clearer',
      remark: `General phrases found in the resume: ${weakPhrasesFound.map((phrase) => `“${phrase}”`).join(', ')}.`,
      solution: 'Describe your own contribution as specifically as the evidence allows. Keep the original scope of your role.',
      evidence,
      rewrite: evidence ? rewriteContribution(evidence) : undefined,
    });
  } else if (strongVerbs.size < 4 && experience?.content) {
    improvements.push({
      id: 'verbs',
      category: 'Writing',
      severity: 'medium',
      title: 'Clarify what you did',
      remark: `The checker recognized ${strongVerbs.size} distinct action verbs in the extracted text.`,
      solution: 'Where a description is unclear, start with an action you actually took and name the work it relates to.',
      evidence: sentenceSnippets(experience.content)[0],
    });
  }

  const academicText = education?.content || (flattened ? text : '');
  const hasYear = /\b(?:19|20)\d{2}\b/.test(academicText);
  const hasDegree = /\b(?:b\.?\s?tech|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca|bba|mba|bachelor|master|diploma|ph\.?d)\b/i.test(academicText);
  const hasInstitution = /\b(?:college|university|institute|school|iit|nit|iiit)\b/i.test(academicText);
  const hasGrade = /\b(?:cgpa|gpa)\s*[:=-]?\s*\d/i.test(academicText);
  breakdown.push({
    label: 'Education details',
    score: (hasInstitution ? 3 : 0) + (hasDegree ? 2 : 0) + (hasYear ? 3 : 0) + (hasGrade ? 2 : 0),
    max: 10,
  });
  const academicMissing = [hasInstitution ? '' : 'institution name', hasDegree ? '' : 'degree', hasYear ? '' : 'year', hasGrade ? '' : 'CGPA/GPA'].filter(Boolean);
  if (hasEducation && academicMissing.length) {
    improvements.push({
      id: 'education',
      category: 'Education',
      severity: 'medium',
      title: 'Review your education details',
      remark: `Could not identify: ${academicMissing.join(', ')}.`,
      solution: 'Check the original education section. Add only details that apply to you, using your actual degree and dates.',
      evidence: education?.content && education.content.length <= 240 ? education.content : undefined,
      rewrite: education?.content && education.content.length <= 240 ? `Education\n${education.content}` : undefined,
    });
  }

  const score = Math.round(breakdown.reduce((sum, category) => sum + category.score, 0));
  const grade = score >= 85 ? 'Excellent' : score >= 72 ? 'Strong' : score >= 58 ? 'Average' : score >= 42 ? 'Needs Work' : 'Weak';
  return { score, grade, wordCount, metricsCount, weakPhrasesFound, breakdown, improvements, strengths };
}
