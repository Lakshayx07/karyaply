import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import ApplyModal from './components/ApplyModal';
import AuthModal from './components/AuthModal';
import DownloadModal from './components/DownloadModal';
import FeedbackSection, { type PendingFeedback } from './components/FeedbackSection';
import LandingHero from './components/LandingHero';
import Navbar from './components/Navbar';
import OnboardingFlow from './components/OnboardingFlow';
import { PricingSection, ProUpgradeModal } from './components/PricingSection';
import WorkspaceShell from './components/workspace/WorkspaceShell';
import type { RankedJob } from './data/jobsCatalog';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  getPlatformOption,
  detectPlatform,
  type PlatformOption,
} from './lib/platform';
import {
  isOnboarded,
  loadApplications,
  loadPlanTier,
  loadProfile,
  loadSettings,
  persistApplications,
  persistPlanTier,
  persistProfile,
  persistSettings,
  setOnboarded,
  type PlanTier,
} from './lib/storage';
import type { ApplicationRecord, ApplicationStatus, AuthUser, UserProfile, WebSettings } from './types/app';

export default function App() {
  const detectedId = useMemo(() => detectPlatform(), []);
  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() => isOnboarded());
  // Returning users land directly on the dashboard; first-time visitors see About + 4-step flow
  const [view, setView] = useState<'landing' | 'dashboard'>(() =>
    isOnboarded() ? 'dashboard' : 'landing'
  );
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [applications, setApplications] = useState<ApplicationRecord[]>(() => loadApplications());
  const [settings, setSettings] = useState<WebSettings>(() => loadSettings());
  const [planTier, setPlanTier] = useState<PlanTier>(() => loadPlanTier());
  const [modalPlatform, setModalPlatform] = useState<PlatformOption | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'pro_99' | 'pro_149'>('pro_149');
  const [limitMessage, setLimitMessage] = useState<string | undefined>(undefined);
  const [applyingJob, setApplyingJob] = useState<RankedJob | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingApplyJob, setPendingApplyJob] = useState<RankedJob | null>(null);
  const [pendingFeedback, setPendingFeedback] = useState<PendingFeedback | null>(null);
  const [feedbackAutoSubmit, setFeedbackAutoSubmit] = useState<PendingFeedback | null>(null);

  const pwa = usePwaInstall();

  const appliedJobUrls = useMemo(
    () =>
      new Set(
        applications
          .filter((a) => a.status !== 'saved')
          .map((a) => a.url)
      ),
    [applications]
  );

  async function saveProfile(next: UserProfile) {
    setProfile(next);
    persistProfile(next);
  }

  function saveSettings(next: WebSettings) {
    setSettings(next);
    persistSettings(next);
  }

  async function addApplication(input: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      ...input,
      id: crypto.randomUUID(),
      appliedAt: now,
      updatedAt: now,
    };
    const next = [record, ...applications];
    setApplications(next);
    persistApplications(next);
  }

  async function updateStatus(id: string, status: ApplicationStatus) {
    const now = new Date().toISOString();
    const next = applications.map((a) => (a.id === id ? { ...a, status, updatedAt: now } : a));
    setApplications(next);
    persistApplications(next);
  }

  async function deleteApplication(id: string) {
    const next = applications.filter((a) => a.id !== id);
    setApplications(next);
    persistApplications(next);
  }

  function handleSyncComplete(nextProfile: UserProfile, nextApps: ApplicationRecord[]) {
    setProfile(nextProfile);
    persistProfile(nextProfile);
    setApplications(nextApps);
    persistApplications(nextApps);
  }

  function handleFinishOnboarding() {
    setOnboarded(true);
    setHasOnboarded(true);
    setView('dashboard');
    window.scrollTo({ top: 0 });
  }

  async function handleDownload(option: PlatformOption) {
    // Install Karyaply directly as a standalone desktop web app (PWA) — no extension zip download
    const result = await pwa.triggerInstall();
    if (result === 'accepted') {
      setModalPlatform(option);
      return;
    }
    if (result === 'unavailable') {
      setModalPlatform(option);
    }
  }

  function scrollToStart() {
    const section = document.getElementById('get-started');
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  function openUpgradeModal(message?: string, plan: 'pro_99' | 'pro_149' = 'pro_149') {
    setLimitMessage(message);
    setSelectedPlan(plan);
    setProModalOpen(true);
  }

  function handleActivatePlan(plan: PlanTier) {
    setPlanTier(plan);
    persistPlanTier(plan);
    setLimitMessage(undefined);
  }

  // Deferred auth: ONLY prompt sign-in right when the user clicks Apply on a job
  function requestApplyJob(job: RankedJob) {
    if (!settings.authUser) {
      setPendingApplyJob(job);
      setAuthModalOpen(true);
      return;
    }
    setApplyingJob(job);
  }

  function handleAuthSuccess(token: string, user: AuthUser) {
    const next: WebSettings = { ...settings, authToken: token, authUser: user };
    saveSettings(next);
    setAuthModalOpen(false);
    if (!profile.email || !profile.fullName) {
      const merged: UserProfile = {
        ...profile,
        fullName: profile.fullName || user.name,
        firstName: profile.firstName || user.name.split(/\s+/)[0] || '',
        lastName: profile.lastName || user.name.split(/\s+/).slice(1).join(' '),
        email: profile.email || user.email,
      };
      setProfile(merged);
      persistProfile(merged);
    }
    if (pendingApplyJob) {
      setApplyingJob(pendingApplyJob);
      setPendingApplyJob(null);
    }
    if (pendingFeedback) {
      setFeedbackAutoSubmit(pendingFeedback);
      setPendingFeedback(null);
    }
  }

  function handleSignOut() {
    window.google?.accounts?.id?.disableAutoSelect?.();
    const next: WebSettings = { ...settings, authToken: '', authUser: null };
    saveSettings(next);
  }

  // Returning user dashboard view
  if (view === 'dashboard') {
    return (
      <>
        <WorkspaceShell
          profile={profile}
          applications={applications}
          settings={settings}
          planTier={planTier}
          onSaveProfile={saveProfile}
          onSaveSettings={saveSettings}
          onAddApplication={addApplication}
          onUpdateStatus={updateStatus}
          onDeleteApplication={deleteApplication}
          onSyncComplete={handleSyncComplete}
          onBackToLanding={() => {
            setView('landing');
            window.scrollTo({ top: 0 });
          }}
          onOpenPro={(msg) => openUpgradeModal(msg)}
          onApplyJob={requestApplyJob}
          onSignOut={handleSignOut}
        />
        <DownloadModal
          platform={modalPlatform}
          installed={pwa.installed}
          onClose={() => setModalPlatform(null)}
        />
        <ProUpgradeModal
          open={proModalOpen}
          currentPlan={planTier}
          selectedPlan={selectedPlan}
          limitMessage={limitMessage}
          onClose={() => {
            setProModalOpen(false);
            setLimitMessage(undefined);
          }}
          onActivatePlan={handleActivatePlan}
        />
        <AuthModal
          open={authModalOpen}
          apiBaseUrl={settings.apiBaseUrl}
          profile={profile}
          reason={
            pendingApplyJob
              ? `Sign in with Google to apply for ${pendingApplyJob.role} at ${pendingApplyJob.company}.`
              : undefined
          }
          onClose={() => {
            setAuthModalOpen(false);
            setPendingApplyJob(null);
          }}
          onSuccess={handleAuthSuccess}
        />
        <ApplyModal
          job={applyingJob}
          profile={profile}
          settings={settings}
          onClose={() => setApplyingJob(null)}
          onRecordApplication={addApplication}
        />
      </>
    );
  }

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-white text-[#1d1d1f]">
      <Navbar
        returningUser={hasOnboarded}
        user={settings.authUser}
        profile={profile}
        planTier={planTier}
        onStart={scrollToStart}
        onOpenDashboard={() => {
          setView('dashboard');
          window.scrollTo({ top: 0 });
        }}
        onOpenPro={() => setProModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <LandingHero
        onStart={scrollToStart}
        returningUser={hasOnboarded}
        onOpenDashboard={() => {
          setView('dashboard');
          window.scrollTo({ top: 0 });
        }}
      />

      <OnboardingFlow
        initialProfile={profile}
        planTier={planTier}
        appliedJobUrls={appliedJobUrls}
        onProfileChange={(next) => {
          setProfile(next);
          persistProfile(next);
        }}
        onApplyJob={requestApplyJob}
        onFinishToDashboard={handleFinishOnboarding}
        onOpenPro={(msg) => openUpgradeModal(msg)}
      />

      {/* PRIVACY — Clean 3-pillar layout */}
      <section id="privacy" className="bg-white px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1160px]">
          <div className="mx-auto max-w-[580px] text-center">
            <h2 className="mt-2 font-display text-[32px] font-bold leading-[1.08] tracking-[-0.035em] text-[#1d1d1f] sm:text-[42px]">
              Your resume and applications
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[#6e6e73]">
              Review what Karyaply reads from your resume and decide what to submit to employers.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: 'Browser-based parsing',
                body: 'Karyaply extracts text from PDF and text resumes directly in your browser.',
              },
              {
                icon: CheckCircle2,
                title: 'You submit your applications',
                body: 'Official company portals open directly so you verify and submit every application yourself.',
              },
              {
                icon: ShieldCheck,
                title: 'File checks before import',
                body: 'Karyaply checks for readable resume text before filling in your profile.',
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="card-lift rounded-3xl border border-black/[0.06] bg-[#fbfbfd] p-7"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#0071e3] shadow-sm">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
                  {title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-[1.6] text-[#6e6e73]">{body}</p>
              </div>
            ))}
          </div>

          <FeedbackSection
            apiBaseUrl={settings.apiBaseUrl}
            authToken={settings.authToken}
            user={settings.authUser}
            pendingAutoSubmit={feedbackAutoSubmit}
            onClearPendingAutoSubmit={() => setFeedbackAutoSubmit(null)}
            onRequireLogin={(draft) => {
              setPendingFeedback(draft);
              setAuthModalOpen(true);
            }}
            onSessionExpired={(draft) => {
              saveSettings({ ...settings, authToken: '', authUser: null });
              setPendingFeedback(draft);
              setAuthModalOpen(true);
            }}
          />
        </div>
      </section>

      {/* PLANS — Shown directly BELOW the Feedback Form */}
      <PricingSection
        currentPlan={planTier}
        onStartFree={scrollToStart}
        onSelectPlan={(plan) => openUpgradeModal(undefined, plan)}
      />

      <section id="download" className="scroll-mt-16 border-y border-slate-200 bg-slate-50 px-5 py-14 sm:px-8">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">Install the desktop app</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              Open your dashboard from its own window on macOS, Windows, or Linux in a supported browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDownload(getPlatformOption(detectedId))}
            className="k-primary"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {pwa.installed ? 'Open app instructions' : 'Install desktop app'}
          </button>
        </div>
      </section>

      <footer className="border-t border-black/[0.05] bg-white px-5 py-8 sm:px-6">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-3 text-[12px] text-[#86868b] sm:flex-row">
          <p>
            <span className="font-display font-bold text-[#1d1d1f]">Karyaply</span>
          </p>
          <div className="flex items-center gap-6">
            <a href="#get-started" className="transition hover:text-[#1d1d1f]">Resume setup</a>
            <a href="#privacy" className="transition hover:text-[#1d1d1f]">Privacy</a>
            <a href="#download" className="transition hover:text-[#1d1d1f]">Install</a>
          </div>
        </div>
      </footer>

      <DownloadModal
        platform={modalPlatform}
        installed={pwa.installed}
        onClose={() => setModalPlatform(null)}
      />
      <ProUpgradeModal
        open={proModalOpen}
        currentPlan={planTier}
        selectedPlan={selectedPlan}
        limitMessage={limitMessage}
        onClose={() => {
          setProModalOpen(false);
          setLimitMessage(undefined);
        }}
        onActivatePlan={handleActivatePlan}
      />
      <AuthModal
        open={authModalOpen}
        apiBaseUrl={settings.apiBaseUrl}
        profile={profile}
        reason={
          pendingApplyJob
            ? `Sign in with Google to apply for ${pendingApplyJob.role} at ${pendingApplyJob.company}.`
            : pendingFeedback
            ? 'Sign in first so we can send your name and rating with your feedback.'
            : undefined
        }
        onClose={() => {
          setAuthModalOpen(false);
          setPendingApplyJob(null);
          setPendingFeedback(null);
        }}
        onSuccess={handleAuthSuccess}
      />
      <ApplyModal
        job={applyingJob}
        profile={profile}
        settings={settings}
        onClose={() => setApplyingJob(null)}
        onRecordApplication={addApplication}
      />
    </div>
  );
}
