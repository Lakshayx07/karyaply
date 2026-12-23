import type { UserProfile, WebSettings } from '../types/app';
import { apiAiAnswer } from './api';
import { extractSkills } from './atsMatcher';
import { buildProfileSummary } from './storage';

function localTemplate(question: string, profile: UserProfile, company: string, role: string, jd: string): string {
  const resumeSkills = profile.skills.length > 0 ? profile.skills : extractSkills(profile.resumeText);
  const jdSkills = jd ? extractSkills(jd) : [];
  const overlap = jdSkills.filter((s) => resumeSkills.includes(s));
  const skills = (overlap.length > 0 ? overlap : resumeSkills).slice(0, 4).join(', ') || 'full-stack software engineering';
  const targetCo = company || 'your team';
  const targetRole = role || 'Software Engineering Intern';
  const q = question.toLowerCase();

  if (q.includes('cover letter')) {
    return `Dear ${targetCo} Hiring Team,\n\nI am excited to apply for the ${targetRole} role. As a ${profile.degree || 'B.Tech'} student${profile.college ? ` at ${profile.college}` : ''}, I have built hands-on experience in ${skills}. ${profile.customAnswers.proudProject ? `${profile.customAnswers.proudProject} ` : ''}\n\nWhat excites me about ${targetCo} is the chance to contribute clean, reliable code to real products while learning from strong engineers. I would love to discuss how I can add value to your team.\n\nWarm regards,\n${profile.fullName || 'Candidate'}`;
  }
  if (q.includes('why')) {
    return `I am drawn to ${targetCo} because the ${targetRole} position matches the exact toolkit I have been sharpening through projects in ${skills}. I want to ship production software, receive thoughtful engineering feedback, and solve problems that matter to real users.`;
  }
  if (q.includes('about yourself') || q.includes('introduce')) {
    return `I am ${profile.fullName || 'a B.Tech student'} studying ${profile.degree || 'B.Tech'}${profile.branch ? ` in ${profile.branch}` : ''}${profile.college ? ` at ${profile.college}` : ''}. My core skills include ${skills}. I love taking projects from idea to deployment and practicing strong DSA and system design fundamentals.`;
  }
  return `My experience in ${skills} maps directly to the ${targetRole} role at ${targetCo}. ${profile.customAnswers.proudProject || 'In my recent projects, I focused on writing maintainable code, testing edge cases, and shipping end-to-end features quickly.'}`;
}

export async function generateTailoredAnswer(params: {
  question: string;
  company: string;
  role: string;
  jobDescription: string;
  profile: UserProfile;
  settings: WebSettings;
}): Promise<{ answer: string; providerUsed: string }> {
  const summary = buildProfileSummary(params.profile);

  // 1) Try backend API first
  try {
    return await apiAiAnswer(params.settings, {
      question: params.question,
      company: params.company,
      role: params.role,
      jobDescription: params.jobDescription,
      profileSummary: summary,
    });
  } catch {
    // fallback below
  }

  // 2) Try direct BYOK Gemini / OpenAI if configured
  const key = params.settings.aiApiKey.trim();
  if (key) {
    const prompt = [
      'Write a concise (<130 words), honest, first-person job application answer for a B.Tech student.',
      `Role: ${params.role || 'Software Engineering Intern'}`,
      `Company: ${params.company || 'the company'}`,
      params.jobDescription ? `JD: ${params.jobDescription.slice(0, 1000)}` : '',
      `Profile:\n${summary}`,
      `Question: ${params.question}`,
    ].filter(Boolean).join('\n\n');

    try {
      if (params.settings.aiProvider === 'gemini' || (params.settings.aiProvider === 'auto' && key.startsWith('AIza'))) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) return { answer: text, providerUsed: 'gemini' };
        }
      } else if (params.settings.aiProvider === 'openai' || (params.settings.aiProvider === 'auto' && key.startsWith('sk-'))) {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.5,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content?.trim();
          if (text) return { answer: text, providerUsed: 'openai' };
        }
      }
    } catch {
      // fall through to template
    }
  }

  return {
    answer: localTemplate(params.question, params.profile, params.company, params.role, params.jobDescription),
    providerUsed: 'template',
  };
}
