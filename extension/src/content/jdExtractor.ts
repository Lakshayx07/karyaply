import type { PageContext } from '../types';

function pickText(selectors: string[]): string {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    const txt = el?.textContent?.replace(/\s+/g, ' ').trim();
    if (txt) return txt;
  }
  return '';
}

function guessCompanyFromHost(): string {
  const host = window.location.hostname.replace(/^www\./, '');
  const parts = host.split('.');
  if (parts.length >= 2) {
    const knownAts = ['greenhouse', 'lever', 'myworkdayjobs', 'ashbyhq', 'workday', 'smartrecruiters'];
    const sub = parts[0];
    if (knownAts.some((k) => host.includes(k)) && sub && !['boards', 'jobs', 'careers'].includes(sub)) {
      return sub.charAt(0).toUpperCase() + sub.slice(1);
    }
    if (sub && sub !== 'jobs' && sub !== 'careers') {
      return sub.charAt(0).toUpperCase() + sub.slice(1);
    }
  }
  return '';
}

export function extractPageContext(): PageContext {
  const title = document.title || '';

  const role =
    pickText([
      'h1[class*="job"]',
      'h1[class*="title"]',
      '[data-automation-id="jobPostingHeader"]',
      '.posting-headline h2',
      '.app-title',
      'h1',
    ]) || title.split(/[-|–]/)[0]?.trim() || 'Software Role';

  const company =
    pickText([
      '.company-name',
      '[data-testid="company-name"]',
      '[class*="companyName"]',
      '[class*="employer"]',
      '.topcard__org-name-link',
    ]) ||
    document.querySelector<HTMLMetaElement>('meta[property="og:site_name"]')?.content?.trim() ||
    guessCompanyFromHost() ||
    'Company';

  const location =
    pickText([
      '.location',
      '[data-automation-id="locations"]',
      '.posting-categories .location',
      '[class*="job-location"]',
      '[class*="workplace"]',
    ]) || '';

  const descEl =
    document.querySelector(
      '#content, .job-description, [data-automation-id="jobPostingDescription"], .posting-page, main, article'
    ) || document.body;

  const description = (descEl?.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 6000);

  return {
    title,
    company: company.slice(0, 80),
    role: role.slice(0, 120),
    location: location.slice(0, 80),
    url: window.location.href,
    description,
  };
}
