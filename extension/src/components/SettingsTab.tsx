import { useState } from 'react';
import { Cloud, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { checkHealth, loginUser, pullProfile, pushProfile, registerUser, syncApplications } from '../lib/api';
import type { AppSettings, ApplicationRecord, UserProfile } from '../types';

interface Props {
  settings: AppSettings;
  profile: UserProfile;
  applications: ApplicationRecord[];
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onUpdateProfile: (profile: UserProfile) => Promise<void>;
  onUpdateApplications: (apps: ApplicationRecord[]) => Promise<void>;
}

export default function SettingsTab({
  settings,
  profile,
  applications,
  onSaveSettings,
  onUpdateProfile,
  onUpdateApplications,
}: Props) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function saveGeneral() {
    await onSaveSettings(draft);
    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_PILL', enabled: draft.showFloatingPill }).catch(() => {});
      }
    }
    setMessage('Settings saved.');
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const res =
        authMode === 'register'
          ? await registerUser(draft.apiBaseUrl, name, email, password)
          : await loginUser(draft.apiBaseUrl, email, password);
      const next: AppSettings = { ...draft, authToken: res.token, authUser: res.user };
      setDraft(next);
      await onSaveSettings(next);
      setMessage(`Signed in as ${res.user.email}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Auth failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    if (!draft.authToken) return;
    setBusy(true);
    setMessage('');
    try {
      const alive = await checkHealth(draft.apiBaseUrl);
      if (!alive) throw new Error('Backend server is unreachable. Start server with npm run dev.');

      await pushProfile(draft, profile);
      const remoteProfile = await pullProfile(draft);
      if (remoteProfile.profile) {
        await onUpdateProfile({ ...profile, ...remoteProfile.profile });
      }
      const syncedApps = await syncApplications(draft, applications);
      await onUpdateApplications(syncedApps);

      const next = { ...draft, lastSyncedAt: new Date().toISOString() };
      setDraft(next);
      await onSaveSettings(next);
      setMessage(`Synced ${syncedApps.length} applications & profile.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    const next = { ...draft, authToken: '', authUser: null };
    setDraft(next);
    await onSaveSettings(next);
    setMessage('Signed out.');
  }

  return (
    <div className="space-y-3">
      <div className="apple-card space-y-2.5">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-[#0071e3]" />
          <h2 className="text-[13px] font-semibold text-[#1d1d1f]">Cloud Sync (Optional)</h2>
        </div>

        <input
          className="apple-input"
          placeholder="API URL (http://localhost:4000)"
          value={draft.apiBaseUrl}
          onChange={(e) => setDraft((p) => ({ ...p, apiBaseUrl: e.target.value }))}
        />

        {draft.authUser ? (
          <div className="space-y-2 rounded-xl bg-[#f5f5f7] p-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] font-semibold text-[#1d1d1f]">{draft.authUser.name}</p>
                <p className="text-[11px] text-[#6e6e73]">{draft.authUser.email}</p>
              </div>
              <button onClick={handleLogout} className="apple-btn-secondary px-2.5 py-1 text-[11px]">
                <LogOut className="h-3 w-3" />
                Out
              </button>
            </div>
            <button onClick={handleSync} disabled={busy} className="apple-btn-primary w-full py-1.5 text-[12px]">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Sync Profile &amp; Applications
            </button>
            {draft.lastSyncedAt && (
              <p className="text-center text-[10px] text-[#86868b]">
                Last synced {new Date(draft.lastSyncedAt).toLocaleString()}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuth} className="space-y-2">
            <div className="flex gap-1 rounded-full bg-[#f5f5f7] p-0.5">
              {(['login', 'register'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAuthMode(m)}
                  className={`flex-1 rounded-full py-1 text-[11px] font-medium capitalize transition ${
                    authMode === m ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {authMode === 'register' && (
              <input className="apple-input" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            )}
            <input className="apple-input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="apple-input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" disabled={busy} className="apple-btn-primary w-full py-1.5 text-[12px]">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {authMode === 'register' ? 'Create Account' : 'Sign In'}
            </button>
          </form>
        )}
      </div>

      <div className="apple-card space-y-2.5">
        <h2 className="text-[13px] font-semibold text-[#1d1d1f]">AI Provider (BYOK)</h2>
        <select
          className="apple-input"
          value={draft.aiProvider}
          onChange={(e) => setDraft((p) => ({ ...p, aiProvider: e.target.value as AppSettings['aiProvider'] }))}
        >
          <option value="auto">Auto (detect Gemini / OpenAI / template)</option>
          <option value="gemini">Google Gemini</option>
          <option value="openai">OpenAI</option>
        </select>
        <input
          className="apple-input"
          type="password"
          placeholder="Optional API key (kept local)"
          value={draft.aiApiKey}
          onChange={(e) => setDraft((p) => ({ ...p, aiApiKey: e.target.value }))}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#f5f5f7] px-3 py-2 text-[12px] text-[#1d1d1f]">
          <span>Show floating pill on forms</span>
          <input
            type="checkbox"
            checked={draft.showFloatingPill}
            onChange={(e) => setDraft((p) => ({ ...p, showFloatingPill: e.target.checked }))}
            className="h-4 w-4 accent-[#0071e3]"
          />
        </label>

        <button onClick={saveGeneral} className="apple-btn-secondary w-full">Save Settings</button>
      </div>

      {message && (
        <p className="rounded-xl bg-[#f5f5f7] px-3 py-2 text-[11.5px] text-[#1d1d1f]">{message}</p>
      )}
    </div>
  );
}
