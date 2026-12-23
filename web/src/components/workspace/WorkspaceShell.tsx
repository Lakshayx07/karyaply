import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Compass,
  FileText,
  LayoutDashboard,
  Puzzle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { RankedJob } from '../../data/jobsCatalog';
import type { PlatformOption } from '../../lib/platform';
import type { PlanTier } from '../../lib/storage';
import type { ApplicationRecord, ApplicationStatus, UserProfile, WebSettings } from '../../types/app';
import UserProfileMenu from '../UserProfileMenu';
import AiStudioView from './AiStudioView';
import AtsView from './AtsView';
import ExtensionView from './ExtensionView';
import MatchedJobsView from './MatchedJobsView';
import OverviewView, { type WorkspaceTab } from './OverviewView';
import ResumeView from './ResumeView';
import TrackerView from './TrackerView';

export type ShellTab = WorkspaceTab | 'jobs';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  settings: WebSettings;
  planTier: PlanTier;
  onSaveProfile: (next: UserProfile) => Promise<void>;
  onSaveSettings: (next: WebSettings) => void;
  onAddApplication: (app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) => Promise<void>;
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onSyncComplete: (profile: UserProfile, apps: ApplicationRecord[]) => void;
  onBackToLanding: () => void;
  onDownloadPlatform: (platform: PlatformOption) => void;
  onOpenPro: (message?: string) => void;
  onApplyJob: (job: RankedJob) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: ShellTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'jobs', label: 'Matched Jobs', icon: Compass },
  { id: 'resume', label: 'Resume Studio', icon: FileText },
  { id: 'ats', label: 'ATS Analyzer', icon: Sparkles },
  { id: 'ai', label: 'AI Answers', icon: Wand2 },
  { id: 'tracker', label: 'Job Tracker', icon: Briefcase },
  { id: 'extension', label: 'Extension & Sync', icon: Puzzle },
];

export default function WorkspaceShell({
  profile,
  applications,
  settings,
  planTier,
  onSaveProfile,
  onSaveSettings,
  onAddApplication,
  onUpdateStatus,
  onDeleteApplication,
  onSyncComplete,
  onBackToLanding,
  onDownloadPlatform,
  onOpenPro,
  onApplyJob,
  onSignOut,
}: Props) {
  const [activeTab, setActiveTab] = useState<ShellTab>('overview');

  return (
    <div className="min-h-screen bg-[#fbfbfd] text-[#1d1d1f]">
      <header className="glass-nav sticky top-0 z-30 border-b border-black/[0.06]">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-[12px] font-medium text-[#424245] transition hover:text-[#1d1d1f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              About
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-[-0.02em]">Karyaply Dashboard</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenPro()}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
                planTier === 'free'
                  ? 'bg-[#1d1d1f] text-white hover:bg-black/80'
                  : 'bg-[#0071e3]/10 text-[#0071e3]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {planTier === 'pro_149'
                ? 'Pro (₹149/2mo)'
                : planTier === 'pro_99'
                ? 'Pro (₹99/mo)'
                : 'Upgrade'}
            </button>
            <span
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium sm:inline-flex ${
                settings.authUser ? 'bg-emerald-50 text-emerald-700' : 'bg-[#f5f5f7] text-[#6e6e73]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${settings.authUser ? 'bg-emerald-500' : 'bg-[#a1a1a6]'}`} />
              {settings.authUser ? 'Signed in' : 'Guest'}
            </span>
            {settings.authUser && (
              <UserProfileMenu
                user={settings.authUser}
                profile={profile}
                planTier={planTier}
                onOpenResume={() => setActiveTab('resume')}
                onOpenPro={onOpenPro}
                onSignOut={onSignOut}
              />
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1320px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_1fr]">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <nav className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition ${
                    active
                      ? 'bg-[#0071e3]/[0.09] font-semibold text-[#0071e3]'
                      : 'text-[#424245] hover:bg-black/[0.035] hover:text-[#1d1d1f]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#0071e3]' : 'text-[#86868b]'}`} />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 hidden rounded-2xl border border-black/[0.06] bg-white p-4 lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0071e3]">
              {planTier === 'free' ? 'Free Plan' : planTier === 'pro_149' ? 'Pro · ₹149 / 2 mo' : 'Pro · ₹99 / mo'}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#6e6e73]">
              {planTier === 'free'
                ? '5 companies · 3 ATS checks/day · 3 resume uploads/day.'
                : 'All companies unlocked · Unlimited ATS checks & resume uploads.'}
            </p>
            {planTier === 'free' && (
              <button
                type="button"
                onClick={() => onOpenPro()}
                className="mt-3 w-full rounded-full bg-[#0071e3]/10 py-1.5 text-[11.5px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/15"
              >
                View ₹99 / ₹149 Plans
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('karyaply_onboarded');
              onBackToLanding();
            }}
            className="mt-3 hidden w-full rounded-xl px-3 py-1.5 text-left text-[11px] font-medium text-[#86868b] transition hover:bg-black/[0.04] hover:text-[#1d1d1f] lg:block"
          >
            Replay first-time onboarding
          </button>
        </aside>

        <main className="min-w-0 pb-12">
          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              applications={applications}
              isSynced={Boolean(settings.authUser)}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}
          {activeTab === 'jobs' && (
            <MatchedJobsView
              profile={profile}
              applications={applications}
              planTier={planTier}
              onApplyJob={onApplyJob}
              onOpenPro={onOpenPro}
            />
          )}
          {activeTab === 'resume' && (
            <ResumeView
              profile={profile}
              planTier={planTier}
              onSave={onSaveProfile}
              onOpenPro={onOpenPro}
            />
          )}
          {activeTab === 'ats' && (
            <AtsView
              profile={profile}
              settings={settings}
              planTier={planTier}
              onSaveJob={onAddApplication}
              onOpenPro={onOpenPro}
            />
          )}
          {activeTab === 'ai' && <AiStudioView profile={profile} settings={settings} />}
          {activeTab === 'tracker' && (
            <TrackerView
              applications={applications}
              onAdd={onAddApplication}
              onUpdateStatus={onUpdateStatus}
              onDelete={onDeleteApplication}
            />
          )}
          {activeTab === 'extension' && (
            <ExtensionView
              settings={settings}
              profile={profile}
              applications={applications}
              onSaveSettings={onSaveSettings}
              onSyncComplete={onSyncComplete}
              onDownloadPlatform={onDownloadPlatform}
            />
          )}
        </main>
      </div>
    </div>
  );
}
