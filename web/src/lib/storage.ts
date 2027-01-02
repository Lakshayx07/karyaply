import {
  DEFAULT_SETTINGS,
  DEMO_PROFILE,
  EMPTY_PROFILE,
  type ApplicationRecord,
  type UserProfile,
  type WebSettings,
} from '../types/app';

const KEYS = {
  profile: 'karyaply_web_profile',
  applications: 'karyaply_web_applications',
  settings: 'karyaply_web_settings',
  onboarded: 'karyaply_onboarded',
  plan: 'karyaply_plan_tier',
} as const;

export type PlanTier = 'free' | 'pro_99' | 'pro_149';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadProfile(): UserProfile {
  const saved = read<Partial<UserProfile> | null>(KEYS.profile, null);
  // Never pre-populate fake/demo user details until the user actually uploads a resume
  if (!saved || (saved.resumeFileName === DEMO_PROFILE.resumeFileName && saved.resumeText === DEMO_PROFILE.resumeText)) {
    return { ...EMPTY_PROFILE, customAnswers: { ...EMPTY_PROFILE.customAnswers } };
  }
  return {
    ...EMPTY_PROFILE,
    ...saved,
    customAnswers: { ...EMPTY_PROFILE.customAnswers, ...(saved.customAnswers ?? {}) },
  };
}

export function persistProfile(profile: UserProfile): void {
  write(KEYS.profile, profile);
}

export function loadApplications(): ApplicationRecord[] {
  const saved = read<ApplicationRecord[] | null>(KEYS.applications, null);
  if (!saved) return [];
  // Drop legacy auto-seeded demo applications if present
  return saved.filter((a) => !a.id.startsWith('demo-'));
}

export function persistApplications(apps: ApplicationRecord[]): void {
  write(KEYS.applications, apps);
}

export function loadSettings(): WebSettings {
  const saved = read<Partial<WebSettings>>(KEYS.settings, {});
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // Never let a stale cached "http://localhost:4000" override the live production API URL
  const shouldUseEnvUrl =
    !isLocalHost &&
    Boolean(saved.apiBaseUrl) &&
    /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(saved.apiBaseUrl || '');

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    apiBaseUrl: shouldUseEnvUrl
      ? DEFAULT_SETTINGS.apiBaseUrl
      : saved.apiBaseUrl || DEFAULT_SETTINGS.apiBaseUrl,
  };
}

export function persistSettings(settings: WebSettings): void {
  write(KEYS.settings, settings);
}

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(KEYS.onboarded) === 'true';
  } catch {
    return false;
  }
}

export function setOnboarded(value: boolean): void {
  try {
    if (value) localStorage.setItem(KEYS.onboarded, 'true');
    else localStorage.removeItem(KEYS.onboarded);
  } catch {
    // ignore storage failures
  }
}

export function loadPlanTier(): PlanTier {
  try {
    const raw = localStorage.getItem(KEYS.plan);
    if (raw === 'pro_99' || raw === 'pro_149') return raw;
    if (raw === 'pro') return 'pro_99';
    return 'free';
  } catch {
    return 'free';
  }
}

export function persistPlanTier(tier: PlanTier): void {
  try {
    localStorage.setItem(KEYS.plan, tier);
  } catch {
    // ignore
  }
}

export function buildProfileSummary(profile: UserProfile): string {
  return [
    profile.fullName ? `Name: ${profile.fullName}` : '',
    `Education: ${[profile.degree, profile.branch, profile.college, profile.graduationYear ? `Class of ${profile.graduationYear}` : ''].filter(Boolean).join(', ')}${profile.cgpa ? ` (CGPA ${profile.cgpa})` : ''}`,
    profile.skills.length ? `Skills: ${profile.skills.join(', ')}` : '',
    profile.summary ? `Summary: ${profile.summary}` : '',
    profile.customAnswers.proudProject ? `Key Project: ${profile.customAnswers.proudProject}` : '',
    profile.resumeText ? `Resume Excerpt: ${profile.resumeText.slice(0, 1400)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
