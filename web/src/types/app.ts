export type ApplicationStatus = 'saved' | 'applied' | 'oa' | 'interview' | 'offer' | 'rejected';

export interface UserProfile {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  linkedin: string;
  github: string;
  portfolio: string;
  college: string;
  degree: string;
  branch: string;
  graduationYear: string;
  cgpa: string;
  currentCompany: string;
  currentRole: string;
  yearsOfExperience: string;
  skills: string[];
  summary: string;
  workAuthorization: string;
  needsSponsorship: string;
  willingToRelocate: string;
  noticePeriod: string;
  expectedCtc: string;
  resumeFileName: string;
  resumeText: string;
  customAnswers: {
    whyCompany: string;
    proudProject: string;
  };
}

export interface ApplicationRecord {
  id: string;
  company: string;
  role: string;
  url: string;
  location: string;
  status: ApplicationStatus;
  matchScore: number | null;
  notes: string;
  appliedAt: string;
  updatedAt: string;
}

export type ApplicationDraft = Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>;

export interface MatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  bonusSkills: string[];
  keywordCoverage: number;
  cosineSimilarity: number;
  suggestions: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
  provider?: 'google' | 'google-demo' | 'email';
}

export interface WebSettings {
  apiBaseUrl: string;
  aiProvider: 'auto' | 'gemini' | 'openai';
  aiApiKey: string;
  authToken: string;
  authUser: AuthUser | null;
  lastSyncedAt: string | null;
}

export const DEFAULT_SETTINGS: WebSettings = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:4000',
  aiProvider: 'auto',
  aiApiKey: '',
  authToken: '',
  authUser: null,
  lastSyncedAt: null,
};

export const EMPTY_PROFILE: UserProfile = {
  firstName: '',
  lastName: '',
  fullName: '',
  email: '',
  phone: '',
  location: '',
  city: '',
  state: '',
  country: '',
  postalCode: '',
  linkedin: '',
  github: '',
  portfolio: '',
  college: '',
  degree: '',
  branch: '',
  graduationYear: '',
  cgpa: '',
  currentCompany: '',
  currentRole: '',
  yearsOfExperience: '',
  skills: [],
  summary: '',
  workAuthorization: '',
  needsSponsorship: '',
  willingToRelocate: '',
  noticePeriod: '',
  expectedCtc: '',
  resumeFileName: '',
  resumeText: '',
  customAnswers: {
    whyCompany: '',
    proudProject: '',
  },
};

export const DEMO_PROFILE: UserProfile = {
  firstName: 'Aarav',
  lastName: 'Sharma',
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@university.edu',
  phone: '+91 98765 43210',
  location: 'Bengaluru, India',
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  postalCode: '560001',
  linkedin: 'https://linkedin.com/in/aaravsharma',
  github: 'https://github.com/aaravsharma',
  portfolio: 'https://aaravsharma.dev',
  college: 'Rishihood University',
  degree: 'B.Tech',
  branch: 'Computer Science & Engineering',
  graduationYear: '2027',
  cgpa: '8.82',
  currentCompany: '',
  currentRole: '3rd Year B.Tech Student',
  yearsOfExperience: '0',
  skills: ['TypeScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'SQL', 'Git', 'REST APIs', 'Tailwind CSS', 'Data Structures & Algorithms'],
  summary: '3rd-year B.Tech CSE student passionate about building fast, reliable full-stack products and developer tools. Strong foundation in DSA, REST APIs, and modern React/TypeScript.',
  workAuthorization: 'Yes',
  needsSponsorship: 'No',
  willingToRelocate: 'Yes',
  noticePeriod: 'Immediate',
  expectedCtc: '₹40,000 / month',
  resumeFileName: 'sample-resume.txt',
  resumeText:
    'Aarav Sharma | B.Tech Computer Science (2027) | CGPA: 8.82 | Skills: TypeScript, React, Node.js, Express.js, PostgreSQL, SQL, Git, REST APIs, Tailwind CSS, Data Structures & Algorithms, OOP, DBMS. Built Karyaply, a full-stack Chrome Extension and Express/SQLite web platform for smart job autofill and ATS matching.',
  customAnswers: {
    whyCompany: 'I want to contribute to scalable production engineering systems while learning from experienced mentors.',
    proudProject: 'Built Karyaply — a hybrid Web App + Manifest V3 Chrome Extension with client-side PDF parsing, TF-IDF ATS scoring, and JWT-synced SQLite backend.',
  },
};

export const DEMO_APPLICATIONS: ApplicationRecord[] = [
  {
    id: 'demo-1',
    company: 'Atlassian',
    role: 'Software Engineering Intern',
    url: 'https://www.atlassian.com/company/careers',
    location: 'Bengaluru',
    status: 'interview',
    matchScore: 86,
    notes: 'Round 1 DSA + React design scheduled for Friday.',
    appliedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 'demo-2',
    company: 'Razorpay',
    role: 'Frontend Intern (React/TS)',
    url: 'https://razorpay.com/jobs/',
    location: 'Bengaluru',
    status: 'oa',
    matchScore: 91,
    notes: 'Online assessment link received — deadline Sunday.',
    appliedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-3',
    company: 'Postman',
    role: 'Product Engineering Intern',
    url: 'https://www.postman.com/company/careers/',
    location: 'Remote / Bengaluru',
    status: 'applied',
    matchScore: 82,
    notes: 'Autofilled via Karyaply Chrome extension.',
    appliedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-4',
    company: 'Stripe',
    role: 'Software Engineer Intern',
    url: 'https://stripe.com/jobs',
    location: 'Bengaluru',
    status: 'saved',
    matchScore: 74,
    notes: 'Add Docker & distributed systems project bullets before applying.',
    appliedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

export const STATUS_META: Record<ApplicationStatus, { label: string; badge: string; dot: string }> = {
  saved: { label: 'Saved', badge: 'bg-zinc-100 text-zinc-700', dot: 'bg-zinc-400' },
  applied: { label: 'Applied', badge: 'bg-blue-50 text-[#0071e3]', dot: 'bg-[#0071e3]' },
  oa: { label: 'OA', badge: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  interview: { label: 'Interview', badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  offer: { label: 'Offer', badge: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  rejected: { label: 'Rejected', badge: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
};

export const STATUS_ORDER: ApplicationStatus[] = ['saved', 'applied', 'oa', 'interview', 'offer', 'rejected'];
