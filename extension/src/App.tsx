import { useEffect, useState } from 'react';
import { Briefcase, Settings, Sparkles, User, Wand2 } from 'lucide-react';
import AutofillTab from './components/AutofillTab';
import MatchTab from './components/MatchTab';
import ProfileTab from './components/ProfileTab';
import SettingsTab from './components/SettingsTab';
import TrackerTab from './components/TrackerTab';
import {
  getApplications,
  getProfile,
  getSettings,
  saveApplications,
  saveProfile,
  saveSettings,
} from './lib/storage';
import {
  DEFAULT_SETTINGS,
  EMPTY_PROFILE,
  type AppSettings,
  type ApplicationRecord,
  type ApplicationStatus,
  type UserProfile,
} from './types';

type TabId = 'autofill' | 'profile' | 'match' | 'tracker' | 'settings';

const TABS: Array<{ id: TabId; label: string; icon: typeof Sparkles }> = [
  { id: 'autofill', label: 'Fill', icon: Sparkles },
  { id: 'profile', label: 'Resume', icon: User },
  { id: 'match', label: 'ATS', icon: Wand2 },
  { id: 'tracker', label: 'Track', icon: Briefcase },
  { id: 'settings', label: 'Sync', icon: Settings },
];

export default function App() {
  const [tab, setTab] = useState<TabId>('autofill');
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([getProfile(), getApplications(), getSettings()]).then(([p, a, s]) => {
      setProfile(p);
      setApplications(a);
      setSettings(s);
      setReady(true);
    });
  }, []);

  async function handleSaveProfile(next: UserProfile) {
    setProfile(next);
    await saveProfile(next);
  }

  async function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    await saveSettings(next);
  }

  async function handleUpdateApplications(next: ApplicationRecord[]) {
    setApplications(next);
    await saveApplications(next);
  }

  async function handleAddApplication(input: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      ...input,
      id: crypto.randomUUID(),
      appliedAt: now,
      updatedAt: now,
    };
    const next = [record, ...applications];
    await handleUpdateApplications(next);
  }

  async function handleUpdateStatus(id: string, status: ApplicationStatus) {
    const now = new Date().toISOString();
    const next = applications.map((a) => (a.id === id ? { ...a, status, updatedAt: now } : a));
    await handleUpdateApplications(next);
  }

  async function handleDeleteApplication(id: string) {
    const next = applications.filter((a) => a.id !== id);
    await handleUpdateApplications(next);
  }

  if (!ready) {
    return (
      <div className="flex h-[580px] items-center justify-center bg-[#fbfbfd] text-[12.5px] text-[#86868b]">
        Loading Karyaply…
      </div>
    );
  }

  return (
    <div className="flex min-h-[580px] flex-col bg-[#fbfbfd]">
      <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-white/85 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-white shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div>
              <h1 className="text-[14px] font-semibold leading-none tracking-tight text-[#1d1d1f]">Karyaply</h1>
              <p className="mt-0.5 text-[10.5px] text-[#86868b]">
                {profile.fullName ? profile.fullName : 'Resume Autofill Copilot'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
            v1.0
          </span>
        </div>

        <nav className="mt-3 grid grid-cols-5 gap-1 rounded-full bg-[#f5f5f7] p-0.5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-medium transition ${
                tab === id ? 'bg-white text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-3">
        {tab === 'autofill' && (
          <AutofillTab
            profile={profile}
            onLogApplication={handleAddApplication}
            onNavigateProfile={() => setTab('profile')}
          />
        )}
        {tab === 'profile' && <ProfileTab profile={profile} onSave={handleSaveProfile} />}
        {tab === 'match' && <MatchTab profile={profile} settings={settings} />}
        {tab === 'tracker' && (
          <TrackerTab
            applications={applications}
            onAdd={handleAddApplication}
            onUpdateStatus={handleUpdateStatus}
            onDelete={handleDeleteApplication}
          />
        )}
        {tab === 'settings' && (
          <SettingsTab
            settings={settings}
            profile={profile}
            applications={applications}
            onSaveSettings={handleSaveSettings}
            onUpdateProfile={handleSaveProfile}
            onUpdateApplications={handleUpdateApplications}
          />
        )}
      </main>
    </div>
  );
}
