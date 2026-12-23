import type { AppSettings, ApplicationRecord, MatchResult, UserProfile } from '../types';

async function request<T>(
  baseUrl: string,
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const cleanBase = baseUrl.replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function checkHealth(baseUrl: string): Promise<boolean> {
  try {
    await request(baseUrl, '/api/health');
    return true;
  } catch {
    return false;
  }
}

export async function registerUser(
  baseUrl: string,
  name: string,
  email: string,
  password: string
): Promise<{ token: string; user: { id: string; name: string; email: string } }> {
  return request(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function loginUser(
  baseUrl: string,
  email: string,
  password: string
): Promise<{ token: string; user: { id: string; name: string; email: string } }> {
  return request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function pushProfile(settings: AppSettings, profile: UserProfile): Promise<void> {
  await request(
    settings.apiBaseUrl,
    '/api/profile',
    {
      method: 'PUT',
      body: JSON.stringify({ profile, resumeText: profile.resumeText }),
    },
    settings.authToken
  );
}

export async function pullProfile(
  settings: AppSettings
): Promise<{ profile: Partial<UserProfile> | null; resumeText: string }> {
  return request(settings.apiBaseUrl, '/api/profile', { method: 'GET' }, settings.authToken);
}

export async function syncApplications(
  settings: AppSettings,
  applications: ApplicationRecord[]
): Promise<ApplicationRecord[]> {
  const res = await request<{ applications: ApplicationRecord[] }>(
    settings.apiBaseUrl,
    '/api/applications/bulk-sync',
    {
      method: 'POST',
      body: JSON.stringify({ applications }),
    },
    settings.authToken
  );
  return res.applications;
}

export async function fetchServerMatch(
  baseUrl: string,
  resumeText: string,
  jobDescription: string
): Promise<MatchResult> {
  return request<MatchResult>(baseUrl, '/api/match', {
    method: 'POST',
    body: JSON.stringify({ resumeText, jobDescription }),
  });
}

export async function fetchServerAiAnswer(
  settings: AppSettings,
  payload: {
    question: string;
    company?: string;
    role?: string;
    jobDescription?: string;
    profileSummary: string;
  }
): Promise<{ answer: string; providerUsed: string }> {
  return request(settings.apiBaseUrl, '/api/ai/answer', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      provider: settings.aiProvider,
      apiKey: settings.aiApiKey || undefined,
    }),
  });
}
