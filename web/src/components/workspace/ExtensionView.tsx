import { useState } from 'react';
import { Cloud, Download, Laptop, Loader2, LogOut, Monitor, Puzzle, RefreshCw, ShieldCheck, Terminal } from 'lucide-react';
import { apiLogin, apiPullProfile, apiPushProfile, apiRegister, apiSyncApplications, checkApiHealth } from '../../lib/api';
import { PLATFORM_OPTIONS, type PlatformOption } from '../../lib/platform';
import type { ApplicationRecord, UserProfile, WebSettings } from '../../types/app';

interface Props {
  settings: WebSettings;
  profile: UserProfile;
  applications: ApplicationRecord[];
  onSaveSettings: (next: WebSettings) => void;
  onSyncComplete: (profile: UserProfile, apps: ApplicationRecord[]) => void;
  onDownloadPlatform: (platform: PlatformOption) => void;
}

export default function ExtensionView({
  settings,
  profile,
  applications,
  onSaveSettings,
  onSyncComplete,
  onDownloadPlatform,
}: Props) {
  const [draft, setDraft] = useState<WebSettings>(settings);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const res =
        authMode === 'register'
          ? await apiRegister(draft.apiBaseUrl, name, email, password)
          : await apiLogin(draft.apiBaseUrl, email, password);
      const next: WebSettings = { ...draft, authToken: res.token, authUser: res.user };
      setDraft(next);
      onSaveSettings(next);
      setMsg(`Signed in as ${res.user.email}. Click Sync Now to push your profile & applications.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to authenticate. Ensure server is running on port 4000.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    if (!draft.authToken) return;
    setBusy(true);
    setMsg('');
    try {
      const ok = await checkApiHealth(draft.apiBaseUrl);
      if (!ok) throw new Error('Backend server is unreachable. Run "cd server && npm run dev".');
      await apiPushProfile(draft, profile);
      const remote = await apiPullProfile(draft);
      const mergedProfile: UserProfile = remote.profile ? { ...profile, ...remote.profile } : profile;
      const syncedApps = await apiSyncApplications(draft, applications);
      onSyncComplete(mergedProfile, syncedApps);
      const next = { ...draft, lastSyncedAt: new Date().toISOString() };
      setDraft(next);
      onSaveSettings(next);
      setMsg(`Synced ${syncedApps.length} applications and your master resume profile with SQLite!`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    const next = { ...draft, authToken: '', authUser: null };
    setDraft(next);
    onSaveSettings(next);
    setMsg('Signed out. Local data remains safe in your browser.');
  }

  function saveAiConfig() {
    onSaveSettings(draft);
    setMsg('Saved AI & API configuration locally.');
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
          Hybrid Sync &amp; Autofill
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
          Connect the companion extension.
        </h1>
        <p className="mt-1 max-w-[680px] text-[14.5px] text-[#6e6e73]">
          Because browsers restrict cross-site DOM access (Same-Origin Policy), this web app handles your resume, ATS match, AI drafts, and tracker — while the tiny Chrome extension bridges 1-click autofill onto Workday, LinkedIn, Greenhouse, and Internshala.
        </p>
      </div>

      {/* Download companion extension cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {PLATFORM_OPTIONS.map((option) => {
          const Icon = option.id === 'windows' ? Monitor : option.id === 'linux' ? Terminal : Laptop;
          return (
            <div key={option.id} className="card-lift flex flex-col justify-between rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
              <div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5f5f7] text-[#0071e3]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-[17px] font-bold text-[#1d1d1f]">{option.name}</p>
                    <p className="text-[11.5px] text-[#6e6e73]">{option.subtitle}</p>
                  </div>
                </div>
                <p className="mt-3 text-[12px] text-[#6e6e73]">{option.browsers}</p>
              </div>
              <button
                type="button"
                onClick={() => onDownloadPlatform(option)}
                className="btn-sheen mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-black/80"
              >
                <Download className="h-3.5 w-3.5" />
                {option.shortLabel}
              </button>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Cloud Sync */}
        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-[#0071e3]" />
            <h2 className="font-display text-[18px] font-bold text-[#1d1d1f]">Cloud Sync Account</h2>
          </div>

          <input
            className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 font-mono text-[12.5px] focus:border-[#0071e3] focus:outline-none"
            value={draft.apiBaseUrl}
            onChange={(e) => setDraft((p) => ({ ...p, apiBaseUrl: e.target.value }))}
            placeholder="http://localhost:4000"
          />

          {draft.authUser ? (
            <div className="space-y-3 rounded-2xl bg-[#f5f5f7] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#1d1d1f]">{draft.authUser.name}</p>
                  <p className="text-[12px] text-[#6e6e73]">{draft.authUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#1d1d1f]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
              <button
                type="button"
                onClick={handleSync}
                disabled={busy}
                className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-2.5 text-[13px] font-semibold text-white"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Sync Now with Extension Backend
              </button>
              {draft.lastSyncedAt && (
                <p className="text-center text-[11px] text-[#86868b]">
                  Last synced: {new Date(draft.lastSyncedAt).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-3">
              <div className="flex gap-1 rounded-full bg-[#f5f5f7] p-1">
                {(['login', 'register'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAuthMode(m)}
                    className={`flex-1 rounded-full py-1.5 text-[12px] font-semibold capitalize transition ${
                      authMode === m ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {authMode === 'register' && (
                <input className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
              )}
              <input className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none" type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button
                type="submit"
                disabled={busy}
                className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-2.5 text-[13px] font-semibold text-white"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {authMode === 'register' ? 'Create Account' : 'Sign In'}
              </button>
            </form>
          )}
        </div>

        {/* BYOK AI Settings */}
        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0071e3]" />
            <h2 className="font-display text-[18px] font-bold text-[#1d1d1f]">AI Provider (Optional BYOK)</h2>
          </div>
          <p className="text-[13px] text-[#6e6e73]">
            Your API key stays strictly inside your browser storage and is never persisted on the server.
          </p>
          <select
            className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none"
            value={draft.aiProvider}
            onChange={(e) => setDraft((p) => ({ ...p, aiProvider: e.target.value as WebSettings['aiProvider'] }))}
          >
            <option value="auto">Auto (detect Gemini / OpenAI / template)</option>
            <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
            <option value="openai">OpenAI (gpt-4o-mini)</option>
          </select>
          <input
            type="password"
            className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none"
            placeholder="Paste Gemini (AIza...) or OpenAI (sk-...) key"
            value={draft.aiApiKey}
            onChange={(e) => setDraft((p) => ({ ...p, aiApiKey: e.target.value }))}
          />
          <button
            type="button"
            onClick={saveAiConfig}
            className="w-full rounded-full border border-black/10 bg-[#f5f5f7] py-2.5 text-[13px] font-semibold text-[#1d1d1f] transition hover:bg-black/[0.06]"
          >
            Save Configuration
          </button>

          <div className="rounded-2xl bg-[#f5f5f7] p-4 text-[12px] leading-relaxed text-[#424245]">
            <p className="flex items-center gap-1.5 font-semibold text-[#1d1d1f]">
              <Puzzle className="h-3.5 w-3.5 text-[#0071e3]" />
              Pairing Tip
            </p>
            <p className="mt-1">
              Sign in with the same email &amp; password inside the Chrome extension’s <strong>Sync</strong> tab so every job portal autofills your latest web-app profile.
            </p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl bg-[#f5f5f7] px-4 py-3 text-[13px] font-medium text-[#1d1d1f]">
          {msg}
        </div>
      )}
    </div>
  );
}
