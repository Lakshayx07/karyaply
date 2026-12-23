export interface MatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  bonusSkills: string[];
  keywordCoverage: number;
  cosineSimilarity: number;
  suggestions: string[];
}

const SKILL_ALIASES: Record<string, string> = {
  javascript: 'JavaScript', js: 'JavaScript', es6: 'JavaScript',
  typescript: 'TypeScript', ts: 'TypeScript',
  python: 'Python', java: 'Java', 'c++': 'C++', cpp: 'C++',
  golang: 'Go', rust: 'Rust', kotlin: 'Kotlin', swift: 'Swift', php: 'PHP', ruby: 'Ruby',
  sql: 'SQL', html: 'HTML', html5: 'HTML', css: 'CSS', css3: 'CSS',
  react: 'React', reactjs: 'React', 'react.js': 'React',
  nextjs: 'Next.js', 'next.js': 'Next.js',
  vue: 'Vue.js', vuejs: 'Vue.js', 'vue.js': 'Vue.js',
  angular: 'Angular', redux: 'Redux',
  tailwind: 'Tailwind CSS', tailwindcss: 'Tailwind CSS', 'tailwind css': 'Tailwind CSS',
  bootstrap: 'Bootstrap',
  node: 'Node.js', nodejs: 'Node.js', 'node.js': 'Node.js',
  express: 'Express.js', expressjs: 'Express.js', 'express.js': 'Express.js',
  nestjs: 'NestJS', django: 'Django', flask: 'Flask', fastapi: 'FastAPI',
  'spring boot': 'Spring Boot', springboot: 'Spring Boot',
  graphql: 'GraphQL', 'rest api': 'REST APIs', 'rest apis': 'REST APIs', restful: 'REST APIs',
  microservices: 'Microservices',
  mongodb: 'MongoDB', mongo: 'MongoDB',
  postgresql: 'PostgreSQL', postgres: 'PostgreSQL',
  mysql: 'MySQL', sqlite: 'SQLite', redis: 'Redis',
  firebase: 'Firebase', supabase: 'Supabase', prisma: 'Prisma',
  aws: 'AWS', azure: 'Azure', gcp: 'GCP', 'google cloud': 'GCP',
  docker: 'Docker', kubernetes: 'Kubernetes', k8s: 'Kubernetes',
  terraform: 'Terraform', jenkins: 'Jenkins',
  'ci/cd': 'CI/CD', cicd: 'CI/CD', 'github actions': 'GitHub Actions',
  linux: 'Linux', nginx: 'Nginx', git: 'Git', github: 'GitHub', gitlab: 'GitLab',
  jest: 'Jest', cypress: 'Cypress', playwright: 'Playwright', pytest: 'Pytest', junit: 'JUnit',
  'unit testing': 'Unit Testing', webpack: 'Webpack', vite: 'Vite',
  'chrome extension': 'Chrome Extensions', 'manifest v3': 'Chrome Extensions',
  'machine learning': 'Machine Learning', ml: 'Machine Learning',
  'deep learning': 'Deep Learning', nlp: 'NLP', llm: 'LLMs', llms: 'LLMs', rag: 'RAG',
  langchain: 'LangChain', pytorch: 'PyTorch', tensorflow: 'TensorFlow',
  'scikit-learn': 'scikit-learn', pandas: 'Pandas', numpy: 'NumPy', opencv: 'OpenCV',
  tableau: 'Tableau', 'power bi': 'Power BI',
  dsa: 'Data Structures & Algorithms', 'data structures': 'Data Structures & Algorithms',
  algorithms: 'Data Structures & Algorithms',
  oop: 'OOP', dbms: 'DBMS', 'operating systems': 'Operating Systems',
  'computer networks': 'Computer Networks', 'system design': 'System Design',
  agile: 'Agile', scrum: 'Scrum', jira: 'Jira', figma: 'Figma',
  websockets: 'WebSockets', websocket: 'WebSockets', kafka: 'Kafka', rabbitmq: 'RabbitMQ',
  oauth: 'OAuth / JWT', jwt: 'OAuth / JWT',
  'react native': 'React Native', flutter: 'Flutter', android: 'Android', ios: 'iOS',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'you', 'your', 'will', 'are', 'that', 'this', 'from',
  'have', 'has', 'our', 'not', 'but', 'all', 'can', 'who', 'was', 'were', 'been',
  'more', 'than', 'into', 'about', 'work', 'working', 'team', 'experience', 'role',
  'ability', 'strong', 'skills', 'skill', 'knowledge', 'using', 'build', 'building',
  'years', 'year', 'degree', 'bachelor', 'computer', 'science', 'engineering',
  'including', 'such', 'across', 'other', 'good', 'great', 'high', 'new', 'help',
  'develop', 'development', 'software', 'engineer', 'intern', 'internship', 'job',
  'apply', 'preferred', 'required', 'plus', 'bonus', 'responsibilities', 'qualifications',
]);

