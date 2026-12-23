import type { MatchResult } from '../types';

const SKILL_ALIASES: Record<string, string> = {
  javascript: 'JavaScript',
  js: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  python: 'Python',
  java: 'Java',
  'c++': 'C++',
  cpp: 'C++',
  golang: 'Go',
  rust: 'Rust',
  kotlin: 'Kotlin',
  swift: 'Swift',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  react: 'React',
  reactjs: 'React',
  nextjs: 'Next.js',
  'next.js': 'Next.js',
  vue: 'Vue.js',
  angular: 'Angular',
  redux: 'Redux',
  tailwind: 'Tailwind CSS',
  tailwindcss: 'Tailwind CSS',
  'tailwind css': 'Tailwind CSS',
  node: 'Node.js',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  express: 'Express.js',
  'express.js': 'Express.js',
  django: 'Django',
  flask: 'Flask',
  fastapi: 'FastAPI',
  'spring boot': 'Spring Boot',
  graphql: 'GraphQL',
  'rest api': 'REST APIs',
  'rest apis': 'REST APIs',
  microservices: 'Microservices',
  mongodb: 'MongoDB',
  postgresql: 'PostgreSQL',
  postgres: 'PostgreSQL',
  mysql: 'MySQL',
  sqlite: 'SQLite',
  redis: 'Redis',
  firebase: 'Firebase',
  supabase: 'Supabase',
  prisma: 'Prisma',
  aws: 'AWS',
  azure: 'Azure',
  gcp: 'GCP',
  docker: 'Docker',
  kubernetes: 'Kubernetes',
  k8s: 'Kubernetes',
  'ci/cd': 'CI/CD',
  'github actions': 'GitHub Actions',
  linux: 'Linux',
  git: 'Git',
  github: 'GitHub',
  jest: 'Jest',
  cypress: 'Cypress',
  playwright: 'Playwright',
  vite: 'Vite',
  'chrome extension': 'Chrome Extensions',
  'manifest v3': 'Chrome Extensions',
  'machine learning': 'Machine Learning',
  ml: 'Machine Learning',
  'deep learning': 'Deep Learning',
  nlp: 'NLP',
  llm: 'LLMs',
  llms: 'LLMs',
  rag: 'RAG',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  pandas: 'Pandas',
  numpy: 'NumPy',
  dsa: 'Data Structures & Algorithms',
  'data structures': 'Data Structures & Algorithms',
  algorithms: 'Data Structures & Algorithms',
  oop: 'OOP',
  dbms: 'DBMS',
  'operating systems': 'Operating Systems',
  'computer networks': 'Computer Networks',
  'system design': 'System Design',
  agile: 'Agile',
  figma: 'Figma',
  websockets: 'WebSockets',
  kafka: 'Kafka',
  jwt: 'OAuth / JWT',
  oauth: 'OAuth / JWT',
  'react native': 'React Native',
  flutter: 'Flutter',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'you', 'your', 'will', 'are', 'that', 'this', 'from',
  'have', 'has', 'our', 'not', 'but', 'all', 'can', 'who', 'was', 'were', 'been',
  'more', 'than', 'into', 'about', 'work', 'working', 'team', 'experience', 'role',
  'ability', 'strong', 'skills', 'skill', 'knowledge', 'using', 'build', 'building',
  'years', 'year', 'degree', 'bachelor', 'computer', 'science', 'engineering',
  'software', 'engineer', 'intern', 'internship', 'job', 'apply', 'required', 'plus',
]);

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^\w+#./\s-]/g, ' ');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkills(text: string): string[] {
  const normalized = ` ${normalizeText(text)} `;
  const found = new Set<string>();
  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(alias)}([^a-z0-9]|$)`, 'i');
    if (pattern.test(normalized)) {
      found.add(canonical);
    }
  }
  return Array.from(found).sort();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/\s+/)
    .map((t) => t.replace(/^[-./]+|[-./]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function cosineSimilarity(a: string, b: string): number {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (!tokensA.length || !tokensB.length) return 0;

  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) ?? 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) ?? 0) + 1);

  const vocab = new Set([...freqA.keys(), ...freqB.keys()]);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const term of vocab) {
    const va = freqA.get(term) ?? 0;
    const vb = freqB.get(term) ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  return normA === 0 || normB === 0 ? 0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function computeLocalAtsMatch(resumeText: string, jobDescription: string): MatchResult {
  const resumeSkills = new Set(extractSkills(resumeText));
  const jdSkills = extractSkills(jobDescription);
  const matchedSkills = jdSkills.filter((s) => resumeSkills.has(s));
  const missingSkills = jdSkills.filter((s) => !resumeSkills.has(s));
  const bonusSkills = Array.from(resumeSkills).filter((s) => !jdSkills.includes(s)).slice(0, 10);

  const coverage = jdSkills.length > 0 ? matchedSkills.length / jdSkills.length : 0.5;
  const cosine = cosineSimilarity(resumeText, jobDescription);
  const rawScore = jdSkills.length > 0
    ? coverage * 75 + Math.min(cosine * 1.4, 1) * 25
    : Math.min(cosine * 1.6, 1) * 100;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const suggestions: string[] = [];
  if (missingSkills.length > 0) {
    suggestions.push(`Add genuine project bullets featuring ${missingSkills.slice(0, 4).join(', ')} if you have used them.`);
  }
  if (score < 60 && jdSkills.length >= 4) {
    suggestions.push('Align your bullet terminology with the JD and quantify outcomes (latency, scale, users).');
  }
  if (suggestions.length === 0) {
    suggestions.push('Strong alignment. Double-check role-specific keywords and submit with confidence.');
  }

  return {
    score,
    matchedSkills,
    missingSkills,
    bonusSkills,
    keywordCoverage: Math.round(coverage * 100),
    cosineSimilarity: Math.round(cosine * 100),
    suggestions,
  };
}
