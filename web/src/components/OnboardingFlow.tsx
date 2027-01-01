import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileUp,
  Lightbulb,
  Loader2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { RankedJob } from '../data/jobsCatalog';
import { useLiveJobs } from '../hooks/useLiveJobs';
import LiveJobCard from './LiveJobCard';
import LiveJobsStatus from './LiveJobsStatus';
import { auditResumeProfile } from '../lib/resumeAudit';
import { extractResumeFileText, parseResumeIntoProfile } from '../lib/resumeParser';
import {
  validateFileMeta,
  validateResumeText,
  type ResumeValidationResult,
} from '../lib/resumeValidator';
import {
  FREE_LIMITS,
  canCheckAts,
  canUploadResume,
  getDailyUsage,
  isProPlan,
  recordAtsCheck,
  recordResumeUpload,
  type PlanTier,
} from '../lib/usageLimits';
import { DEMO_PROFILE, EMPTY_PROFILE, type UserProfile } from '../types/app';

interface Props {
  initialProfile: UserProfile;
  planTier: PlanTier;
  appliedJobUrls: Set<string>;
  onProfileChange: (profile: UserProfile) => void;
  onApplyJob: (job: RankedJob) => void;
  onFinishToDashboard: () => void;
  onOpenPro: (message?: string) => void;
}

const STEP_META = [
  { id: 1, label: 'Upload' },
  { id: 2, label: 'Review profile' },
  { id: 3, label: 'ATS feedback' },
  { id: 4, label: 'Matched Jobs' },
] as const;

