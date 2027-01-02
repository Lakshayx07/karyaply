import { useEffect, useMemo, useRef, useState } from 'react';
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
import ResumeBuilder from './components/resume/ResumeBuilder';
import WorkspaceShell from './components/workspace/WorkspaceShell';
import type { RankedJob } from './data/jobsCatalog';
import { apiCurrentUser, apiDeleteApplication } from './lib/api';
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
import type { ApplicationDraft, ApplicationRecord, ApplicationStatus, AuthUser, UserProfile, WebSettings } from './types/app';

export default function App() {
  const detectedId = useMemo(() => detectPlatform(), []);
  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() => isOnboarded());
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [applications, setApplications] = useState<ApplicationRecord[]>(() => loadApplications());
  const currentApplications = useRef(applications);
  const [settings, setSettings] = useState<WebSettings>(() => loadSettings());
  const [planTier, setPlanTier] = useState<PlanTier>(() => loadPlanTier());
  const [modalPlatform, setModalPlatform] = useState<PlatformOption | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'pro_99' | 'pro_149'>('pro_149');
  const [limitMessage, setLimitMessage] = useState<string | undefined>(undefined);
  const [applyingJob, setApplyingJob] = useState<RankedJob | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [resumeBuilder, setResumeBuilder] = useState<'idle' | 'open' | 'closed'>('idle');
  const [pendingDashboard, setPendingDashboard] = useState(false);
  const [verifiedSession, setVerifiedSession] = useState<{ apiBaseUrl: string; token: string; user: AuthUser } | null>(null);
  const [pendingJobAction, setPendingJobAction] = useState<{ kind: 'apply' | 'save'; job: RankedJob } | null>(null);
  const [jobSaveError, setJobSaveError] = useState('');
  const [pendingFeedback, setPendingFeedback] = useState<PendingFeedback | null>(null);
  const [feedbackAutoSubmit, setFeedbackAutoSubmit] = useState<PendingFeedback | null>(null);

  const pwa = usePwaInstall();
  const { apiBaseUrl, authToken } = settings;
  const signedInUser = verifiedSession?.token === authToken && verifiedSession.apiBaseUrl === apiBaseUrl
    ? verifiedSession.user
    : null;

  useEffect(() => {
    if (!authToken || authToken === 'local-demo-token' || signedInUser) return;
    const controller = new AbortController();
    void apiCurrentUser(apiBaseUrl, authToken, controller.signal)
      .then(({ user }) => {
        if (!controller.signal.aborted && user.provider !== 'google-demo') {
          setVerifiedSession({ apiBaseUrl, token: authToken, user });
        }
      })
      .catch(() => {
        // Leave the dashboard locked when the saved session cannot be verified.
      });
    return () => controller.abort();
  }, [apiBaseUrl, authToken, signedInUser]);

  const jobTracking = useMemo(() => new Map(
    [...applications]
      .filter((app) => app.url)
      .sort((a, b) => (a.updatedAt || a.appliedAt).localeCompare(b.updatedAt || b.appliedAt))
      .map((app) => [app.url, app.status]),
  ), [applications]);

  async function saveProfile(next: UserProfile) {
    persistProfile(next);
    setProfile(next);
  }

  function saveSettings(next: WebSettings) {
    setSettings(next);
    persistSettings(next);
  }

  function saveApplications(next: ApplicationRecord[]) {
    persistApplications(next);
    currentApplications.current = next;
    setApplications(next);
  }

  async function saveApplication(input: ApplicationDraft, id?: string) {
    const list = currentApplications.current;
    const existing = list.find((app) => app.id === id);
    if (id && !existing) throw new Error('This application no longer exists.');
    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      ...input,
      id: existing?.id ?? crypto.randomUUID(),
      appliedAt: existing && !(existing.status === 'saved' && input.status === 'applied') ? existing.appliedAt : now,
      updatedAt: now,
    };
    saveApplications(existing ? list.map((app) => app.id === id ? record : app) : [record, ...list]);
  }

  async function recordJobApplication(input: ApplicationDraft) {
    const existing = input.url && currentApplications.current.find((app) => app.url === input.url);
    if (!existing) return saveApplication(input);
    if (input.status === 'saved' || existing.status !== 'saved') return;
    return saveApplication({ ...existing, status: 'applied' }, existing.id);
  }

  async function toggleSavedJob(job: RankedJob) {
    setJobSaveError('');
    if (!signedInUser) {
      setPendingJobAction({ kind: 'save', job });
      setAuthModalOpen(true);
      return;
    }

    const saved = currentApplications.current.filter((app) => app.url === job.applyUrl && app.status === 'saved');
    if (saved.length) {
      for (const application of saved) await deleteApplication(application.id);
      return;
    }

    await saveJob(job);
  }

  function saveJob(job: RankedJob) {
    return recordJobApplication({
      company: job.company,
      role: job.role,
      url: job.applyUrl,
      location: job.location,
      status: 'saved',
      matchScore: job.matchScore,
      notes: '',
    });
  }

  async function updateStatus(id: string, status: ApplicationStatus) {
    const existing = currentApplications.current.find((app) => app.id === id);
    if (!existing) throw new Error('This application no longer exists.');
    await saveApplication({ ...existing, status }, id);
  }

  async function deleteApplication(id: string) {
    if (settings.authToken && settings.authToken !== 'local-demo-token') {
      await apiDeleteApplication(settings, id);
    }
    saveApplications(currentApplications.current.filter((app) => app.id !== id));
  }

  function acceptSyncedApplications(remote: ApplicationRecord[], sent: ApplicationRecord[]) {
    const sentById = new Map(sent.map((app) => [app.id, app]));
    const currentById = new Map(currentApplications.current.map((app) => [app.id, app]));
    for (const app of remote) {
      // Leave edits made while syncing in place, including locally removed records.
      if (currentById.get(app.id) === sentById.get(app.id)) currentById.set(app.id, app);
    }
    saveApplications([...currentById.values()]);
  }

  function enterDashboard() {
    const { hash, pathname, search } = window.location;
    if (hash) window.history.replaceState(window.history.state, '', pathname + search);
    setView('dashboard');
    window.scrollTo({ top: 0 });
  }

  function openDashboard() {
    if (signedInUser) enterDashboard();
  }

  function completeOnboarding() {
    setOnboarded(true);
    setHasOnboarded(true);
    enterDashboard();
  }

  function handleFinishOnboarding() {
    if (signedInUser) {
      completeOnboarding();
      return;
    }
    setPendingDashboard(true);
    setAuthModalOpen(true);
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

  function requestApplyJob(job: RankedJob) {
    if (!signedInUser) {
      setPendingJobAction({ kind: 'apply', job });
      setAuthModalOpen(true);
      return;
    }
    setApplyingJob(job);
  }

  function handleAuthSuccess(token: string, user: AuthUser) {
    const verified = Boolean(token) && token !== 'local-demo-token' && user.provider !== 'google-demo';
    const next: WebSettings = { ...settings, authToken: token, authUser: user };
    saveSettings(next);
    setVerifiedSession(verified ? { apiBaseUrl, token, user } : null);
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
    if (verified && pendingJobAction) {
      const { kind, job } = pendingJobAction;
      setPendingJobAction(null);
      if (kind === 'apply') setApplyingJob(job);
      else void saveJob(job).catch(() => setJobSaveError('Could not save this job. Try again.'));
    }
    if (pendingFeedback) {
      setFeedbackAutoSubmit(pendingFeedback);
      setPendingFeedback(null);
    }
    if (verified && pendingDashboard) {
      setPendingDashboard(false);
      completeOnboarding();
    }
  }

  function handleSignOut() {
    window.google?.accounts?.id?.disableAutoSelect?.();
    const next: WebSettings = { ...settings, authToken: '', authUser: null, lastSyncedAt: null };
    saveSettings(next);
    setVerifiedSession(null);
    setApplyingJob(null);
    setView('landing');
    window.scrollTo({ top: 0 });
  }

  // Returning user dashboard view
  if (view === 'dashboard' && signedInUser) {
    return (
      <>
        <WorkspaceShell
          profile={profile}
          applications={applications}
          jobTracking={jobTracking}
          settings={settings}
          planTier={planTier}
          onSaveProfile={saveProfile}
          onSaveSettings={saveSettings}
          onSaveApplication={saveApplication}
          onToggleSavedJob={toggleSavedJob}
          onUpdateStatus={updateStatus}
          onDeleteApplication={deleteApplication}
          onSyncApplications={acceptSyncedApplications}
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
        <ApplyModal
          key={applyingJob?.id ?? 'closed'}
          job={applyingJob}
          saved={Boolean(applyingJob && applications.some((app) => app.url === applyingJob.applyUrl && app.status === 'saved'))}
          profile={profile}
          settings={settings}
          onClose={() => setApplyingJob(null)}
          onRecordApplication={recordJobApplication}
        />
      </>
    );
  }

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-white text-[#1d1d1f]">
      <Navbar
        returningUser={hasOnboarded}
        user={signedInUser}
        profile={profile}
        planTier={planTier}
        onOpenDashboard={openDashboard}
        onSignIn={() => setAuthModalOpen(true)}
        onOpenPro={() => setProModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <LandingHero onStart={scrollToStart} onCreateResume={() => setResumeBuilder('open')} />
      {resumeBuilder !== 'idle' && (
        <ResumeBuilder
          visible={resumeBuilder === 'open' && !authModalOpen}
          signedIn={Boolean(signedInUser)}
          profile={profile}
          onClose={() => setResumeBuilder('closed')}
          onRequireSignIn={() => setAuthModalOpen(true)}
        />
      )}

      <OnboardingFlow
        initialProfile={profile}
        planTier={planTier}
        jobTracking={jobTracking}
        jobSaveError={jobSaveError}
        onToggleSavedJob={toggleSavedJob}
        onProfileChange={(next) => {
          setProfile(next);
          persistProfile(next);
        }}
        onApplyJob={requestApplyJob}
        onFinishToDashboard={handleFinishOnboarding}
        signedIn={Boolean(signedInUser)}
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
          resumeBuilder === 'open'
            ? 'Sign in to download your resume as a free PDF.'
            : pendingDashboard
            ? 'Sign in to continue after reviewing your resume.'
            : pendingJobAction
            ? `Sign in to ${pendingJobAction.kind === 'apply' ? 'apply for' : 'save'} ${pendingJobAction.job.role} at ${pendingJobAction.job.company}.`
            : pendingFeedback
            ? 'Sign in first so we can send your name and rating with your feedback.'
            : undefined
        }
        onClose={() => {
          setAuthModalOpen(false);
          setPendingJobAction(null);
          setPendingFeedback(null);
          setPendingDashboard(false);
        }}
        onSuccess={handleAuthSuccess}
      />
      <ApplyModal
        key={applyingJob?.id ?? 'closed'}
        job={signedInUser ? applyingJob : null}
        saved={Boolean(applyingJob && applications.some((app) => app.url === applyingJob.applyUrl && app.status === 'saved'))}
        profile={profile}
        settings={settings}
        onClose={() => setApplyingJob(null)}
        onRecordApplication={recordJobApplication}
      />
    </div>
  );
}
