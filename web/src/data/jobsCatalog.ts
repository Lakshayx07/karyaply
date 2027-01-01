import { extractSkills } from '../lib/atsMatcher';

export interface CatalogJob {
  id: string;
  company: string;
  role: string;
  location: string;
  isIndia: boolean;
  listingDate: number;
  listingDateLabel: 'Posted' | 'Updated';
  mode: 'Remote' | 'Hybrid' | 'On-site' | null;
  type: 'Internship' | 'Early Career';
  skills: string[];
  description: string;
  applyUrl: string;
  applyChannel: 'direct' | 'external';
}

export interface RankedJob extends CatalogJob {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

interface GreenhouseJob {
  id: number;
  title: string;
  location?: { name?: string };
  content?: string;
  absolute_url: string;
  updated_at?: string;
}

interface LeverJob {
  id: string;
  text: string;
  categories?: { location?: string; allLocations?: string[]; commitment?: string };
  descriptionPlain?: string;
  hostedUrl: string;
  createdAt?: number;
  workplaceType?: string;
}

interface Board {
  token: string;
  company: string;
  provider?: 'lever';
}

const BOARDS: Board[] = [
  { token: 'rubrik', company: 'Rubrik' },
  { token: 'enterpret', company: 'Enterpret' },
  { token: 'superapp', company: 'SuperApp' },
  { token: 'paytm', company: 'Paytm', provider: 'lever' },
  { token: 'Sprinto', company: 'Sprinto', provider: 'lever' },
  { token: 'weekdayworks', company: 'Weekday', provider: 'lever' },
  { token: 'Wayground', company: 'Wayground', provider: 'lever' },
  { token: 'fampay', company: 'FamPay', provider: 'lever' },
  { token: 'inmobi', company: 'InMobi' },
  { token: 'zscaler', company: 'Zscaler' },
  { token: 'okta', company: 'Okta' },
  { token: 'fivetran', company: 'Fivetran' },
  { token: 'stripe', company: 'Stripe' },
  { token: 'databricks', company: 'Databricks' },
  { token: 'cloudflare', company: 'Cloudflare' },
  { token: 'mongodb', company: 'MongoDB' },
  { token: 'coinbase', company: 'Coinbase' },
  { token: 'roku', company: 'Roku' },
  { token: 'scaleai', company: 'Scale AI' },
];

const INTERNSHIP = /\b(?:intern(?:ship)?s?|co[- ]op)\b/i;
const EARLY_CAREER = /\b(?:new grad(?:uate)?s?|university grad(?:uate)?s?|graduate (?:program(?:me)?|(?:engineer )?trainee|engineer)|early[- ]careers?|entry[- ]level|apprentice(?:ship)?s?|freshers?)\b/i;
const INDIA_CITY = /\b(?:bengaluru|bangalore|hyderabad|pune|chennai|gurugram|gurgaon|noida|delhi|mumbai|kolkata|ahmedabad|kochi|cochin|coimbatore|chandigarh|jaipur|indore|thiruvananthapuram|trivandrum|vadodara|bhubaneswar|visakhapatnam|mysuru|mysore|mangaluru|mangalore|nagpur|lucknow)\b/i;
export const LIVE_JOBS_REFRESH_MS = 5 * 60_000;

export interface LiveJobsResult {
  jobs: CatalogJob[];
  unavailableBoards: number;
  checkedAt: number;
}

let cached: { result: LiveJobsResult; expiresAt: number } | undefined;
let pending: Promise<LiveJobsResult> | undefined;

function postingText(content: string): string {
  // Greenhouse can return entity-encoded HTML. Parse it in an inert template.
  const template = document.createElement('template');
  template.innerHTML = content;
  if (!template.content.querySelector('*')) {
    template.innerHTML = template.content.textContent ?? '';
  }
  template.content.querySelectorAll('script, style, noscript').forEach((node) => node.remove());
  template.content.querySelectorAll('p, li, div, br, h1, h2, h3, h4').forEach((node) => node.append(' '));
  return (template.content.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function isIndiaLocation(location: string): boolean {
  return /\bindia\b/i.test(location) ||
    (!/\b(?:pakistan|united states|usa|canada)\b/i.test(location) && INDIA_CITY.test(location));
}

function workMode(location: string): CatalogJob['mode'] {
  if (/\bhybrid\b/i.test(location)) return 'Hybrid';
  if (/\bremote\b/i.test(location)) return 'Remote';
  if (/\bon[- ]?site\b/i.test(location)) return 'On-site';
  return null;
}

function postingUrl(value: string, id: string): URL | null {
  if (!id || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const hasPostingId = url.searchParams.get('gh_jid') === id ||
    url.pathname.split('/').some((segment) => segment === id || segment.endsWith(`.${id}`));
  return hasPostingId ? url : null;
}

function shortDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 260 ? `${clean.slice(0, 260).trimEnd()}…` : clean;
}

async function fetchPostings(endpoint: string): Promise<unknown> {
  const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`Job board returned ${response.status}`);
  return response.json();
}

async function fetchGreenhouseBoard(board: Board): Promise<CatalogJob[]> {
  const data = await fetchPostings(
    `https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs?content=true`,
  ) as { jobs: GreenhouseJob[] };
  if (!Array.isArray(data.jobs)) throw new Error('Invalid job board response');

  return data.jobs.flatMap((posting): CatalogJob[] => {
    const internship = INTERNSHIP.test(posting.title);
    if (!internship && !EARLY_CAREER.test(posting.title)) return [];

    const id = String(posting.id);
    // Require the employer's posting ID to keep generic careers pages out.
    const url = postingUrl(posting.absolute_url, id);
    if (!url) return [];

    const location = posting.location?.name?.trim() || 'See posting';
    const text = postingText(posting.content ?? '');
    return [{
      id: `greenhouse:${board.token}:${id}`,
      company: board.company,
      role: posting.title,
      location,
      isIndia: isIndiaLocation(location),
      listingDate: Date.parse(posting.updated_at ?? '') || 0,
      listingDateLabel: 'Updated',
      mode: workMode(location),
      type: internship ? 'Internship' : 'Early Career',
      skills: extractSkills(text),
      description: shortDescription(text),
      applyUrl: url.href,
      applyChannel: 'external',
    }];
  });
}

async function fetchLeverBoard(board: Board): Promise<CatalogJob[]> {
  const data = await fetchPostings(
    `https://api.lever.co/v0/postings/${board.token}?mode=json`,
  ) as LeverJob[];
  if (!Array.isArray(data)) throw new Error('Invalid job board response');

  return data.flatMap((posting): CatalogJob[] => {
    const internship = INTERNSHIP.test(posting.text) || INTERNSHIP.test(posting.categories?.commitment ?? '');
    if (!internship && !EARLY_CAREER.test(posting.text)) return [];

    const url = postingUrl(posting.hostedUrl, posting.id);
    if (!url) return [];

    const locations = new Set([
      posting.categories?.location?.trim(),
      ...(posting.categories?.allLocations ?? []).map((place) => place.trim()),
    ].filter((place): place is string => Boolean(place)));
    const location = [...locations].join(' · ') || 'See posting';
    const text = posting.descriptionPlain ?? '';
    return [{
      id: `lever:${board.token}:${posting.id}`,
      company: board.company,
      role: posting.text,
      location,
      isIndia: [...locations].some(isIndiaLocation),
      listingDate: typeof posting.createdAt === 'number' && Number.isFinite(posting.createdAt) ? posting.createdAt : 0,
      listingDateLabel: 'Posted',
      mode: workMode(posting.workplaceType ?? '') ?? workMode(location),
      type: internship ? 'Internship' : 'Early Career',
      skills: extractSkills(text),
      description: shortDescription(text),
      applyUrl: url.href,
      applyChannel: 'external',
    }];
  });
}

export function loadLiveJobs(force = false): Promise<LiveJobsResult> {
  if (pending) return pending;
  if (!force && cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.result);

  pending = Promise.allSettled(BOARDS.map((board) => board.provider === 'lever' ? fetchLeverBoard(board) : fetchGreenhouseBoard(board))).then((boards) => {
    const available = boards.flatMap((board) => board.status === 'fulfilled' ? [board.value] : []);
    if (available.length === 0) throw new Error('No job boards could be reached');

    const result = {
      jobs: available.flat(),
      unavailableBoards: BOARDS.length - available.length,
      checkedAt: Date.now(),
    };
    cached = { result, expiresAt: result.checkedAt + (result.unavailableBoards ? 20_000 : LIVE_JOBS_REFRESH_MS) };
    return result;
  }).finally(() => {
    pending = undefined;
  });

  return pending;
}

export function rankJobsForSkills(jobs: CatalogJob[], userSkills: string[]): RankedJob[] {
  const normalized = extractSkills(userSkills.join(', '));
  const userSet = new Set([...userSkills, ...normalized].map((skill) => skill.trim().toLowerCase()));

  return jobs.map((job) => {
    const matchedSkills = job.skills.filter((skill) => userSet.has(skill.toLowerCase()));
    const missingSkills = job.skills.filter((skill) => !userSet.has(skill.toLowerCase()));
    const matchScore = job.skills.length ? Math.round(100 * matchedSkills.length / job.skills.length) : 0;
    return { ...job, matchScore, matchedSkills, missingSkills };
  }).sort((a, b) =>
    Number(b.isIndia) - Number(a.isIndia) ||
    b.matchScore - a.matchScore ||
    b.matchedSkills.length - a.matchedSkills.length ||
    b.listingDate - a.listingDate,
  );
}