export default function OnboardingFlow({
  initialProfile,
  planTier,
  appliedJobUrls,
  onProfileChange,
  onApplyJob,
  onFinishToDashboard,
  onOpenPro,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [validation, setValidation] = useState<ResumeValidationResult | null>(null);
  const [pendingParsed, setPendingParsed] = useState<UserProfile | null>(null);
  const [skillInput, setSkillInput] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [justUploaded, setJustUploaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(1);
  const lastAtsProfile = useRef<UserProfile | null>(null);

  const audit = useMemo(() => auditResumeProfile(profile), [profile]);

  function updateField<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setProfile((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'fullName' && typeof value === 'string') {
        const parts = value.trim().split(/\s+/);
        next.firstName = parts[0] || '';
        next.lastName = parts.slice(1).join(' ');
      }
      onProfileChange(next);
      return next;
    });
  }

  const isPro = isProPlan(planTier);
  const usage = getDailyUsage();

  async function handleFile(file: File) {
    setParseError('');
    setValidation(null);
    setPendingParsed(null);

    if (!canUploadResume(planTier)) {
      const limitMsg = `Daily limit exceeded (${FREE_LIMITS.maxResumeUploadsPerDay}/${FREE_LIMITS.maxResumeUploadsPerDay} resume uploads used today). Subscribe to ₹99/mo or ₹149/2 mo for unlimited uploads.`;
      setParseError(limitMsg);
      onOpenPro(limitMsg);
      return;
    }

    const metaError = validateFileMeta(file);
    if (metaError) {
      setParseError(metaError);
      return;
    }

    setParsing(true);
    try {
      const text = await extractResumeFileText(file);
      const check = validateResumeText(file.name, text);
      setValidation(check);

      if (check.status === 'rejected') {
        // Do NOT advance or overwrite the user's profile with a non-resume document
        return;
      }

      if (!isPro) recordResumeUpload();
      // Always parse cleanly into an EMPTY profile so no stale/random details leak in
      const parsed = parseResumeIntoProfile(text, { ...EMPTY_PROFILE, customAnswers: { ...EMPTY_PROFILE.customAnswers } }, file.name);
      if (check.status === 'warning') {
        setPendingParsed(parsed);
        return;
      }

      setProfile(parsed);
      onProfileChange(parsed);
      setJustUploaded(true);
      setTimeout(() => {
        setStep(2);
      }, 650);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Could not read that file. Try a text-based PDF or TXT file.');
    } finally {
      setParsing(false);
    }
  }

  function goToAtsStep() {
    if (lastAtsProfile.current === profile) {
      setStep(3);
      return;
    }
    if (!canCheckAts(planTier)) {
      const limitMsg = `Daily ATS check limit exceeded (${FREE_LIMITS.maxAtsChecksPerDay}/${FREE_LIMITS.maxAtsChecksPerDay} checks used today). Subscribe to ₹99/mo or ₹149/2 mo for unlimited ATS checks.`;
      onOpenPro(limitMsg);
      return;
    }
    if (!isPro) recordAtsCheck();
    lastAtsProfile.current = profile;
    setStep(3);
  }

  function acceptWarningResume() {
    if (!pendingParsed) return;
    setProfile(pendingParsed);
    onProfileChange(pendingParsed);
    setPendingParsed(null);
    setJustUploaded(true);
    setStep(2);
  }

  function handleUseSample() {
    setParseError('');
    // Intentionally slightly imperfect sample resume so Step 3 shows rich improvement feedback too!
    const sample: UserProfile = {
      ...DEMO_PROFILE,
      portfolio: '',
      resumeFileName: 'sample-btech-resume.pdf',
      summary: '3rd year B.Tech CSE student looking for software engineering internships.',
      resumeText:
        'Aarav Sharma | B.Tech Computer Science (2027) | CGPA: 8.82 | Worked on web apps using React, TypeScript, Node.js, SQL, and Git.',
      skills: ['React', 'TypeScript', 'Node.js', 'SQL', 'Git', 'REST APIs'],
      customAnswers: {
        ...DEMO_PROFILE.customAnswers,
        proudProject: 'Worked on a student job tracker web app.',
      },
    };
    setProfile(sample);
    onProfileChange(sample);
    setJustUploaded(true);
    setStep(2);
  }

  function addSkill() {
    const clean = skillInput.trim();
    if (!clean || profile.skills.includes(clean)) return;
    updateField('skills', [...profile.skills, clean]);
    setSkillInput('');
  }

  const hasRealResume =
    justUploaded || (Boolean(profile.resumeFileName) && profile.resumeFileName !== 'sample-resume.txt');
  const activeStep: 1 | 2 | 3 | 4 = hasRealResume ? step : 1;
  useEffect(() => {
    if (activeStep === previousStep.current) return;
    previousStep.current = activeStep;
    stepHeading.current?.focus({ preventScroll: true });
    stepHeading.current?.scrollIntoView({ block: 'nearest' });
  }, [activeStep]);

  const feed = useLiveJobs(activeStep === 4, profile.skills);
  const rankedJobs = feed.jobs.filter((job) => job.isIndia);
  const visibleJobs = rankedJobs.slice(0, isPro ? 6 : FREE_LIMITS.maxCompanies);
  const lockedCount = isPro ? 0 : rankedJobs.length - visibleJobs.length;
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (audit.score / 100) * circ;
  const scoreColor =
    audit.score >= 80 ? '#10b981' : audit.score >= 60 ? '#0071e3' : '#f59e0b';

  const inputCls =
    'w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:border-[#0071e3] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 transition';

  return (
    <section id="get-started" tabIndex={-1} aria-label="Resume setup" className="scroll-mt-16 bg-slate-50 px-4 py-12 focus:outline-none sm:px-8 sm:py-20">
      <div className="mx-auto max-w-[960px]">
        <ol aria-label="Resume setup steps" className="mb-5 grid grid-cols-2 gap-2 sm:mb-6 sm:grid-cols-4">
          {STEP_META.map((item) => {
            const active = activeStep === item.id;
            const unlocked = item.id === 1 || hasRealResume;
            return (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  disabled={!unlocked}
                  onClick={() => item.id === 3 && activeStep !== 3 ? goToAtsStep() : setStep(item.id)}
                  className={`flex min-h-11 w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:px-3 sm:text-sm ${active ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-700 disabled:text-slate-500'}`}
                >
                  <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs ${active ? 'bg-blue-700 text-white' : 'bg-slate-100'}`}>{item.id}</span>
                  {item.label}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="k-panel overflow-hidden p-4 sm:p-8">
          {/* STEP 1: Upload Resume */}
          {activeStep === 1 && (
            <div className="animate-fade-up text-center">
              <h2 ref={stepHeading} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight text-slate-950 focus:outline-none sm:text-4xl">
                Upload your resume
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Add a PDF or text file. You can review and edit the details we extract before opening your dashboard.
              </p>
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const file = event.dataTransfer.files[0];
                  if (file && !parsing) void handleFile(file);
                }}
                className="mx-auto mt-6 flex max-w-[560px] flex-col items-center rounded-2xl border border-dashed border-blue-300 bg-blue-50/60 px-4 py-7 sm:py-9"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt,.md"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleFile(file);
                    event.target.value = '';
                  }}
                />
                <span className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-white text-blue-700">
                  {parsing ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <FileUp className="h-5 w-5" aria-hidden="true" />}
                </span>
                <button type="button" onClick={() => fileRef.current?.click()} disabled={parsing} className="k-primary">
                  {parsing ? 'Reading resume…' : 'Choose a resume'}
                </button>
                <p className="mt-2 text-xs text-slate-600">PDF, TXT, or Markdown. You can also drop a file here.</p>
                <p className="mt-2 text-xs font-medium text-slate-600" role="status">
                  {parsing ? 'Reading your resume in this browser.' : isPro
                    ? 'Unlimited uploads with Pro preview'
                    : `${Math.max(0, FREE_LIMITS.maxResumeUploadsPerDay - usage.resumeUploads)} of ${FREE_LIMITS.maxResumeUploadsPerDay} free uploads left today`}
                </p>
              </div>

              {parseError && (
                <div role="alert" className="mx-auto mt-4 max-w-[560px] animate-pop-in rounded-2xl border-2 border-red-300 bg-red-50 px-4 py-3 text-left text-red-700">
                  <p className="text-[13.5px] font-bold text-red-700">Could not read this resume</p>
                  <p className="mt-0.5 text-[12.5px] text-red-600">{parseError}</p>
                </div>
              )}

              {validation && (
                <div
                  className={`mx-auto mt-5 max-w-[560px] animate-pop-in rounded-2xl border p-5 text-left ${
                    validation.status === 'valid'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : validation.status === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-2 border-red-300 bg-red-50 text-red-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {validation.status === 'valid' ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            validation.status === 'warning' ? 'text-amber-600' : 'text-red-600'
                          }`}
                        />
                      )}
                      <div>
                        {validation.status === 'rejected' && (
                          <p className="text-[12px] font-bold uppercase tracking-wide text-red-600">
                            Could not read this resume
                          </p>
                        )}
                        <p className="font-display text-[14.5px] font-bold">{validation.title}</p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed opacity-90">{validation.reason}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 font-mono text-[11px] font-semibold">
                      {validation.confidence}%
                    </span>
                  </div>

                  {validation.issues.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-black/[0.06] pt-3 text-[12px]">
                      {validation.issues.map((issue) => (
                        <li key={issue}>• {issue}</li>
                      ))}
                    </ul>
                  )}

                  {validation.status === 'rejected' && (
                    <button
                      type="button"
                      onClick={() => {
                        setValidation(null);
                        fileRef.current?.click();
                      }}
                      className="mt-4 rounded-full bg-[#1d1d1f] px-4 py-2 text-[12px] font-semibold text-white hover:bg-black/80"
                    >
                      Upload Valid Resume PDF
                    </button>
                  )}

                  {validation.status === 'warning' && pendingParsed && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={acceptWarningResume}
                        className="rounded-full bg-[#1d1d1f] px-4 py-2 text-[12px] font-semibold text-white hover:bg-black/80"
                      >
                        Continue Anyway
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setValidation(null);
                          setPendingParsed(null);
                          fileRef.current?.click();
                        }}
                        className="rounded-full border border-black/15 bg-white px-4 py-2 text-[12px] font-medium text-[#1d1d1f]"
                      >
                        Upload Different File
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(!profile.resumeFileName || profile.resumeFileName === 'sample-btech-resume.pdf') && (
                <div className="mt-5">
                  <button type="button" onClick={handleUseSample} className="k-secondary" disabled={parsing}>
                    Try a sample resume
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Fetch User Details */}
          {activeStep === 2 && (
            <div className="animate-fade-up">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h2 ref={stepHeading} tabIndex={-1} className="scroll-mt-20 focus:outline-none mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
                    Review your profile
                  </h2>
                  <p className="mt-1 text-[14.5px] text-[#6e6e73]">
                    {profile.resumeFileName ? `Parsed from "${profile.resumeFileName}". ` : ''}Fix or add anything before we score your resume.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Re-upload
                </button>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">Full Name</label>
                  <input className={inputCls} value={profile.fullName} onChange={(e) => updateField('fullName', e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">Email Address</label>
                  <input className={inputCls} value={profile.email} onChange={(e) => updateField('email', e.target.value)} placeholder="you@college.edu" />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">Phone Number</label>
                  <input className={inputCls} value={profile.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">College / University</label>
                  <input className={inputCls} value={profile.college} onChange={(e) => updateField('college', e.target.value)} placeholder="University name" />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">Degree &amp; Branch</label>
                  <input className={inputCls} value={profile.degree} onChange={(e) => updateField('degree', e.target.value)} placeholder="B.Tech" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">Grad Year</label>
                    <input className={inputCls} value={profile.graduationYear} onChange={(e) => updateField('graduationYear', e.target.value)} placeholder="2027" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">CGPA</label>
                    <input className={inputCls} value={profile.cgpa} onChange={(e) => updateField('cgpa', e.target.value)} placeholder="8.5" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">GitHub URL</label>
                  <input className={inputCls} value={profile.github} onChange={(e) => updateField('github', e.target.value)} placeholder="https://github.com/..." />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-semibold text-[#424245]">LinkedIn URL</label>
                  <input className={inputCls} value={profile.linkedin} onChange={(e) => updateField('linkedin', e.target.value)} placeholder="https://linkedin.com/in/..." />
                </div>
              </div>

              {/* Extracted skills */}
              <div className="mt-6 rounded-2xl bg-[#f5f5f7] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold text-[#1d1d1f]">
                    Detected Skills ({profile.skills.length})
                  </p>
                  <div className="flex gap-2">
                    <input
                      className="rounded-full border border-black/10 bg-white px-3.5 py-1 text-[12px] focus:border-[#0071e3] focus:outline-none"
                      placeholder="Add skill + Enter"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                    />
                    <button type="button" onClick={addSkill} className="rounded-full bg-[#1d1d1f] px-3.5 py-1 text-[11.5px] font-semibold text-white">
                      Add
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-medium text-[#1d1d1f] shadow-sm"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => updateField('skills', profile.skills.filter((s) => s !== skill))}
                        className="text-[#86868b] hover:text-[#1d1d1f]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {profile.skills.length === 0 && (
                    <span className="text-[12px] text-[#86868b]">Add your top skills (e.g. React, Java, Python, SQL).</span>
                  )}
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5">
                <button type="button" onClick={() => setStep(1)} className="k-secondary">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
                </button>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={goToAtsStep} className="k-secondary">Check my ATS score</button>
                  <button type="button" onClick={onFinishToDashboard} className="k-primary">
                    Open dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: ATS Score & Actionable Feedback */}
          {activeStep === 3 && (
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 font-display text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0071e3]">
                Optional resume check
              </div>
              <h2 ref={stepHeading} tabIndex={-1} className="scroll-mt-20 focus:outline-none mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
                Your ATS readiness score
              </h2>

              <div className="mt-6 grid gap-6 rounded-3xl bg-[#f5f5f7] p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
                <div className="relative mx-auto flex h-36 w-36 items-center justify-center sm:mx-0">
                  <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
                    <circle cx="66" cy="66" r={radius} fill="none" stroke="#e4e4e7" strokeWidth="10" />
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke={scoreColor}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                      style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="font-display text-[32px] font-bold leading-none tracking-[-0.04em] text-[#1d1d1f]">
                      {audit.score}
                    </span>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#6e6e73]">/ 100</p>
                  </div>
                </div>

                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                      audit.score >= 80
                        ? 'bg-emerald-100 text-emerald-800'
                        : audit.score >= 60
                        ? 'bg-blue-100 text-[#0071e3]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    {audit.grade}
                  </span>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#424245]">
                    {audit.score >= 82
                      ? 'Your resume clears most real ATS filters! Fine-tune the points below to push closer to 95+.'
                      : audit.score >= 60
                      ? 'Solid foundation — similar to typical Jobscan / Resume Worded checks. Fixing the points below will raise your shortlist rate.'
                      : 'Below typical ATS shortlist threshold. Address the high-impact points below (especially quantified impact & missing sections).'}
                  </p>

                  {/* Transparent rubric telemetry */}
                  <div className="mt-3 flex flex-wrap gap-2 text-[11.5px] font-medium text-[#424245]">
                    <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">
                      {audit.wordCount} words
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">
                      {audit.metricsCount} metrics
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 shadow-sm ${
                        audit.weakPhrasesFound.length > 0 ? 'bg-red-50 text-red-700' : 'bg-white text-emerald-700'
                      }`}
                    >
                      {audit.weakPhrasesFound.length} weak phrase{audit.weakPhrasesFound.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {/* Category bars */}
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {audit.breakdown.map((b) => (
                      <div key={b.label}>
                        <div className="mb-1 flex justify-between text-[11.5px] font-medium text-[#424245]">
                          <span>{b.label}</span>
                          <span className="font-mono text-[#6e6e73]">{b.score}/{b.max}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-[#0071e3] transition-all duration-500"
                            style={{ width: `${(b.score / b.max) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actionable Feedback BELOW ATS Score */}
              {audit.improvements.length > 0 && (
                <div className="mt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
                      Points to improve ({audit.improvements.length})
                    </h3>
                    <span className="text-[12px] font-medium text-[#6e6e73]">
                      Free instant audit
                    </span>
                  </div>
                  <div className="mt-4 divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-white">
                    {audit.improvements.map((item) => (
                      <div key={item.id} className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                item.severity === 'high' ? 'bg-red-500' : 'bg-[#0071e3]'
                              }`}
                            />
                            <p className="font-display text-[15px] font-bold tracking-[-0.015em] text-[#1d1d1f]">
                              {item.title}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              item.severity === 'high'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-[#f5f5f7] text-[#6e6e73]'
                            }`}
                          >
                            {item.severity === 'high' ? 'High impact' : item.category}
                          </span>
                        </div>

                        <p className="mt-2.5 pl-[18px] text-[13.5px] leading-[1.6] text-[#6e6e73]">
                          <strong className="font-semibold text-[#1d1d1f]">Remark: </strong>
                          {item.remark}
                        </p>

                        <div className="mt-2.5 ml-[18px] border-l-2 border-[#0071e3]/40 pl-3.5 text-[13.5px] leading-[1.6] text-[#1d1d1f]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0071e3]">
                            <Lightbulb className="h-3.5 w-3.5" />
                            Solution:
                          </span>{' '}
                          {item.solution}
                        </div>

                        {item.example && (
                          <div className="relative mt-3 ml-[18px] overflow-hidden rounded-xl bg-[#f5f5f7] p-3.5 text-[12px] leading-relaxed text-[#1d1d1f]">
                            {isPro ? (
                              <>
                                <pre className="whitespace-pre-wrap pr-20 font-mono">{item.example}</pre>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await navigator.clipboard.writeText(item.example!);
                                    setCopiedId(item.id);
                                    setTimeout(() => setCopiedId(''), 1500);
                                  }}
                                  className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-sans text-[11px] font-medium text-[#1d1d1f] shadow-sm transition hover:bg-[#fbfbfd]"
                                >
                                  {copiedId === item.id ? (
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3 w-3 text-[#6e6e73]" />
                                  )}
                                  {copiedId === item.id ? 'Copied' : 'Copy'}
                                </button>
                              </>
                            ) : (
                              <>
                                <pre
                                  aria-hidden="true"
                                  className="pointer-events-none select-none whitespace-pre-wrap font-mono blur-[5px]"
                                >
                                  {item.example}
                                </pre>
                                <div className="absolute inset-0 flex items-center justify-center bg-[#f5f5f7]/45 backdrop-blur-[1px]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenPro(
                                        'Upgrade to ₹99/mo or ₹149/2 mo to unlock ready-to-copy ATS examples and rewrites.'
                                      )
                                    }
                                    className="rounded-full bg-[#1d1d1f] px-3.5 py-1.5 font-sans text-[11px] font-semibold text-white shadow-sm transition hover:bg-black/80"
                                  >
                                    Unlock Example · ₹99/mo
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {audit.strengths.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {audit.strengths.map((str) => (
                    <span key={str} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {str}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-5 py-2.5 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="btn-sheen inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_6px_20px_rgba(0,113,227,0.28)] transition hover:bg-[#0077ed]"
                >
                  See Matched Jobs
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Matched Jobs According to Resume */}
          {activeStep === 4 && (
            <div className="animate-fade-up">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-display text-[11.5px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                    Step 4 of 4 · Personalized Matches
                  </div>
                  <h2 ref={stepHeading} tabIndex={-1} className="scroll-mt-20 focus:outline-none mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
                    Top jobs matching your resume
                  </h2>
                  <p className="mt-1 text-[14.5px] text-[#6e6e73]">
                    Live internships and early-career roles in India, ranked by your resume skills.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onFinishToDashboard}
                  className="btn-sheen inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-black/85"
                >
                  Go to My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6">
                <LiveJobsStatus {...feed} empty={rankedJobs.length === 0} region="in India" />
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {visibleJobs.map((job) => (
                  <LiveJobCard key={job.id} job={job} isApplied={appliedJobUrls.has(job.applyUrl)} onTrack={onApplyJob} />
                ))}

                {lockedCount > 0 && (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-6 text-center">
                    <p className="font-display text-[17px] font-bold text-[#1d1d1f]">
                      +{lockedCount} more openings
                    </p>
                    <p className="mt-1.5 max-w-[260px] text-[12.5px] leading-relaxed text-[#6e6e73]">
                      The free plan shows up to {FREE_LIMITS.maxCompanies} openings at a time. Upgrade to ₹99/mo or ₹149/2 mo to unlock every match.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPro(`Free plan shows top ${FREE_LIMITS.maxCompanies} openings. Subscribe to ₹99/mo or ₹149/2 mo to unlock all ${rankedJobs.length} openings.`)}
                      className="btn-sheen mt-4 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0077ed]"
                    >
                      Unlock all openings
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#1d1d1f] p-6 text-white sm:flex-row">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#60a5fa]">
                    <Sparkles className="h-3.5 w-3.5" />
                    All Set
                  </p>
                  <p className="mt-1 font-display text-[19px] font-bold">
                    Your Karyaply dashboard is ready.
                  </p>
                  <p className="text-[13px] text-white/70">
                    Next time you visit, you’ll land directly inside your personal dashboard.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onFinishToDashboard}
                  className="btn-sheen inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-[13.5px] font-semibold text-white hover:bg-[#0077ed]"
                >
                  Open My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
