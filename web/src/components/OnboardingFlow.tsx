import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileUp,
  Lightbulb,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { rankJobsForSkills, type RankedJob } from '../data/jobsCatalog';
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
  appliedJobKeys: Set<string>;
  onProfileChange: (profile: UserProfile) => void;
  onApplyJob: (job: RankedJob) => void;
  onFinishToDashboard: () => void;
  onOpenPro: (message?: string) => void;
}

const STEP_META = [
  { id: 1, label: 'Upload Resume' },
  { id: 2, label: 'Fetch Details' },
  { id: 3, label: 'ATS Score & Feedback' },
  { id: 4, label: 'Matched Jobs' },
] as const;

export default function OnboardingFlow({
  initialProfile,
  planTier,
  appliedJobKeys,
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

  const audit = useMemo(() => auditResumeProfile(profile), [profile]);
  const rankedJobs = useMemo(() => rankJobsForSkills(profile.skills), [profile.skills]);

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
  const visibleJobs = isPro ? rankedJobs.slice(0, 6) : rankedJobs.slice(0, FREE_LIMITS.maxCompanies);
  const lockedCount = isPro ? 0 : Math.max(0, rankedJobs.length - FREE_LIMITS.maxCompanies);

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
    if (!canCheckAts(planTier)) {
      const limitMsg = `Daily ATS check limit exceeded (${FREE_LIMITS.maxAtsChecksPerDay}/${FREE_LIMITS.maxAtsChecksPerDay} checks used today). Subscribe to ₹99/mo or ₹149/2 mo for unlimited ATS checks.`;
      onOpenPro(limitMsg);
      return;
    }
    if (!isPro) recordAtsCheck();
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
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (audit.score / 100) * circ;
  const scoreColor =
    audit.score >= 80 ? '#10b981' : audit.score >= 60 ? '#0071e3' : '#f59e0b';

  const inputCls =
    'w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:border-[#0071e3] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 transition';

  return (
    <section id="get-started" className="scroll-mt-14 bg-[#f5f5f7] px-5 py-20 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-[960px]">
        {/* Minimal Horizontal Stepper */}
        <div className="mx-auto mb-10 flex max-w-[680px] items-center justify-between">
          {STEP_META.map((s, idx) => {
            const active = activeStep === s.id;
            const done = activeStep > s.id;
            const unlocked = s.id === 1 || hasRealResume;
            return (
              <div key={s.id} className="flex flex-1 items-center last:flex-none">
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && setStep(s.id as 1 | 2 | 3 | 4)}
                  className="group flex flex-col items-center gap-1.5 disabled:cursor-not-allowed sm:flex-row sm:gap-2"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11.5px] font-bold transition ${
                      active
                        ? 'bg-[#0071e3] text-white shadow-[0_4px_14px_rgba(0,113,227,0.32)]'
                        : done
                        ? 'bg-[#0071e3]/12 text-[#0071e3]'
                        : 'bg-black/[0.06] text-[#86868b]'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                  </span>
                  <span
                    className={`hidden whitespace-nowrap text-[12px] font-semibold transition sm:inline ${
                      active ? 'text-[#1d1d1f]' : done ? 'text-[#0071e3]' : 'text-[#86868b]'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
                {idx < STEP_META.length - 1 && (
                  <div
                    className={`mx-2 h-[1.5px] flex-1 rounded-full transition-colors sm:mx-3 ${
                      done ? 'bg-[#0071e3]/50' : 'bg-black/[0.08]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Main Card */}
        <div className="surface-elevated overflow-hidden rounded-[28px] border border-black/[0.05] bg-white p-6 sm:p-10">
          {/* STEP 1: Upload Resume */}
          {activeStep === 1 && (
            <div className="animate-fade-up text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3.5 py-1 font-display text-[12px] font-bold uppercase tracking-[0.08em] text-[#0071e3]">
                Step 1 of 4
              </div>
              <h2 className="mt-4 font-display text-[30px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[40px]">
                Upload your resume
              </h2>
              <p className="mx-auto mt-2 max-w-[480px] text-[15px] text-[#6e6e73]">
                We parse your PDF or TXT right inside your browser — fetch your details, check your ATS score, and match live internships in seconds.
              </p>

              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
                className="card-lift mx-auto mt-8 flex max-w-[560px] cursor-pointer flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] px-6 py-12 transition hover:border-[#0071e3]/60 hover:bg-[#0071e3]/[0.06]"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = '';
                  }}
                />
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0071e3] shadow-[0_8px_24px_rgba(0,113,227,0.16)]">
                  {parsing ? <Loader2 className="h-6 w-6 animate-spin" /> : <FileUp className="h-6 w-6" />}
                </span>
                <p className="mt-4 font-display text-[17px] font-bold text-[#1d1d1f]">
                  {parsing ? 'Reading your resume…' : 'Drop PDF or TXT here, or click to browse'}
                </p>
                <p className="mt-1 text-[12.5px] text-[#86868b]">
                  {isPro
                    ? 'Pro Plan · Unlimited uploads today'
                    : `Free Plan · ${Math.max(0, FREE_LIMITS.maxResumeUploadsPerDay - usage.resumeUploads)}/${FREE_LIMITS.maxResumeUploadsPerDay} uploads left today`}
                </p>
              </div>

              {parseError && (
                <div className="mx-auto mt-4 max-w-[560px] animate-pop-in rounded-2xl border-2 border-red-300 bg-red-50 px-4 py-3 text-left text-red-700">
                  <p className="text-[13.5px] font-bold text-red-700">Note: Upload correct file</p>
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
                            Note: Upload correct file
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

              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[13px]">
                <button
                  type="button"
                  onClick={handleUseSample}
                  className="font-semibold text-[#0071e3] hover:underline"
                >
                  Try with a sample B.Tech resume →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Fetch User Details */}
          {activeStep === 2 && (
            <div className="animate-fade-up">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 font-display text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0071e3]">
                    Step 2 of 4 · Details Fetched
                  </div>
                  <h2 className="mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
                    Review your extracted profile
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

              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-5 py-2.5 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={goToAtsStep}
                  className="btn-sheen inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_6px_20px_rgba(0,113,227,0.28)] transition hover:bg-[#0077ed]"
                >
                  Check My ATS Score
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: ATS Score & Actionable Feedback */}
          {activeStep === 3 && (
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 font-display text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0071e3]">
                Step 3 of 4 · ATS Resume Check
              </div>
              <h2 className="mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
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
                  <h2 className="mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
                    Top jobs matching your resume
                  </h2>
                  <p className="mt-1 text-[14.5px] text-[#6e6e73]">
                    Ranked by live skill overlap with your {profile.skills.length} parsed skills. Apply directly on each company’s official careers portal.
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

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {visibleJobs.map((job) => {
                  const isApplied = appliedJobKeys.has(`${job.company.toLowerCase()}::${job.role.toLowerCase()}`);
                  const isDirect = job.applyChannel === 'direct';
                  return (
                    <div
                      key={job.id}
                      className="card-lift flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
                    >
                      <div>
                        {/* Header badge row */}
                        <div className="flex items-center justify-between gap-2 border-b border-black/[0.05] pb-3">
                          <div className="flex items-center gap-2">
                            {isDirect ? (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-emerald-800">
                                Direct Submit
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6e6e73]">
                                {job.type}
                              </span>
                            )}
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                              job.matchScore >= 70
                                ? 'bg-emerald-50 text-emerald-700'
                                : job.matchScore >= 45
                                ? 'bg-blue-50 text-[#0071e3]'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {job.matchScore}% match
                          </span>
                        </div>

                        {/* Structured key-value details */}
                        <dl className="mt-3.5 space-y-2 text-[13px]">
                          <div className="grid grid-cols-[84px_1fr] items-baseline gap-2">
                            <dt className="text-[11.5px] font-medium text-[#86868b]">Company</dt>
                            <dd className="font-semibold text-[#0071e3]">{job.company}</dd>
                          </div>
                          <div className="grid grid-cols-[84px_1fr] items-baseline gap-2">
                            <dt className="text-[11.5px] font-medium text-[#86868b]">Job</dt>
                            <dd className="font-display font-bold text-[#1d1d1f]">{job.role}</dd>
                          </div>
                          <div className="grid grid-cols-[84px_1fr] items-baseline gap-2">
                            <dt className="text-[11.5px] font-medium text-[#86868b]">Location</dt>
                            <dd className="inline-flex items-center gap-1 text-[#424245]">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#86868b]" />
                              {job.location} · {job.mode}
                            </dd>
                          </div>
                          <div className="grid grid-cols-[84px_1fr] items-baseline gap-2">
                            <dt className="text-[11.5px] font-medium text-[#86868b]">Stipend</dt>
                            <dd className="font-semibold text-[#1d1d1f]">{job.stipend}</dd>
                          </div>
                        </dl>

                        {/* Required Skills */}
                        <div className="mt-4 border-t border-black/[0.05] pt-3">
                          <div className="mb-2 flex items-center justify-between text-[11px]">
                            <span className="font-semibold uppercase tracking-wide text-[#6e6e73]">
                              Required Skills
                            </span>
                            <span className="font-mono text-[#86868b]">
                              {job.matchedSkills.length}/{job.skills.length} matched
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {job.matchedSkills.map((s) => (
                              <span key={s} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                                <Check className="h-2.5 w-2.5" />
                                {s}
                              </span>
                            ))}
                            {job.missingSkills.map((s) => (
                              <span key={s} className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-[#6e6e73]">
                                + {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-2">
                        <button
                          type="button"
                          disabled={isApplied}
                          onClick={() => onApplyJob(job)}
                          className={`btn-sheen inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-[12.5px] font-semibold transition ${
                            isApplied
                              ? 'bg-emerald-50 text-emerald-700'
                              : isDirect
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
                          }`}
                        >
                          {isApplied ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Applied
                            </>
                          ) : isDirect ? (
                            <>
                              <Send className="h-3.5 w-3.5" />
                              Direct Apply
                            </>
                          ) : (
                            <>
                              Apply Now
                              <ExternalLink className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {lockedCount > 0 && (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-6 text-center">
                    <p className="font-display text-[17px] font-bold text-[#1d1d1f]">
                      +{lockedCount} more matched companies locked
                    </p>
                    <p className="mt-1.5 max-w-[260px] text-[12.5px] leading-relaxed text-[#6e6e73]">
                      Free plan includes top 5 companies. Upgrade to ₹99/mo or ₹149/2 mo to unlock every match.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPro(`Free plan shows top ${FREE_LIMITS.maxCompanies} companies. Subscribe to ₹99/mo or ₹149/2 mo to unlock all ${rankedJobs.length} companies.`)}
                      className="btn-sheen mt-4 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0077ed]"
                    >
                      Unlock All Companies
                    </button>
                  </div>
                )}
              </div>
              <p className="mt-3 text-center text-[11.5px] text-[#86868b]">
                Tech stacks reflect publicly reported engineering stacks. Stipends marked (Est.) are indicative — verify live terms on each company’s official portal.
              </p>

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
