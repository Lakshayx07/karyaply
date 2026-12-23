import type { UserProfile } from '../types/app';
import { extractSkills } from './atsMatcher';

export interface AuditFeedbackItem {
  id: string;
  category: string;
  severity: 'high' | 'medium' | 'good';
  title: string;
  remark: string;
  solution: string;
  example?: string;
}

export interface ResumeAuditResult {
  score: number;
  grade: 'Excellent' | 'Strong' | 'Average' | 'Needs Work' | 'Weak';
  wordCount: number;
  metricsCount: number;
  weakPhrasesFound: string[];
  breakdown: Array<{ label: string; score: number; max: number }>;
  improvements: AuditFeedbackItem[];
  strengths: string[];
}

const STRONG_VERBS = [
  'built', 'developed', 'engineered', 'designed', 'implemented', 'optimized',
  'reduced', 'increased', 'scaled', 'shipped', 'deployed', 'automated',
  'architected', 'launched', 'led', 'spearheaded', 'migrated', 'integrated',
  'accelerated', 'streamlined', 'refactored', 'delivered', 'authored',
];

const WEAK_PHRASES: Array<{ phrase: string; replacement: string }> = [
  { phrase: 'responsible for', replacement: 'Led / Owned / Engineered' },
  { phrase: 'worked on', replacement: 'Built / Developed / Implemented' },
  { phrase: 'helped with', replacement: 'Collaborated to build / Contributed to' },
  { phrase: 'assisted in', replacement: 'Supported delivery of / Built' },
  { phrase: 'team player', replacement: 'Show collaboration via a team project result' },
  { phrase: 'hardworking', replacement: 'Prove it with shipped projects & outcomes' },
  { phrase: 'hard working', replacement: 'Prove it with shipped projects & outcomes' },
  { phrase: 'passionate learner', replacement: 'List certifications, OSS PRs, or projects' },
  { phrase: 'fast learner', replacement: 'Mention how quickly you shipped a new stack' },
  { phrase: 'go-getter', replacement: 'Remove buzzword; highlight measurable initiative' },
  { phrase: 'synergy', replacement: 'Replace with plain engineering impact' },
  { phrase: 'duties included', replacement: 'Start bullets with action verbs + metrics' },
  { phrase: 'tried to', replacement: 'State the concrete result you delivered' },
];

function suggestComplementarySkills(currentSkills: string[]): string[] {
  const lowerSet = new Set(currentSkills.map((s) => s.toLowerCase()));
  const candidates: string[] = [];

  if (lowerSet.has('react') || lowerSet.has('next.js') || lowerSet.has('javascript')) {
    candidates.push('TypeScript', 'Tailwind CSS', 'Jest', 'Vite');
  }
  if (lowerSet.has('node.js') || lowerSet.has('express.js') || lowerSet.has('python') || lowerSet.has('java')) {
    candidates.push('REST APIs', 'PostgreSQL', 'Redis', 'Docker', 'CI/CD');
  }
  if (lowerSet.has('machine learning') || lowerSet.has('python')) {
    candidates.push('SQL', 'Pandas', 'NumPy', 'Git', 'FastAPI');
  }
  // Core CS & universal engineering terms
  candidates.push('Data Structures & Algorithms', 'Git', 'OOP', 'DBMS', 'SQL', 'Docker', 'AWS');

  return Array.from(new Set(candidates)).filter((s) => !lowerSet.has(s.toLowerCase())).slice(0, 5);
}