// Prevent "node.js" / "next.js" / "express.js" from falsely triggering standalone "js"
const COMPOUND_JS_RE = /\b(node|next|express|vue|react|nuxt|nest|three|chart|d3)\.js\b/gi;

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^\w+#./\s-]/g, ' ');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkills(text: string): string[] {
  const normalized = ` ${normalizeText(text)} `;
  const withoutCompoundJs = normalized.replace(COMPOUND_JS_RE, ' $1js_framework ');
  const found = new Set<string>();

  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    const haystack = alias === 'js' ? withoutCompoundJs : normalized;
    const boundary =
      alias === 'js'
        ? `(?:^|[^a-z0-9_.])js(?:[^a-z0-9_]|$)`
        : `(?:^|[^a-z0-9])${escapeRegex(alias)}(?:[^a-z0-9]|$)`;
    if (new RegExp(boundary, 'i').test(haystack)) {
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

function computeCosineSimilarity(a: string, b: string): number {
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
    const df = (freqA.has(term) ? 1 : 0) + (freqB.has(term) ? 1 : 0);
    const idf = df === 2 ? 1.25 : 0.85;
    const va = (freqA.get(term) ?? 0) * idf;
    const vb = (freqB.get(term) ?? 0) * idf;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function computeAtsMatch(resumeText: string, jobDescription: string): MatchResult {
  const resumeSkills = new Set(extractSkills(resumeText));
  const jdSkills = extractSkills(jobDescription);

  const matchedSkills = jdSkills.filter((skill) => resumeSkills.has(skill));
  const missingSkills = jdSkills.filter((skill) => !resumeSkills.has(skill));
  const bonusSkills = Array.from(resumeSkills).filter((skill) => !jdSkills.includes(skill)).slice(0, 12);

  // Jobscan-calibrated 5-factor formula:
  // 55% Hard-skill match + 20% Lexical similarity + 10% Structure + 10% Impact/metrics + 5% Length
  const keywordCoverage = jdSkills.length > 0 ? matchedSkills.length / jdSkills.length : 0.45;
  const cosineSimilarity = computeCosineSimilarity(resumeText, jobDescription);

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(resumeText);
  const hasPhone = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/.test(resumeText);
  const hasHeadings = /\b(education|experience|projects|skills)\b/i.test(resumeText);
  const structurePts = (hasEmail ? 3.5 : 0) + (hasPhone ? 3 : 0) + (hasHeadings ? 3.5 : 0);

  const metricMatches =
    resumeText.match(/\b\d+(?:\.\d+)?(?:\s*%|\+|x\b|k\b|m\b|ms\b| users| students| downloads| requests)/gi) ?? [];
  const impactPts = Math.min(10, metricMatches.length * 2.5);

  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  const lengthPts = wordCount >= 220 && wordCount <= 750 ? 5 : wordCount >= 100 ? 3 : 1;

  const rawScore =
    keywordCoverage * 55 + Math.min(cosineSimilarity * 1.45, 1) * 20 + structurePts + impactPts + lengthPts;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const suggestions: string[] = [];
  if (missingSkills.length > 0) {
    suggestions.push(
      `Add missing JD keywords (${missingSkills.slice(0, 4).join(', ')}) naturally in your Skills or Projects if you have real experience with them.`
    );
  }
  if (metricMatches.length < 2) {
    suggestions.push(
      'Quantify 2–3 bullet points with measurable numbers (e.g., "cut latency by 35%", "used by 300+ students").'
    );
  }
  if (wordCount < 220) {
    suggestions.push(
      `Resume text is brief (${wordCount} words). Ideal ATS-friendly student resumes range from 300–600 words.`
    );
  }
  if (suggestions.length === 0) {
    suggestions.push(
      'Strong keyword alignment! Double-check exact job title phrasing and clean single-column formatting before applying.'
    );
  }

  return {
    score,
    matchedSkills,
    missingSkills,
    bonusSkills,
    keywordCoverage: Math.round(keywordCoverage * 100),
    cosineSimilarity: Math.round(cosineSimilarity * 100),
    suggestions,
  };
}
