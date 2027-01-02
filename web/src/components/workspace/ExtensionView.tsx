import { useState } from 'react';
import { ArrowDownToLine, Download, Upload } from 'lucide-react';
import { apiLogin, apiPullProfile, apiPushProfile, apiRegister, apiSyncApplications } from '../../lib/api';
import { isProPlan, type PlanTier } from '../../lib/usageLimits';
import { EMPTY_PROFILE, type ApplicationRecord, type UserProfile, type WebSettings } from '../../types/app';

interface Props {
  settings: WebSettings;
  profile: UserProfile;
  applications: ApplicationRecord[];
  planTier: PlanTier;
  onSaveSettings: (next: WebSettings) => void;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
  onSyncApplications: (remote: ApplicationRecord[], sent: ApplicationRecord[]) => void;
  onOpenPro: () => void;
  onSignOut: () => void;
}

const INPUT = 'mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base sm:text-sm';

export default function ExtensionView({
  settings, profile, applications, planTier, onSaveSettings, onSaveProfile, onSyncApplications, onOpenPro, onSignOut,
}: Props) {
  const [server, setServer] = useState(settings.apiBaseUrl);
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmImport, setConfirmImport] = useState(false);
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const signedIn = Boolean(settings.authToken && settings.authToken !== 'local-demo-token' && settings.authUser);
  const hasProfile = Boolean(profile.resumeText || profile.fullName || profile.email || profile.skills.length);

  async function run(action: () => Promise<string>) {
    if (busy) return;
    setBusy(true);
    setNotice(undefined);
    try {
      setNotice({ message: await action() });
    } catch (error) {
      setNotice({ message: error instanceof Error && error.message !== 'Failed to fetch'
        ? error.message : 'Could not reach the sync server. Check your connection and try again.', error: true });
    } finally {
      setBusy(false);
    }
  }

  function authenticate(event: React.FormEvent) {
    event.preventDefault();
    void run(async () => {
      const url = server.trim();
      if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) throw new Error('Enter a valid sync server URL.');
      const result = registering ? await apiRegister(url, name, email, password) : await apiLogin(url, email, password);
      onSaveSettings({ ...settings, apiBaseUrl: url, authToken: result.token, authUser: result.user, lastSyncedAt: null });
      setPassword('');
      return `Signed in as ${result.user.email}.`;
    });
  }

  function syncResume(direction: 'send' | 'import') {
    setConfirmImport(false);
    void run(async () => {
      if (direction === 'send') {
        await apiPushProfile(settings, profile);
        return 'Resume sent. Sign in with the same account in the extension and import your profile.';
      }
      const remote = await apiPullProfile(settings);
      if (!remote.profile) return 'There is no resume on this account to import.';
      await onSaveProfile({
        ...EMPTY_PROFILE,
        ...remote.profile,
        resumeText: remote.resumeText || remote.profile.resumeText || '',
        customAnswers: { ...EMPTY_PROFILE.customAnswers, ...remote.profile.customAnswers },
      });
      return 'Resume imported. Your saved skills are available in Jobs.';
    });
  }

  function syncTracker() {
    void run(async () => {
      const synced = await apiSyncApplications(settings, applications);
      onSyncApplications(synced, applications);
      onSaveSettings({ ...settings, lastSyncedAt: new Date().toISOString() });
      return `Tracker synced. ${synced.length} ${synced.length === 1 ? 'application' : 'applications'} on this account.`;
    });
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your plan, browser extension, and optional sync.</p>
      </header>

      <section aria-label="Plan" className="k-panel flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-base font-bold text-slate-950">{isProPlan(planTier) ? 'Pro preview' : 'Free plan'}</h2>
          <p className="mt-1 text-sm text-slate-600">Paid checkout is currently unavailable.</p>
        </div>
        <button type="button" onClick={onOpenPro} className="k-secondary">View plans</button>
      </section>

      <section aria-label="Chrome extension" className="k-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-950">Chrome extension</h2>
            <p className="mt-1 text-sm text-slate-600">Reuse your profile on supported application forms.</p>
          </div>
          <a className="k-secondary" href="/downloads/Karyaply-Extension-v1.0.zip" download>
            <Download className="h-4 w-4" aria-hidden="true" /> Download extension
          </a>
        </div>
        <details className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-700">
          <summary className="cursor-pointer font-semibold text-slate-800">Installation instructions</summary>
          <ol className="mt-2 list-decimal space-y-2 pl-5">
            <li>Unzip the download on your computer.</li>
            <li>Open <code>chrome://extensions</code> in desktop Chrome and enable Developer mode.</li>
            <li>Choose <strong>Load unpacked</strong> and select the folder containing <code>manifest.json</code>.</li>
            <li>To use your web profile, sign in to the extension with the same sync account.</li>
          </ol>
        </details>
      </section>

      <section aria-label="Account and sync" className="k-panel space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-slate-950">Account and sync</h2>
            <p className="mt-1 break-words text-sm text-slate-600">
              {signedIn ? `Signed in as ${settings.authUser?.email}` : 'Your resume and tracker work in this browser. Sign in to sync them across devices.'}
            </p>
          </div>
          {settings.authUser && <button type="button" disabled={busy} className="k-secondary" onClick={() => { setNotice(undefined); onSignOut(); }}>Sign out</button>}
        </div>

        {signedIn ? (
          <>
            <div className="flex flex-wrap gap-2">
              {hasProfile && (
                <button type="button" disabled={busy} onClick={() => syncResume('send')} className="k-secondary disabled:opacity-60">
                  <Upload className="h-4 w-4" aria-hidden="true" /> Send resume
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => hasProfile ? setConfirmImport(true) : syncResume('import')} className="k-secondary disabled:opacity-60">
                <ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> Import resume
              </button>
              <button type="button" disabled={busy} onClick={syncTracker} className="k-primary">Sync tracker</button>
            </div>
            {confirmImport && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
                Importing a saved resume replaces the profile in this browser.
                <button type="button" disabled={busy} className="k-primary" onClick={() => syncResume('import')}>Replace local profile</button>
                <button type="button" className="k-secondary" onClick={() => setConfirmImport(false)}>Cancel</button>
              </div>
            )}
            {settings.lastSyncedAt && <p className="text-xs text-slate-600">Last tracker sync {new Date(settings.lastSyncedAt).toLocaleString()}</p>}
          </>
        ) : (
          <form onSubmit={authenticate} className="grid max-w-md gap-3">
            {registering && <label className="text-sm font-medium text-slate-800">Name<input autoComplete="name" className={INPUT} value={name} onChange={(event) => setName(event.target.value)} required /></label>}
            <label className="text-sm font-medium text-slate-800">Email address<input type="email" autoComplete="email" className={INPUT} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label className="text-sm font-medium text-slate-800">Password<input type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 6 : undefined} className={INPUT} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <details className="text-sm text-slate-600">
              <summary className="cursor-pointer font-medium">Sync server</summary>
              <label className="mt-2 block">Server URL<input type="url" className={INPUT} value={server} onChange={(event) => setServer(event.target.value)} required /></label>
            </details>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="k-primary" disabled={busy}>{registering ? 'Create sync account' : 'Sign in to sync'}</button>
              <button type="button" className="min-h-11 text-sm font-semibold text-blue-700 hover:underline" disabled={busy} onClick={() => { setRegistering((previous) => !previous); setNotice(undefined); }}>
                {registering ? 'I have an account' : 'Create an account'}
              </button>
            </div>
          </form>
        )}
        {busy && <p role="status" className="text-sm text-slate-600">Connecting to the sync server…</p>}
        {notice && <p role={notice.error ? 'alert' : 'status'} className={`rounded-lg px-3 py-2 text-sm ${notice.error ? 'bg-rose-50 text-rose-900' : 'bg-blue-50 text-blue-900'}`}>{notice.message}</p>}
      </section>
    </div>
  );
}
