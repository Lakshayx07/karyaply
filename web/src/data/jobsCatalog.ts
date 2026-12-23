export interface CatalogJob {
  id: string;
  company: string;
  role: string;
  location: string;
  mode: 'Remote' | 'Hybrid' | 'On-site';
  stipend: string;
  type: 'Internship' | 'Full-Time (Fresher)';
  posted: string;
  skills: string[];
  description: string;
  applyUrl: string;
  applyChannel: 'direct' | 'external';
}

// Tech stacks reflect publicly reported engineering stacks for each company in India.
// Stipend figures are indicative estimates; always verify live compensation on the official portal.
export const JOBS_CATALOG: CatalogJob[] = [
  {
    id: 'job-campus-novastack',
    company: 'NovaStack Labs (Partner)',
    role: 'Full-Stack Engineering Intern',
    location: 'Bengaluru / Remote',
    mode: 'Remote',
    stipend: '₹35,000 / mo',
    type: 'Internship',
    posted: 'Today',
    skills: ['React', 'TypeScript', 'Node.js', 'Express.js', 'SQL', 'REST APIs', 'Git'],
    description: 'Karyaply Direct Partner — your resume and profile are submitted directly to the NovaStack hiring inbox.',
    applyUrl: '',
    applyChannel: 'direct',
  },
  {
    id: 'job-campus-bytecraft',
    company: 'ByteCraft Studios (Partner)',
    role: 'Frontend React Intern',
    location: 'Gurugram / Remote',
    mode: 'Hybrid',
    stipend: '₹30,000 / mo',
    type: 'Internship',
    posted: 'Today',
    skills: ['React', 'JavaScript', 'TypeScript', 'Tailwind CSS', 'HTML', 'CSS', 'Git'],
    description: 'Karyaply Direct Partner — instant submission stored in our recruiter portal with ATS match score attached.',
    applyUrl: '',
    applyChannel: 'direct',
  },
  {
    id: 'job-atlassian-swe',
    company: 'Atlassian',
    role: 'Software Engineering Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹1,30,000 / mo (Est.)',
    type: 'Internship',
    posted: '2 days ago',
    skills: ['Java', 'Spring Boot', 'React', 'TypeScript', 'PostgreSQL', 'REST APIs', 'Git', 'Data Structures & Algorithms'],
    description: 'Core collaboration products (Jira, Confluence, Trello) built on Java/Spring Boot backends and React/TypeScript UIs.',
    applyUrl: 'https://www.atlassian.com/company/careers',
    applyChannel: 'external',
  },
  {
    id: 'job-postman-pe',
    company: 'Postman',
    role: 'Software Engineering Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹60,000 / mo (Est.)',
    type: 'Internship',
    posted: '3 days ago',
    skills: ['Node.js', 'JavaScript', 'TypeScript', 'React', 'PostgreSQL', 'Redis', 'REST APIs', 'OAuth / JWT', 'DBMS'],
    description: 'API-first platform engineering focusing on Node.js, HTTP/REST protocols, authentication flows, and React/TypeScript.',
    applyUrl: 'https://www.postman.com/company/careers/',
    applyChannel: 'external',
  },
  {
    id: 'job-razorpay-fe',
    company: 'Razorpay',
    role: 'Software Engineering Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹50,000 / mo (Est.)',
    type: 'Internship',
    posted: '1 day ago',
    skills: ['Node.js', 'Go', 'React', 'TypeScript', 'MySQL', 'PostgreSQL', 'Redis', 'Docker', 'Data Structures & Algorithms'],
    description: 'High-scale payments and fintech systems requiring strong DSA, concurrency awareness, and clean API/UI skills.',
    applyUrl: 'https://razorpay.com/jobs/',
    applyChannel: 'external',
  },
  {
    id: 'job-stripe-swe',
    company: 'Stripe',
    role: 'Software Engineer Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹1,20,000 / mo (Est.)',
    type: 'Internship',
    posted: '4 days ago',
    skills: ['Ruby', 'Java', 'Go', 'Python', 'TypeScript', 'React', 'SQL', 'System Design', 'Data Structures & Algorithms'],
    description: 'Global financial infrastructure focusing on pragmatic coding, API reliability, maintainability, and distributed SQL.',
    applyUrl: 'https://stripe.com/jobs',
    applyChannel: 'external',
  },
  {
    id: 'job-swiggy-be',
    company: 'Swiggy',
    role: 'Software Development Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹45,000 / mo (Est.)',
    type: 'Internship',
    posted: 'Today',
    skills: ['Java', 'Spring Boot', 'Go', 'React', 'MySQL', 'MongoDB', 'Redis', 'OOP', 'Data Structures & Algorithms'],
    description: 'Hyperlocal delivery systems evaluated through DSA, LLD/machine coding, and relational/NoSQL fundamentals.',
    applyUrl: 'https://careers.swiggy.com/',
    applyChannel: 'external',
  },
  {
    id: 'job-zomato-fs',
    company: 'Zomato (Eternal)',
    role: 'Software Engineering Intern',
    location: 'Gurugram',
    mode: 'On-site',
    stipend: '₹40,000 / mo (Est.)',
    type: 'Internship',
    posted: '2 days ago',
    skills: ['Go', 'Python', 'React', 'Next.js', 'PostgreSQL', 'Redis', 'Kafka', 'SQL', 'Data Structures & Algorithms'],
    description: 'Real-time ordering and routing platforms emphasizing graph algorithms, SQL optimization, and concurrency.',
    applyUrl: 'https://www.zomato.com/careers',
    applyChannel: 'external',
  },
  {
    id: 'job-meesho-sde',
    company: 'Meesho',
    role: 'SDE Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹55,000 / mo (Est.)',
    type: 'Internship',
    posted: '1 day ago',
    skills: ['Java', 'Python', 'Node.js', 'React', 'MySQL', 'Redis', 'OOP', 'Data Structures & Algorithms'],
    description: 'Value e-commerce engineering with strong focus on DSA, OOP, machine coding, and resilient backend design.',
    applyUrl: 'https://www.meesho.io/jobs',
    applyChannel: 'external',
  },
  {
    id: 'job-cred-be',
    company: 'CRED',
    role: 'Backend / Full-Stack Intern',
    location: 'Bengaluru',
    mode: 'On-site',
    stipend: '₹60,000 / mo (Est.)',
    type: 'Internship',
    posted: '3 days ago',
    skills: ['Java', 'Go', 'Python', 'React', 'PostgreSQL', 'Redis', 'System Design', 'Data Structures & Algorithms'],
    description: 'Design-centric fintech services emphasizing clean API contracts, edge-case rigor, and scalable system basics.',
    applyUrl: 'https://careers.cred.club/',
    applyChannel: 'external',
  },
  {
    id: 'job-zerodha-sys',
    company: 'Zerodha',
    role: 'Software Engineering Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹50,000 / mo (Est.)',
    type: 'Internship',
    posted: '4 days ago',
    skills: ['Go', 'Python', 'JavaScript', 'React', 'Vue.js', 'PostgreSQL', 'Redis', 'Kafka', 'REST APIs'],
    description: 'FOSS-driven low-latency trading infrastructure favoring practical end-to-end shipping over pure puzzle rounds.',
    applyUrl: 'https://zerodha.com/careers/',
    applyChannel: 'external',
  },
  {
    id: 'job-microsoft-ai',
    company: 'Microsoft',
    role: 'Applied ML / Software Intern',
    location: 'Hyderabad',
    mode: 'Hybrid',
    stipend: '₹1,25,000 / mo (Est.)',
    type: 'Internship',
    posted: '5 days ago',
    skills: ['Python', 'C++', 'Java', 'Machine Learning', 'PyTorch', 'NLP', 'SQL', 'Data Structures & Algorithms'],
    description: 'Cloud, AI, and productivity engineering built on strong CS fundamentals and applied machine learning.',
    applyUrl: 'https://careers.microsoft.com/',
    applyChannel: 'external',
  },
  {
    id: 'job-vercel-dx',
    company: 'Vercel',
    role: 'Developer Experience Intern',
    location: 'Remote',
    mode: 'Remote',
    stipend: '₹95,000 / mo (Est.)',
    type: 'Internship',
    posted: 'Today',
    skills: ['Next.js', 'React', 'TypeScript', 'Node.js', 'Tailwind CSS', 'Vite', 'Git'],
    description: 'Frontend cloud tooling, Next.js developer workflows, starter kits, and edge-ready web experiences.',
    applyUrl: 'https://vercel.com/careers',
    applyChannel: 'external',
  },
  {
    id: 'job-flipkart-da',
    company: 'Flipkart',
    role: 'Data Science / SDE Intern',
    location: 'Bengaluru',
    mode: 'Hybrid',
    stipend: '₹80,000 / mo (Est.)',
    type: 'Internship',
    posted: '6 days ago',
    skills: ['Python', 'SQL', 'Pandas', 'NumPy', 'Machine Learning', 'Java', 'Data Structures & Algorithms'],
    description: 'Ranking, forecasting, and large-scale e-commerce datasets using Python analytics and strong algorithmic thinking.',
    applyUrl: 'https://www.flipkartcareers.com/',
    applyChannel: 'external',
  },
];

export interface RankedJob extends CatalogJob {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export function rankJobsForSkills(userSkills: string[]): RankedJob[] {
  const userSet = new Set(userSkills.map((s) => s.toLowerCase()));

  return JOBS_CATALOG.map((job) => {
    const matchedSkills = job.skills.filter((s) => userSet.has(s.toLowerCase()));
    const missingSkills = job.skills.filter((s) => !userSet.has(s.toLowerCase()));
    const raw = job.skills.length > 0 ? Math.round((matchedSkills.length / job.skills.length) * 100) : 50;
    const matchScore = userSkills.length > 0 ? Math.min(98, Math.max(12, raw)) : 40;
    return { ...job, matchScore, matchedSkills, missingSkills };
  }).sort((a, b) => b.matchScore - a.matchScore);
}