export function auditResumeProfile(profile: UserProfile): ResumeAuditResult {
  const fullText = [
    profile.resumeText,
    profile.summary,
    profile.customAnswers.proudProject,
    profile.skills.join(', '),
  ]
    .filter(Boolean)
    .join('\n');
  const lower = fullText.toLowerCase();
  const rawWords = (profile.resumeText || fullText).trim().split(/\s+/).filter(Boolean);
  const wordCount = rawWords.length;

  const breakdown: Array<{ label: string; score: number; max: number }> = [];
  const improvements: AuditFeedbackItem[] = [];
  const strengths: string[] = [];

  // 1. Parseability, Contact & Length Hygiene (15 pts)
  let parseScore = 0;
  if (profile.fullName.trim()) parseScore += 2;
  if (profile.email.trim()) parseScore += 3;
  if (profile.phone.trim()) parseScore += 2;
  if (profile.linkedin.trim()) parseScore += 2;
  if (profile.github.trim()) parseScore += 2;

  if (!profile.email.trim() || !profile.phone.trim()) {
    const missingContact = [!profile.email.trim() ? 'email' : '', !profile.phone.trim() ? 'phone number' : ''].filter(Boolean).join(' and ');
    improvements.push({
      id: 'contact',
      category: 'Header',
      severity: 'high',
      title: `Missing ${missingContact} in your header`,
      remark: `Our parser could not find a valid ${missingContact} at the top of your resume. Recruiters cannot shortlist profiles they cannot quickly contact.`,
      solution: 'Place a plain-text contact line directly below your name (avoid placing it inside PDF headers/footers or images, which ATS parsers often skip).',
      example: `${profile.fullName || 'Your Name'} | ${profile.email || 'you@college.edu'} | ${profile.phone || '+91 98765 43210'}`,
    });
  }

  if (wordCount >= 260 && wordCount <= 700) {
    parseScore += 4;
    strengths.push(`Ideal length (${wordCount} words)`);
  } else if (wordCount >= 140 && wordCount <= 900) {
    parseScore += 2;
    improvements.push({
      id: 'length',
      category: 'Length',
      severity: 'medium',
      title: wordCount < 260 ? `Resume is slightly brief (${wordCount} words)` : `Resume is slightly long (${wordCount} words)`,
      remark:
        wordCount < 260
          ? `Detected ${wordCount} readable words. Strong 1-page B.Tech resumes typically fall between 300–650 words so ATS has enough context.`
          : `Detected ${wordCount} words. Recruiters spend ~7 seconds scanning — bloated text dilutes your strongest skills.`,
      solution:
        wordCount < 260
          ? 'Expand 2–3 projects with 3 crisp bullets each: (1) what you built + tech stack, (2) engineering challenge/architecture, (3) measurable outcome.'
          : 'Trim older coursework/school bullets and tighten each bullet to 1–2 lines focused on results and tech keywords.',
    });
  } else {
    improvements.push({
      id: 'length',
      category: 'Length',
      severity: 'high',
      title: `Resume word count (${wordCount}) is outside ATS range`,
      remark:
        wordCount < 140
          ? `Only ${wordCount} words were extracted. Your resume may lack project/experience detail (or parts may be trapped inside images/tables).`
          : `Over ${wordCount} words found — likely pushing past 1 clean page for a student/fresher role.`,
      solution:
        wordCount < 140
          ? 'Export a single-column text-based PDF containing 300–600 words across Education, Skills, and 2–3 detailed Projects.'
          : 'Condense to 1 crisp page (300–650 words) by keeping only your top 3 projects and relevant technical skills.',
    });
  }

  if (!profile.linkedin.trim() || !profile.github.trim()) {
    const missingLinks = [!profile.github.trim() ? 'GitHub' : '', !profile.linkedin.trim() ? 'LinkedIn' : ''].filter(Boolean).join(' & ');
    improvements.push({
      id: 'links',
      category: 'Links',
      severity: 'high',
      title: `Add your ${missingLinks} link`,
      remark: `No clickable ${missingLinks} URL was detected. Engineering recruiters verify code quality on GitHub and profile authenticity on LinkedIn before scheduling interviews.`,
      solution: 'Include full clean URLs (not just icon images) right in your contact header and pin 2–3 strong repos with READMEs.',
      example: 'github.com/yourhandle  |  linkedin.com/in/yourhandle',
    });
  } else {
    strengths.push('Complete header with GitHub & LinkedIn');
  }
  breakdown.push({ label: 'ATS Parseability & Links', score: Math.min(15, parseScore), max: 15 });

  // 2. Standard ATS Section Headings (20 pts)
  const hasEducation = /\beducation\b/i.test(lower);
  const hasSkillsSection = /\b(technical\s+)?skills\b/i.test(lower);
  const hasProjectsOrExp = /\b(projects?|experience|internships?|work\s+history)\b/i.test(lower);
  const hasBonusSection = /\b(achievements?|certifications?|awards?|summary|objective|coursework|hackathons?)\b/i.test(lower);

  const sectionScore =
    (hasEducation ? 6 : 0) +
    (hasSkillsSection ? 5 : 0) +
    (hasProjectsOrExp ? 6 : 0) +
    (hasBonusSection ? 3 : 0);

  if (!hasEducation || !hasSkillsSection || !hasProjectsOrExp) {
    const missing = [
      !hasEducation ? 'Education' : '',
      !hasSkillsSection ? 'Technical Skills' : '',
      !hasProjectsOrExp ? 'Projects / Experience' : '',
    ].filter(Boolean);
    improvements.push({
      id: 'sections',
      category: 'Structure',
      severity: 'high',
      title: `Missing standard ATS heading${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}`,
      remark: `Standard ATS parsers look for exact section titles to split your resume into fields. We could not detect: ${missing.join(', ')}.`,
      solution: 'Rename creative headings (like "What I Know" or "My Journey") to standard uppercase titles on their own line.',
      example: missing.map((m) => m.toUpperCase()).join('\n'),
    });
  } else {
    strengths.push('All standard ATS sections present');
  }
  breakdown.push({ label: 'Standard Sections', score: sectionScore, max: 20 });

  // 3. Hard Technical Skill Breadth (25 pts)
  const detectedSkills = Array.from(new Set([...profile.skills, ...extractSkills(fullText)]));
  const skillCount = detectedSkills.length;
  const skillScore = Math.min(25, Math.round((skillCount / 13) * 25));
  const suggested = suggestComplementarySkills(detectedSkills);

  if (skillCount < 7) {
    improvements.push({
      id: 'skills-low',
      category: 'Keywords',
      severity: 'high',
      title: `Low technical keyword count (${skillCount} skills detected)`,
      remark: `ATS shortlisting filters match job-description skills directly against your resume. Only ${skillCount} recognized tech skills were found, which is low for software/CS roles.`,
      solution: `Group 11–15 skills you genuinely know into clean categories. Based on your stack, consider adding relevant ones from: ${suggested.join(', ')}.`,
      example: `Languages: ${detectedSkills.slice(0, 3).join(', ') || 'JavaScript, Python, SQL'} | Tools: ${suggested.slice(0, 3).join(', ')}`,
    });
  } else if (skillCount < 11) {
    improvements.push({
      id: 'skills-mid',
      category: 'Keywords',
      severity: 'medium',
      title: `Expand keyword coverage (${skillCount} skills detected)`,
      remark: `You have a good base (${skillCount} skills), but competitive internship resumes average 11–15 exact stack & CS core keywords.`,
      solution: `Only if you've actually used them, weave complementary skills like ${suggested.join(', ')} into both your Skills list and project bullets.`,
    });
  } else {
    strengths.push(`Strong keyword breadth (${skillCount} skills)`);
  }
  breakdown.push({ label: 'Hard Skills & Keywords', score: skillScore, max: 25 });

  // 4. Quantified Impact & Metrics (20 pts)
  const metricMatches =
    fullText.match(
      /\b\d+(?:\.\d+)?(?:\s*%|\+|x\b|k\b|m\b|ms\b|s\b| users| students| downloads| requests| customers| repos| stars| hrs| hours| days)/gi
    ) ?? [];
  const metricsCount = metricMatches.length;
  const impactScore =
    metricsCount >= 5 ? 20 : metricsCount === 4 ? 17 : metricsCount === 3 ? 14 : metricsCount === 2 ? 10 : metricsCount === 1 ? 6 : 2;

  if (metricsCount < 3) {
    improvements.push({
      id: 'metrics',
      category: 'Impact',
      severity: 'high',
      title: metricsCount === 0 ? 'No measurable results or numbers found' : `Only ${metricsCount} quantified metric${metricsCount === 1 ? '' : 's'} found`,
      remark: `Your bullets describe tasks without showing scale or outcome. ATS platforms like Resume Worded score measurable impact heavily because numbers prove real engineering value.`,
      solution: 'Apply the X-Y-Z formula: "Accomplished [X] as measured by [Y], by doing [Z]" — use users, latency (ms), % speedup, test coverage, or API endpoints.',
      example: 'Before: Built a fast backend API.\nAfter: Engineered a Node.js REST API serving 400+ students, cutting p95 latency by 38% via SQL indexing.',
    });
  } else {
    strengths.push(`${metricsCount} quantified impact metrics`);
  }
  breakdown.push({ label: 'Quantified Impact', score: impactScore, max: 20 });

  // 5. Action Verbs & Weak-Phrase Penalty (10 pts)
  const strongVerbHits = STRONG_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(lower));
  const weakMatches = WEAK_PHRASES.filter((w) => lower.includes(w.phrase));
  const weakPhrasesFound = weakMatches.map((w) => w.phrase);
  const rawVerbScore = Math.min(10, strongVerbHits.length * 2) - weakMatches.length * 2.5;
  const verbScore = Math.max(0, Math.min(10, Math.round(rawVerbScore)));

  if (weakMatches.length > 0) {
    const swaps = weakMatches
      .slice(0, 3)
      .map((w) => `"${w.phrase}" → ${w.replacement}`)
      .join(' | ');
    improvements.push({
      id: 'weak-phrases',
      category: 'Writing',
      severity: 'high',
      title: `Remove ${weakMatches.length} weak phrase${weakMatches.length === 1 ? '' : 's'}: "${weakPhrasesFound.slice(0, 3).join('", "')}"`,
      remark: `Passive or cliché wording weakens credibility and wastes valuable ATS real estate. Detected: ${weakPhrasesFound.join(', ')}.`,
      solution: `Swap each phrase directly with concrete engineering ownership: ${swaps}.`,
      example: 'Instead of "Worked on a React app" → "Built a responsive React + TypeScript app with 12 reusable components."',
    });
  } else if (strongVerbHits.length < 4) {
    improvements.push({
      id: 'verbs',
      category: 'Writing',
      severity: 'medium',
      title: `Use stronger verbs to open your bullets (${strongVerbHits.length} found)`,
      remark: `Only ${strongVerbHits.length} strong action verb${strongVerbHits.length === 1 ? '' : 's'} appeared in your text. Varied action verbs make achievements stand out quickly.`,
      solution: 'Open every bullet with a sharp past-tense verb and avoid repeating the same word twice in a row.',
      example: 'Built · Engineered · Optimized · Automated · Deployed · Reduced · Scaled · Led',
    });
  } else {
    strengths.push('Strong, crisp action verbs (no clichés)');
  }
  breakdown.push({ label: 'Action Verbs & Tone', score: verbScore, max: 10 });

  // 6. Dates, Education & Completeness (10 pts)
  const hasDates = /\b(20\d{2})\b/.test(fullText);
  const eduScore =
    (profile.college.trim() ? 3 : 0) +
    (profile.degree.trim() ? 2 : 0) +
    (profile.cgpa.trim() ? 2 : 0) +
    (hasDates ? 3 : 0);

  if (!profile.cgpa.trim() || !hasDates || !profile.college.trim()) {
    const missingEdu = [
      !profile.college.trim() ? 'college name' : '',
      !hasDates ? 'graduation/project dates' : '',
      !profile.cgpa.trim() ? 'CGPA/GPA' : '',
    ].filter(Boolean);
    improvements.push({
      id: 'dates-edu',
      category: 'Education',
      severity: 'medium',
      title: `Add missing academic info: ${missingEdu.join(', ')}`,
      remark: `Campus and internship screeners frequently filter by passing year and CGPA. Missing ${missingEdu.join(' and ')} can hide your resume from eligible shortlists.`,
      solution: 'Format your Education block cleanly on 2 lines with consistent year ranges (YYYY – YYYY) and your current CGPA scale.',
      example: `${profile.college || 'University Name'} | ${profile.degree || 'B.Tech'} in ${profile.branch || 'Computer Science'}\n2024 – ${profile.graduationYear || '2027'} | CGPA: ${profile.cgpa || '8.5 / 10'}`,
    });
  }
  breakdown.push({ label: 'Dates & Academics', score: eduScore, max: 10 });

  const totalScore = Math.max(0, Math.min(100, breakdown.reduce((sum, b) => sum + b.score, 0)));
  const grade: ResumeAuditResult['grade'] =
    totalScore >= 85
      ? 'Excellent'
      : totalScore >= 72
      ? 'Strong'
      : totalScore >= 58
      ? 'Average'
      : totalScore >= 42
      ? 'Needs Work'
      : 'Weak';

  return {
    score: totalScore,
    grade,
    wordCount,
    metricsCount,
    weakPhrasesFound,
    breakdown,
    improvements: improvements.sort((a, b) => (a.severity === 'high' ? -1 : b.severity === 'high' ? 1 : 0)),
    strengths,
  };
}
