import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Laptop,
  Lock,
  Monitor,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import ApplyModal from './components/ApplyModal';
import AuthModal from './components/AuthModal';
import DownloadModal from './components/DownloadModal';
import FeedbackSection, { type PendingFeedback } from './components/FeedbackSection';
import Navbar from './components/Navbar';
import OnboardingFlow from './components/OnboardingFlow';
import { PricingSection, ProUpgradeModal } from './components/PricingSection';
import WorkspaceShell from './components/workspace/WorkspaceShell';
import type { RankedJob } from './data/jobsCatalog';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useReveal } from './hooks/useReveal';
import {
  PLATFORM_OPTIONS,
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

function PlatformIcon({ id }: { id: PlatformOption['id'] }) {
  if (id === 'windows') return <Monitor className="h-5 w-5" />;
  if (id === 'linux') return <Terminal className="h-5 w-5" />;
  return <Laptop className="h-5 w-5" />;
}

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

  const privacyReveal = useReveal();
  const downloadReveal = useReveal();
  const pwa = usePwaInstall();

  const appliedJobKeys = useMemo(
    () =>
      new Set(
        applications
          .filter((a) => a.status !== 'saved')
          .map((a) => `${a.company.toLowerCase()}::${a.role.toLowerCase()}`)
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
    document.getElementById('get-started')?.scrollIntoView({ behavior: 'smooth' });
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
          onDownloadPlatform={handleDownload}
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

  // First-time visitor experience: About -> 4-Step Flow -> Pricing -> Privacy -> Download (Last)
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

      {/* ABOUT / HERO — Calm, ultra-simple Apple layout */}
      <section className="relative overflow-hidden px-5 pb-20 pt-20 sm:px-6 sm:pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-140px] h-[520px] w-[960px] -translate-x-1/2 animate-aurora-drift rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(10,132,255,0.14) 0%, rgba(99,102,241,0.06) 50%, rgba(255,255,255,0) 75%)',
          }}
        />

        <div className="relative mx-auto max-w-[820px] text-center">
          <p className="inline-flex animate-fade-up items-center gap-2 text-[12.5px] font-semibold tracking-[-0.01em] text-[#0071e3]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0071e3]" />
            Karyaply · Free trial for students
          </p>

          <h1
            className="mt-4 animate-fade-up font-display text-[46px] font-bold leading-[1.04] tracking-[-0.04em] text-[#1d1d1f] sm:text-[70px]"
            style={{ animationDelay: '70ms' }}
          >
            From resume to offer.
            <br />
            <span className="text-gradient-apple">Effortlessly simple.</span>
          </h1>

          <p
            className="mx-auto mt-5 max-w-[540px] animate-fade-up text-[17px] leading-[1.58] tracking-[-0.01em] text-[#6e6e73] sm:text-[19px]"
            style={{ animationDelay: '150ms' }}
          >
            Upload your resume, get a real ATS score with clear remarks and fixes, and discover internships matched to your skills — all inside one calm workspace.
          </p>

          <div
            className="mt-9 flex animate-fade-up flex-col items-center justify-center gap-3 sm:flex-row"
            style={{ animationDelay: '220ms' }}
          >
            <button
              type="button"
              onClick={scrollToStart}
              className="btn-sheen inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-7 py-3 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(0,113,227,0.28)] transition hover:bg-[#0077ed] active:scale-[0.98]"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="#plans"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-6 py-3 text-[15px] font-medium text-[#1d1d1f] shadow-sm transition hover:bg-[#f5f5f7] active:scale-[0.98]"
            >
              View Plans
            </a>
          </div>

          <div
            className="mt-16 grid animate-fade-up grid-cols-2 divide-black/[0.06] border-t border-black/[0.06] pt-8 sm:grid-cols-4 sm:divide-x"
            style={{ animationDelay: '290ms' }}
          >
            {[
              { value: '4 steps', label: 'Resume to matched jobs' },
              { value: '100+', label: 'Tech skill aliases' },
              { value: '₹0', label: 'Free during trial' },
              { value: 'Private', label: 'Parsed in browser' },
            ].map((stat) => (
              <div key={stat.label} className="px-4 py-2 sm:py-0">
                <p className="font-display text-[22px] font-bold tracking-[-0.03em] text-[#1d1d1f]">
                  {stat.value}
                </p>
                <p className="mt-1 text-[12px] text-[#86868b]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-STEP ONBOARDING FLOW: Upload -> Details -> ATS Score + Feedback -> Matched Jobs */}
      <OnboardingFlow
        initialProfile={profile}
        planTier={planTier}
        appliedJobKeys={appliedJobKeys}
        onProfileChange={(next) => {
          setProfile(next);
          persistProfile(next);
        }}
        onApplyJob={requestApplyJob}
        onFinishToDashboard={handleFinishOnboarding}
        onOpenPro={(msg) => openUpgradeModal(msg)}
      />

      {/* PRIVACY — Clean 3-pillar layout */}
      <section id="privacy" className="bg-white px-5 py-24 sm:px-6">
        <div
          ref={privacyReveal.ref}
          className={`mx-auto max-w-[1000px] reveal ${privacyReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="mx-auto max-w-[580px] text-center">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
              Privacy First
            </p>
            <h2 className="mt-2 font-display text-[32px] font-bold leading-[1.08] tracking-[-0.035em] text-[#1d1d1f] sm:text-[42px]">
              Your resume stays yours.
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[#6e6e73]">
              Designed so you always stay in control of your personal details, documents, and applications.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: 'Local-first parsing',
                body: 'PDF text extraction and ATS scoring run right inside your browser — no public uploads.',
              },
              {
                icon: CheckCircle2,
                title: 'No blind auto-submit',
                body: 'Official company portals open directly so you verify and submit every application yourself.',
              },
              {
                icon: ShieldCheck,
                title: 'Clean validation',
                body: 'Accidental bills, family PDFs, or blank scans are rejected automatically before processing.',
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

      {/* LAST SECTION: Install Karyaply Web App directly on Mac / Windows / Linux (Spotlight / Start Menu) */}
      <section id="download" className="bg-[#f5f5f7] px-5 py-24 sm:px-6">
        <div
          ref={downloadReveal.ref}
          className={`mx-auto max-w-[1000px] reveal ${downloadReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="mx-auto max-w-[580px] text-center">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
              Desktop Web App
            </p>
            <h2 className="mt-2 font-display text-[32px] font-bold leading-[1.08] tracking-[-0.035em] text-[#1d1d1f] sm:text-[42px]">
              Keep Karyaply in Spotlight.
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[#6e6e73]">
              Install it just like YouTube Music. Press <kbd className="rounded-md border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[12px] text-[#1d1d1f]">⌘ Space</kbd>, type Karyaply, and open straight into your dashboard.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {PLATFORM_OPTIONS.map((option) => {
              const isDetected = option.id === detectedId;
              return (
                <div
                  key={option.id}
                  className={`card-lift flex flex-col justify-between rounded-3xl border bg-white p-7 ${
                    isDetected ? 'border-[#0071e3]/35 shadow-[0_14px_40px_-16px_rgba(0,113,227,0.2)]' : 'border-black/[0.06]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#1d1d1f]">
                        <PlatformIcon id={option.id} />
                      </span>
                      {isDetected && (
                        <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0071e3]">
                          This device
                        </span>
                      )}
                    </div>
                    <h3 className="mt-5 font-display text-[22px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
                      {option.name}
                    </h3>
                    <p className="mt-1 text-[13px] text-[#6e6e73]">{option.subtitle}</p>
                    <p className="mt-3 text-[12px] text-[#86868b]">{option.browsers}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(option)}
                    className={`btn-sheen mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[13px] font-semibold transition active:scale-[0.98] ${
                      isDetected
                        ? 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
                        : 'bg-[#1d1d1f] text-white hover:bg-black/80'
                    }`}
                  >
                    <Download className="h-4 w-4" />
                    {option.shortLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-black/[0.05] bg-white px-5 py-8 sm:px-6">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center justify-between gap-3 text-[12px] text-[#86868b] sm:flex-row">
          <p>
            <span className="font-display font-bold text-[#1d1d1f]">Karyaply</span> · Smart Internship &amp; Placement Workspace
          </p>
          <div className="flex items-center gap-6">
            <a href="#get-started" className="transition hover:text-[#1d1d1f]">How it works</a>
            <a href="#privacy" className="transition hover:text-[#1d1d1f]">Privacy</a>
            <a href="#download" className="transition hover:text-[#1d1d1f]">Install App</a>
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
