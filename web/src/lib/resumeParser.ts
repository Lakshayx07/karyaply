import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { UserProfile } from '../types/app';
import { extractSkills } from './atsMatcher';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function extractResumeFileText(file: File): Promise<string> {
  if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    let doc;
    try {
      doc = await pdfjsLib.getDocument({ data: buffer }).promise;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('password')) {
        throw new Error('This PDF is password-protected. Please unlock it or export an unlocked PDF resume.');
      }
      throw new Error('This PDF appears corrupted or unreadable. Please try exporting your resume as a fresh PDF.');
    }
    const pages: string[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, 10); i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ('str' in item ? item.str : '')).filter(Boolean).join(' '));
    }
    return pages.join('\n').replace(/\s+/g, ' ').trim();
  }
  return (await file.text()).trim();
}

export function parseResumeIntoProfile(text: string, existing: UserProfile, fileName: string): UserProfile {
  const clean = text.replace(/\r/g, '\n');
  const email = clean.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] ?? existing.email;
  const phone = clean.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/)?.[0]?.trim() ?? existing.phone;
  const linkedinRaw = clean.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)?.[0];
  const githubRaw = clean.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i)?.[0];
  const portfolio = clean.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s),]*/i)?.[0] ?? existing.portfolio;
  const cgpa = clean.match(/(?:cgpa|gpa)[:\s]*([0-9](?:\.[0-9]{1,2})?)/i)?.[1] ?? existing.cgpa;
  const graduationYear = clean.match(/\b(202[4-9]|2030)\b/)?.[1] ?? existing.graduationYear;
  const degree = clean.match(/\b(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|BCA|MCA|B\.?\s?Sc)\b/i)?.[1]?.replace(/\s+/g, '') ?? existing.degree;
  const college = clean.match(/([A-Z][A-Za-z&.,'\s]{3,55}(?:University|Institute of Technology|College|IIT|NIT|IIIT|School of Technology)[A-Za-z&.,'\s]{0,25})/)?.[1]?.trim() ?? existing.college;

  const firstSegment = clean.split(/\n|[|•]/)[0]?.trim() || '';
  const nameTokens = firstSegment
    .replace(/[a-zA-Z0-9._%+-]+@.*$/, '')
    .replace(/\+?\d[\d\s()-]{6,}.*$/, '')
    .trim()
    .split(/\s+/)
    .filter((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w));

  const fullName = nameTokens.length >= 2 && nameTokens.length <= 4 ? nameTokens.join(' ') : existing.fullName;
  const firstName = fullName.split(/\s+/)[0] || existing.firstName;
  const lastName = fullName.split(/\s+/).slice(1).join(' ') || existing.lastName;

  const ensureHttps = (url: string) => (url.startsWith('http') ? url : `https://${url}`);
  const skills = Array.from(new Set([...extractSkills(clean), ...existing.skills])).sort();

  return {
    ...existing,
    firstName,
    lastName,
    fullName,
    email,
    phone,
    linkedin: linkedinRaw ? ensureHttps(linkedinRaw) : existing.linkedin,
    github: githubRaw ? ensureHttps(githubRaw) : existing.github,
    portfolio,
    cgpa,
    graduationYear,
    degree,
    college,
    skills,
    resumeFileName: fileName,
    resumeText: clean.slice(0, 20000),
  };
}
