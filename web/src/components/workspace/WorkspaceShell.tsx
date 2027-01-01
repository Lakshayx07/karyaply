import { useEffect, useRef, useState } from 'react';
import { Briefcase, Compass, FileText, LayoutDashboard, Settings, Sparkles } from 'lucide-react';
import type { RankedJob } from '../../data/jobsCatalog';
import type { PlanTier } from '../../lib/storage';
import type { ApplicationDraft, ApplicationRecord, ApplicationStatus, UserProfile, WebSettings } from '../../types/app';
import ExtensionView from './ExtensionView';
import MatchedJobsView from './MatchedJobsView';
import OverviewView, { type WorkspaceTab } from './OverviewView';
import ResumeView from './ResumeView';
import TrackerView from './TrackerView';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  jobTracking: ReadonlyMap<string, ApplicationStatus>;
  settings: WebSettings;
  planTier: PlanTier;
  onSaveProfile: (next: UserProfile) => Promise<void>;
  onSaveSettings: (next: WebSettings) => void;
  onSaveApplication: (app: ApplicationDraft, id?: string) => Promise<void>;
  onToggleSavedJob: (job: RankedJob) => Promise<void>;
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onSyncApplications: (remote: ApplicationRecord[], sent: ApplicationRecord[]) => void;
  onBackToLanding: () => void;
  onOpenPro: (message?: string) => void;
  onApplyJob: (job: RankedJob) => void;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs', icon: Compass },
  { id: 'tracker', label: 'Tracker', icon: Briefcase },
  { id: 'resume', label: 'Resume', icon: FileText },
] as const;

export default function WorkspaceShell({
  profile, applications, jobTracking, settings, planTier, onSaveProfile, onSaveSettings, onSaveApplication, onToggleSavedJob,
  onUpdateStatus, onDeleteApplication, onSyncApplications, onBackToLanding, onOpenPro, onApplyJob, onSignOut,
}: Props) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [trackerStatus, setTrackerStatus] = useState<ApplicationStatus | 'all'>('all');
  const mainRef = useRef<HTMLElement>(null);
  const navigating = useRef(false);

  function navigate(tab: WorkspaceTab, status: ApplicationStatus | 'all' = 'all') {
    if (tab === activeTab && (tab !== 'tracker' || status === trackerStatus)) return;
    navigating.current = true;
    if (tab === 'tracker') setTrackerStatus(status);
    setActiveTab(tab);
  }

  useEffect(() => {
    if (!navigating.current) return;
    navigating.current = false;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [activeTab, trackerStatus]);

  return (
    <div className="min-h-screen bg-[#f5f8fc] text-slate-950">
      <header className="glass-nav sticky top-0 z-30 border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6">
          <button type="button" onClick={onBackToLanding} aria-label="Karyaply homepage" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-slate-950 hover:text-blue-800 focus-visible:outline focus-visible:outline-blue-700">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-700 text-white"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
            Karyaply
          </button>
          <button type="button" aria-current={activeTab === 'settings' ? 'page' : undefined} onClick={() => navigate('settings')} className="k-secondary">
            <Settings className="h-4 w-4" aria-hidden="true" /> Settings
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-[180px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <nav aria-label="Dashboard" className="k-panel grid grid-cols-4 gap-1 p-1.5 lg:grid-cols-1 lg:p-2">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => navigate(id)}
                className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[11px] font-semibold focus-visible:outline focus-visible:outline-blue-700 sm:text-sm lg:flex-row lg:justify-start lg:gap-3 lg:px-3 ${activeTab === id ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <main ref={mainRef} tabIndex={-1} className="min-w-0 pb-12 focus:outline-none">
          {activeTab === 'overview' && <OverviewView profile={profile} applications={applications} onNavigate={navigate} />}
          {activeTab === 'jobs' && <MatchedJobsView profile={profile} jobTracking={jobTracking} planTier={planTier} onApplyJob={onApplyJob} onToggleSavedJob={onToggleSavedJob} onOpenResume={() => navigate('resume')} onOpenPro={onOpenPro} />}
          {activeTab === 'tracker' && <TrackerView key={trackerStatus} applications={applications} initialStatus={trackerStatus} onSave={onSaveApplication} onUpdateStatus={onUpdateStatus} onDelete={onDeleteApplication} />}
          {activeTab === 'resume' && <ResumeView profile={profile} planTier={planTier} onSave={onSaveProfile} onOpenPro={onOpenPro} />}
          {activeTab === 'settings' && <ExtensionView settings={settings} profile={profile} applications={applications} planTier={planTier} onSaveSettings={onSaveSettings} onSaveProfile={onSaveProfile} onSyncApplications={onSyncApplications} onOpenPro={onOpenPro} onSignOut={onSignOut} />}
        </main>
      </div>
    </div>
  );
}
