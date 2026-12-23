import {
  DEFAULT_SETTINGS,
  EMPTY_PROFILE,
  type AppSettings,
  type ApplicationRecord,
  type UserProfile,
} from '../types';

const KEYS = {
  profile: 'karyaply_profile',
  applications: 'karyaply_applications',
  settings: 'karyaply_settings',
} as const;

const isChromeExtension = typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);

async function readKey<T>(key: string, fallback: T): Promise<T> {
  if (isChromeExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        if (result[key] === undefined) resolve(fallback);
        else resolve(result[key] as T);
      });
    });
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeKey<T>(key: string, value: T): Promise<void> {
  if (isChromeExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, () => resolve());
    });
  }
  localStorage.setItem(key, JSON.stringify(value));
}

export async function getProfile(): Promise<UserProfile> {
  const saved = await readKey<Partial<UserProfile>>(KEYS.profile, {});
  return {
    ...EMPTY_PROFILE,
    ...saved,
    customAnswers: {
      ...EMPTY_PROFILE.customAnswers,
      ...(saved.customAnswers ?? {}),
    },
  };
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await writeKey(KEYS.profile, profile);
}

export async function getApplications(): Promise<ApplicationRecord[]> {
  return readKey<ApplicationRecord[]>(KEYS.applications, []);
}

export async function saveApplications(apps: ApplicationRecord[]): Promise<void> {
  await writeKey(KEYS.applications, apps);
}

export async function getSettings(): Promise<AppSettings> {
  const saved = await readKey<Partial<AppSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await writeKey(KEYS.settings, settings);
}

export function buildProfileSummary(profile: UserProfile): string {
  const lines = [
    profile.fullName ? `Name: ${profile.fullName}` : '',
    profile.degree || profile.branch || profile.college
      ? `Education: ${[profile.degree, profile.branch, profile.college, profile.graduationYear ? `Class of ${profile.graduationYear}` : ''].filter(Boolean).join(', ')}${profile.cgpa ? ` (CGPA: ${profile.cgpa})` : ''}`
      : '',
    profile.skills.length ? `Skills: ${profile.skills.join(', ')}` : '',
    profile.summary ? `Summary: ${profile.summary}` : '',
    profile.customAnswers.proudProject ? `Highlighted Project: ${profile.customAnswers.proudProject}` : '',
    profile.resumeText ? `Resume Excerpt: ${profile.resumeText.slice(0, 1400)}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}
