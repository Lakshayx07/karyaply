import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { UserProfile } from '../types';
import { extractSkills } from './atsMatcher';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pages.push(strings.join(' '));
    }
    return pages.join('\n').replace(/\s+/g, ' ').trim();
  }
  return (await file.text()).trim();
}

export function parseResumeText(text: string, existing: UserProfile, fileName = ''): UserProfile {
  const clean = text.replace(/\r/g, '\n');

  // Email
  const emailMatch = clean.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  // Phone (supports +91, spaces, hyphens)
  const phoneMatch = clean.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/);
  // Links
  const linkedinMatch = clean.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = clean.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const portfolioMatch = clean.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s),]*/i);

  // CGPA
  const cgpaMatch = clean.match(/(?:cgpa|gpa)[:\s]*([0-9](?:\.[0-9]{1,2})?)/i);
  // Graduation year
  const gradYearMatch = clean.match(/\b(202[4-9]|2030)\b/);
  // Degree
  const degreeMatch = clean.match(/\b(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|BCA|MCA|B\.?\s?Sc)\b/i);
  // College heuristic
  const collegeMatch = clean.match(/([A-Z][A-Za-z&.,'\s]{3,55}(?:University|Institute of Technology|College|IIT|NIT|IIIT|School of Technology)[A-Za-z&.,'\s]{0,25})/);

  // Name heuristic: first meaningful words before email/phone/pipe
  const firstSegment = clean.split(/\n|[|•]/)[0]?.trim() || '';
  const nameCandidate = firstSegment
    .replace(/[a-zA-Z0-9._%+-]+@.*$/, '')
    .replace(/\+?\d[\d\s()-]{6,}.*$/, '')
    .trim();
  const nameParts = nameCandidate.split(/\s+/).filter((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w));
  const guessedFullName = nameParts.length >= 2 && nameParts.length <= 4 ? nameParts.join(' ') : existing.fullName;
  const firstName = guessedFullName ? guessedFullName.split(/\s+/)[0] : existing.firstName;
  const lastName = guessedFullName ? guessedFullName.split(/\s+/).slice(1).join(' ') : existing.lastName;

  const ensureHttps = (url: string) => (url.startsWith('http') ? url : `https://${url}`);
  const extractedSkills = extractSkills(clean);
  const mergedSkills = Array.from(new Set([...extractedSkills, ...existing.skills])).sort();

  const summary =
    existing.summary ||
    (extractedSkills.length > 0
      ? `B.Tech student skilled in ${extractedSkills.slice(0, 6).join(', ')}, passionate about building clean and reliable software.`
      : '');

  return {
    ...existing,
    firstName,
    lastName,
    fullName: guessedFullName,
    email: emailMatch?.[0] ?? existing.email,
    phone: phoneMatch?.[0]?.trim() ?? existing.phone,
    linkedin: linkedinMatch ? ensureHttps(linkedinMatch[0]) : existing.linkedin,
    github: githubMatch ? ensureHttps(githubMatch[0]) : existing.github,
    portfolio: portfolioMatch?.[0] ?? existing.portfolio,
    cgpa: cgpaMatch?.[1] ?? existing.cgpa,
    graduationYear: gradYearMatch?.[1] ?? existing.graduationYear,
    degree: degreeMatch?.[1]?.replace(/\s+/g, '') ?? existing.degree,
    college: collegeMatch?.[1]?.trim() ?? existing.college,
    skills: mergedSkills,
    summary,
    resumeFileName: fileName || existing.resumeFileName,
    resumeText: clean.slice(0, 20000),
  };
}
