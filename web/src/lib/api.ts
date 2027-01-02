import type { ApplicationRecord, AuthUser, MatchResult, UserProfile, WebSettings } from '../types/app';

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
    const failure = new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    throw Object.assign(failure, { status: res.status });
  }
  return data as T;
}

export async function checkApiHealth(baseUrl: string): Promise<boolean> {
  try {
    await request(baseUrl, '/api/health');
    return true;
  } catch {
    return false;
  }
}

export async function apiRegister(baseUrl: string, name: string, email: string, password: string) {
  return request<{ token: string; user: AuthUser }>(
    baseUrl,
    '/api/auth/register',
    { method: 'POST', body: JSON.stringify({ name, email, password }) }
  );
}

export async function apiLogin(baseUrl: string, email: string, password: string) {
  return request<{ token: string; user: AuthUser }>(
    baseUrl,
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) }
  );
}

export async function apiGoogleLogin(baseUrl: string, credential: string) {
  return request<{ token: string; user: AuthUser }>(
    baseUrl,
    '/api/auth/google',
    { method: 'POST', body: JSON.stringify({ credential }) }
  );
}

export async function apiGoogleDemoLogin(baseUrl: string, name?: string, email?: string) {
  return request<{ token: string; user: AuthUser }>(
    baseUrl,
    '/api/auth/google-demo',
    { method: 'POST', body: JSON.stringify({ name, email }) }
  );
}

export async function apiPushProfile(settings: WebSettings, profile: UserProfile): Promise<void> {
  await request(
    settings.apiBaseUrl,
    '/api/profile',
    { method: 'PUT', body: JSON.stringify({ profile, resumeText: profile.resumeText }) },
    settings.authToken
  );
}

export async function apiPullProfile(settings: WebSettings) {
  return request<{ profile: Partial<UserProfile> | null; resumeText: string }>(
    settings.apiBaseUrl,
    '/api/profile',
    { method: 'GET' },
    settings.authToken
  );
}

export async function apiSyncApplications(
  settings: WebSettings,
  applications: ApplicationRecord[]
): Promise<ApplicationRecord[]> {
  const res = await request<{ applications: ApplicationRecord[] }>(
    settings.apiBaseUrl,
    '/api/applications/bulk-sync',
    { method: 'POST', body: JSON.stringify({ applications }) },
    settings.authToken
  );
  return res.applications;
}

export async function apiDeleteApplication(settings: WebSettings, id: string): Promise<void> {
  try {
    await request(settings.apiBaseUrl, `/api/applications/${encodeURIComponent(id)}`, { method: 'DELETE' }, settings.authToken);
  } catch (error) {
    if (!(error instanceof Error) || !('status' in error) || error.status !== 404) throw error;
  }
}

export async function apiMatch(
  baseUrl: string,
  resumeText: string,
  jobDescription: string
): Promise<MatchResult> {
  return request<MatchResult>(baseUrl, '/api/match', {
    method: 'POST',
    body: JSON.stringify({ resumeText, jobDescription }),
  });
}

export async function apiDirectApply(
  baseUrl: string,
  payload: {
    jobId: string;
    company: string;
    role: string;
    candidateName: string;
    candidateEmail: string;
    candidatePhone?: string;
    resumeFileName?: string;
    profile: UserProfile;
    coverNote?: string;
    matchScore?: number | null;
  }
): Promise<{ ok: boolean; confirmationId: string; submittedAt: string; message: string }> {
  return request(baseUrl, '/api/applications/direct-apply', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSubmitFeedback(
  baseUrl: string,
  token: string,
  payload: { rating: number; comment?: string; userName?: string; userEmail?: string }
): Promise<{
  ok: boolean;
  id: string;
  createdAt: string;
  emailSent: boolean;
  emailStatus: 'sent' | 'not_configured' | 'failed';
  recipient: string;
  formattedMessage: string;
}> {
  return request(
    baseUrl,
    '/api/feedback',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function apiAiAnswer(
  settings: WebSettings,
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
