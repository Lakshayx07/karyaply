import { config } from '../config.js';
import { extractSkills } from './atsMatcher.js';

export type AnswerProvider = 'gemini' | 'openai' | 'template';

export interface AnswerRequest {
  question: string;
  company?: string;
  role?: string;
  jobDescription?: string;
  profileSummary: string;
  provider?: 'gemini' | 'openai' | 'auto';
  apiKey?: string;
  maxWords?: number;
}

export interface AnswerResponse {
  answer: string;
  providerUsed: AnswerProvider;
}

function buildPrompt(input: AnswerRequest): string {
  const maxWords = input.maxWords ?? 130;
  return [
    'You are helping a B.Tech student write a crisp, authentic, first-person job application answer.',
    `Keep it under ${maxWords} words, honest, specific, and free of buzzword fluff or placeholders.`,
    'Only reference skills and experiences actually present in the candidate profile below.',
    '',
    `Role: ${input.role || 'Software Engineering Intern / New Grad'}`,
    `Company: ${input.company || 'the company'}`,
    input.jobDescription ? `Job Description (excerpt): ${input.jobDescription.slice(0, 1200)}` : '',
    '',
    `Candidate Profile:\n${input.profileSummary.slice(0, 2200)}`,
    '',
    `Application Question:\n${input.question}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 350 },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini returned an empty response');
  return text;
}

async function callOpenAI(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You write concise, honest, tailored job application answers for engineering students.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 350,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('OpenAI returned an empty response');
  return text;
}

function buildTemplateFallback(input: AnswerRequest): string {
  const role = input.role || 'this role';
  const company = input.company || 'your team';
  const resumeSkills = extractSkills(input.profileSummary);
  const jdSkills = input.jobDescription ? extractSkills(input.jobDescription) : [];
  const overlap = jdSkills.filter((s) => resumeSkills.includes(s));
  const highlighted = (overlap.length > 0 ? overlap : resumeSkills).slice(0, 4);
  const skillText = highlighted.length > 0 ? highlighted.join(', ') : 'full-stack software development and problem solving';

  const q = input.question.toLowerCase();
  if (q.includes('cover letter')) {
    return `Dear ${company} Hiring Team,\n\nI am excited to apply for the ${role} position. Through my coursework and hands-on projects, I have built practical experience with ${skillText}. I enjoy turning messy real-world problems into clean, reliable software and shipping iteratively.\n\nWhat draws me to ${company} is the opportunity to contribute to high-impact engineering work while learning from experienced mentors. I would welcome the chance to discuss how my background can support your team.\n\nBest regards,\n${input.profileSummary.split('\n')[0]?.replace(/^Name:\s*/i, '').trim() || 'Candidate'}`;
  }

  if (q.includes('why') && (q.includes('company') || q.includes('join') || q.includes('work here'))) {
    return `I am drawn to ${company} because the ${role} position directly aligns with the skills I have been building through projects in ${skillText}. I want to work in an environment where I can ship production code, receive thoughtful engineering feedback, and solve problems that meaningfully impact users.`;
  }

  if (q.includes('about yourself') || q.includes('introduce')) {
    return `I am a B.Tech student focused on building reliable software systems, with hands-on experience in ${skillText}. I enjoy taking projects from idea to deployment, collaborating cleanly with code reviews, and continuously strengthening my fundamentals in data structures and system design. I am excited to bring that energy to the ${role} role at ${company}.`;
  }

  return `My background in ${skillText} maps closely to the requirements for ${role} at ${company}. In my recent projects, I focused on writing maintainable code, debugging edge cases systematically, and shipping end-to-end features that solve real user problems. I am eager to contribute quickly and keep learning with your team.`;
}

export async function generateApplicationAnswer(input: AnswerRequest): Promise<AnswerResponse> {
  const prompt = buildPrompt(input);
  const preferred = input.provider ?? 'auto';
  const userKey = input.apiKey?.trim();

  if (preferred === 'gemini' || (preferred === 'auto' && (userKey?.startsWith('AIza') || config.geminiApiKey))) {
    const key = preferred === 'gemini' ? userKey || config.geminiApiKey : userKey?.startsWith('AIza') ? userKey : config.geminiApiKey;
    if (key) {
      const answer = await callGemini(prompt, key);
      return { answer, providerUsed: 'gemini' };
    }
  }

  if (preferred === 'openai' || (preferred === 'auto' && (userKey?.startsWith('sk-') || config.openaiApiKey))) {
    const key = preferred === 'openai' ? userKey || config.openaiApiKey : userKey?.startsWith('sk-') ? userKey : config.openaiApiKey;
    if (key) {
      const answer = await callOpenAI(prompt, key);
      return { answer, providerUsed: 'openai' };
    }
  }

  return {
    answer: buildTemplateFallback(input),
    providerUsed: 'template',
  };
}
