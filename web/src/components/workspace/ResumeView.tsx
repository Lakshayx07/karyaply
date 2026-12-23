import { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, Loader2, Save, X } from 'lucide-react';
import { extractResumeFileText, parseResumeIntoProfile } from '../../lib/resumeParser';
import { validateFileMeta, validateResumeText } from '../../lib/resumeValidator';
import {
  FREE_LIMITS,
  canUploadResume,
  getDailyUsage,
  isProPlan,
  recordResumeUpload,
  type PlanTier,
} from '../../lib/usageLimits';
import { EMPTY_PROFILE, type UserProfile } from '../../types/app';

interface Props {
  profile: UserProfile;
  planTier: PlanTier;
  onSave: (next: UserProfile) => Promise<void>;
  onOpenPro: (message?: string) => void;
}

export default function ResumeView({ profile, planTier, onSave, onOpenPro }: Props) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [skillInput, setSkillInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'ok' | 'error'>('ok');
  const fileRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'fullName' && typeof value === 'string') {
        const parts = value.trim().split(/\s+/);
        next.firstName = parts[0] || '';
        next.lastName = parts.slice(1).join(' ');
      }
      return next;
    });
  }

  const isPro = isProPlan(planTier);
  const usage = getDailyUsage();

  async function handleFile(file: File) {
    setNotice('');
    if (!canUploadResume(planTier)) {
      const msg = `Daily limit exceeded (${FREE_LIMITS.maxResumeUploadsPerDay}/${FREE_LIMITS.maxResumeUploadsPerDay} resume uploads used today). Subscribe to ₹99/mo or ₹149/2 mo for unlimited uploads.`;
      setNoticeTone('error');
      setNotice(msg);
      onOpenPro(msg);
      return;
    }

    const metaError = validateFileMeta(file);
    if (metaError) {
      setNoticeTone('error');
      setNotice(metaError);
      return;
    }

    setParsing(true);
    try {
      const text = await extractResumeFileText(file);
      const check = validateResumeText(file.name, text);
      if (check.status === 'rejected') {
        setNoticeTone('error');
        setNotice(`${check.title}: ${check.reason}`);
        return;
      }

      if (!isPro) recordResumeUpload();
      const parsed = parseResumeIntoProfile(text, { ...EMPTY_PROFILE, customAnswers: { ...EMPTY_PROFILE.customAnswers } }, file.name);
      setDraft(parsed);
      await onSave(parsed);
      setNoticeTone('ok');
      setNotice(
        check.status === 'warning'
          ? `Uploaded "${file.name}" with warnings (${check.issues[0] || 'verify fields below'}).`
          : `Verified & parsed "${file.name}" — detected ${parsed.skills.length} skills locally.`
      );
    } catch (err) {
      setNoticeTone('error');
      setNotice(err instanceof Error ? err.message : 'Unable to parse resume.');
    } finally {
      setParsing(false);
    }
  }

  function addSkill() {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!draft.skills.includes(clean)) update('skills', [...draft.skills, clean]);
    setSkillInput('');
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
      setNoticeTone('ok');
      setNotice('Profile saved and ready for ATS analysis & extension sync.');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:border-[#0071e3] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 transition';

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
            Resume Studio
          </p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
            Your master profile.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#6e6e73]">
            Upload once — powers your ATS score, AI answers, and the Chrome autofill extension.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-sheen inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.24)] transition hover:bg-[#0077ed]"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile
        </button>
      </div>

      {/* Upload Dropzone */}
      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className="card-lift flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-8 text-center transition hover:bg-[#0071e3]/[0.06]"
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
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0071e3] shadow-sm">
          {parsing ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileUp className="h-5 w-5" />}
        </span>
        <p className="mt-3 font-display text-[16px] font-bold text-[#1d1d1f]">
          {parsing ? 'Parsing your resume…' : 'Drop your PDF or TXT resume here'}
        </p>
        <p className="mt-1 text-[12.5px] text-[#6e6e73]">
          {isPro
            ? `${draft.resumeFileName ? `Current: ${draft.resumeFileName} · ` : ''}Unlimited uploads (Pro)`
            : `${Math.max(0, FREE_LIMITS.maxResumeUploadsPerDay - usage.resumeUploads)}/${FREE_LIMITS.maxResumeUploadsPerDay} free uploads left today`}
        </p>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[13px] font-medium ${
            noticeTone === 'error'
              ? 'border-2 border-red-300 bg-red-50 text-red-700'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {noticeTone === 'error' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            {noticeTone === 'error' && (
              <p className="text-[12.5px] font-bold text-red-700">Note: Upload correct file</p>
            )}
            <p className={noticeTone === 'error' ? 'text-[12.5px] text-red-600' : ''}>{notice}</p>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
          <h2 className="font-display text-[17px] font-bold text-[#1d1d1f]">Personal &amp; Links</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={`${inputCls} sm:col-span-2`} placeholder="Full Name" value={draft.fullName} onChange={(e) => update('fullName', e.target.value)} />
            <input className={inputCls} placeholder="Email" value={draft.email} onChange={(e) => update('email', e.target.value)} />
            <input className={inputCls} placeholder="Phone (+91...)" value={draft.phone} onChange={(e) => update('phone', e.target.value)} />
            <input className={inputCls} placeholder="City" value={draft.city} onChange={(e) => update('city', e.target.value)} />
            <input className={inputCls} placeholder="Country" value={draft.country} onChange={(e) => update('country', e.target.value)} />
            <input className={`${inputCls} sm:col-span-2`} placeholder="LinkedIn URL" value={draft.linkedin} onChange={(e) => update('linkedin', e.target.value)} />
            <input className={inputCls} placeholder="GitHub URL" value={draft.github} onChange={(e) => update('github', e.target.value)} />
            <input className={inputCls} placeholder="Portfolio URL" value={draft.portfolio} onChange={(e) => update('portfolio', e.target.value)} />
          </div>
        </div>

        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
          <h2 className="font-display text-[17px] font-bold text-[#1d1d1f]">Education &amp; Preferences</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={`${inputCls} sm:col-span-2`} placeholder="College / University" value={draft.college} onChange={(e) => update('college', e.target.value)} />
            <input className={inputCls} placeholder="Degree (B.Tech)" value={draft.degree} onChange={(e) => update('degree', e.target.value)} />
            <input className={inputCls} placeholder="Branch (CSE)" value={draft.branch} onChange={(e) => update('branch', e.target.value)} />
            <input className={inputCls} placeholder="Graduation Year" value={draft.graduationYear} onChange={(e) => update('graduationYear', e.target.value)} />
            <input className={inputCls} placeholder="CGPA" value={draft.cgpa} onChange={(e) => update('cgpa', e.target.value)} />
            <input className={inputCls} placeholder="Work Auth (Yes/No)" value={draft.workAuthorization} onChange={(e) => update('workAuthorization', e.target.value)} />
            <input className={inputCls} placeholder="Needs Sponsorship (No/Yes)" value={draft.needsSponsorship} onChange={(e) => update('needsSponsorship', e.target.value)} />
            <input className={inputCls} placeholder="Notice Period" value={draft.noticePeriod} onChange={(e) => update('noticePeriod', e.target.value)} />
            <input className={inputCls} placeholder="Expected Stipend / CTC" value={draft.expectedCtc} onChange={(e) => update('expectedCtc', e.target.value)} />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <h2 className="font-display text-[17px] font-bold text-[#1d1d1f]">Skills ({draft.skills.length})</h2>
          <div className="flex gap-2">
            <input
              className="rounded-full border border-black/10 bg-[#fbfbfd] px-4 py-1.5 text-[12.5px] focus:border-[#0071e3] focus:outline-none"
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
            <button type="button" onClick={addSkill} className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-[12px] font-semibold text-white">
              Add
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f]"
            >
              {skill}
              <button
                type="button"
                onClick={() => update('skills', draft.skills.filter((s) => s !== skill))}
                className="text-[#86868b] hover:text-[#1d1d1f]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-3">
        <h2 className="font-display text-[17px] font-bold text-[#1d1d1f]">Summary &amp; Highlighted Project</h2>
        <textarea
          className={`${inputCls} min-h-[82px] resize-none`}
          placeholder="Short bio / summary"
          value={draft.summary}
          onChange={(e) => update('summary', e.target.value)}
        />
        <textarea
          className={`${inputCls} min-h-[70px] resize-none`}
          placeholder="1–2 lines about your strongest project (used by AI Answer Studio)"
          value={draft.customAnswers.proudProject}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              customAnswers: { ...prev.customAnswers, proudProject: e.target.value },
            }))
          }
        />
      </div>
    </div>
  );
}
