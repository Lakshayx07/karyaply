import type { AppSettings, UserProfile } from '../types';
import { fetchServerAiAnswer } from './api';
import { extractSkills } from './atsMatcher';
import { buildProfileSummary } from './storage';

function buildLocalTemplate(
  question: string,
  profile: UserProfile,
  company: string,
  role: string,
  jobDescription: string
): string {
  const resumeSkills = profile.skills.length > 0 ? profile.skills : extractSkills(profile.resumeText);
  const jdSkills = jobDescription ? extractSkills(jobDescription) : [];
  const overlap = jdSkills.filter((s) => resumeSkills.includes(s));
  const skills = (overlap.length > 0 ? overlap : resumeSkills).slice(0, 4);
  const skillText = skills.length > 0 ? skills.join(', ') : 'modern software engineering and problem solving';
  const targetCompany = company || 'your team';
  const targetRole = role || 'this role';
  const q = question.toLowerCase();

  if (q.includes('cover letter')) {
    return `Dear ${targetCompany} Hiring Team,\n\nI am writing to express my interest in the ${targetRole} position. As a ${profile.degree || 'B.Tech'} student${profile.college ? ` at ${profile.college}` : ''}, I have built hands-on experience in ${skillText}. ${profile.customAnswers.proudProject ? `${profile.customAnswers.proudProject} ` : ''}\n\nI admire ${targetCompany}'s engineering focus and would love the opportunity to contribute clean, reliable code while learning from your team.\n\nWarm regards,\n${profile.fullName || 'Candidate'}`;
  }
  if (q.includes('why') && (q.includes('company') || q.includes('join') || q.includes('role'))) {
    return `I am excited about the ${targetRole} opportunity at ${targetCompany} because it connects directly with my work in ${skillText}. I want to contribute to real production systems, collaborate with strong engineers, and grow rapidly while solving meaningful user problems.`;
  }
  if (q.includes('about yourself') || q.includes('introduce')) {
    return `I am ${profile.fullName || 'a B.Tech student'} pursuing ${profile.degree || 'B.Tech'}${profile.branch ? ` in ${profile.branch}` : ''}${profile.college ? ` at ${profile.college}` : ''}. My core toolkit includes ${skillText}. I enjoy shipping full projects end-to-end and sharpening my fundamentals in DSA and system design.`;
  }
  return `My experience with ${skillText} prepares me well for the ${targetRole} role at ${targetCompany}. I focus on writing clean, maintainable code, learning quickly from feedback, and delivering practical solutions that solve real problems.`;
}

async function callGeminiDirect(prompt: string, apiKey: string): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 320 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini error (${res.status})`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Empty Gemini response');
  return text;
}

async function callOpenAiDirect(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'Write crisp, honest, first-person job application answers for students.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 320,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error (${res.status})`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty OpenAI response');
  return text;
}

export async function generateAnswer(params: {
  question: string;
  profile: UserProfile;
  settings: AppSettings;
  company: string;
  role: string;
  jobDescription: string;
}): Promise<{ answer: string; providerUsed: string }> {
  const summary = buildProfileSummary(params.profile);
  const prompt = [
    'Write a concise (under 120 words), authentic, first-person job application answer for a B.Tech student.',
    `Role: ${params.role || 'Software Engineering Intern'}`,
    `Company: ${params.company || 'the company'}`,
    params.jobDescription ? `JD excerpt: ${params.jobDescription.slice(0, 1000)}` : '',
    `Profile:\n${summary}`,
    `Question: ${params.question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  // 1) Try backend proxy first if reachable
  try {
    return await fetchServerAiAnswer(params.settings, {
      question: params.question,
      company: params.company,
      role: params.role,
      jobDescription: params.jobDescription,
      profileSummary: summary || 'B.Tech student applying for software roles.',
    });
  } catch {
    // Fall back to direct BYOK or local template
  }

  // 2) Try direct BYOK key if configured
  const key = params.settings.aiApiKey.trim();
  if (key) {
    try {
      if (params.settings.aiProvider === 'gemini' || (params.settings.aiProvider === 'auto' && key.startsWith('AIza'))) {
        return { answer: await callGeminiDirect(prompt, key), providerUsed: 'gemini' };
      }
      if (params.settings.aiProvider === 'openai' || (params.settings.aiProvider === 'auto' && key.startsWith('sk-'))) {
        return { answer: await callOpenAiDirect(prompt, key), providerUsed: 'openai' };
      }
    } catch {
      // Fall through to offline template
    }
  }

  // 3) Offline deterministic template fallback
  return {
    answer: buildLocalTemplate(params.question, params.profile, params.company, params.role, params.jobDescription),
    providerUsed: 'template',
  };
}
