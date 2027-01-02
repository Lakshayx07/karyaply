import { useMemo, useRef, useState } from 'react';
import { FileText, FileUp, Plus, X } from 'lucide-react';
import { auditResumeText } from '../../lib/resumeAudit';
import { extractResumeFileText, parseResumeIntoProfile } from '../../lib/resumeParser';
import { validateFileMeta, validateResumeText } from '../../lib/resumeValidator';
import { canCheckAts, canUploadResume, isProPlan, recordAtsCheck, recordResumeUpload, type PlanTier } from '../../lib/usageLimits';
import type { UserProfile } from '../../types/app';
import ResumeAuditPanel from '../ResumeAuditPanel';

interface Props {
  profile: UserProfile;
  planTier: PlanTier;
  onSave: (next: UserProfile) => Promise<void>;
  onOpenPro: (message?: string) => void;
}

const CORE_FIELDS = [
  ['fullName', 'Full name'], ['email', 'Email address'], ['phone', 'Phone number'],
  ['college', 'College or university'], ['degree', 'Degree'], ['branch', 'Branch or major'],
  ['graduationYear', 'Graduation year'], ['cgpa', 'CGPA'],
] as const;

const OPTIONAL_FIELDS = [
  ['city', 'City'], ['country', 'Country'], ['linkedin', 'LinkedIn URL'], ['github', 'GitHub URL'],
  ['portfolio', 'Portfolio URL'], ['workAuthorization', 'Work authorization'], ['needsSponsorship', 'Sponsorship'],
  ['noticePeriod', 'Notice period'], ['expectedCtc', 'Expected compensation'],
] as const;

const INPUT = 'mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:text-sm';

export default function ResumeView({ profile, planTier, onSave, onOpenPro }: Props) {
  const [draft, setDraft] = useState(profile);
  const [skillInput, setSkillInput] = useState('');
  const [busy, setBusy] = useState<'upload' | 'save' | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const [auditText, setAuditText] = useState<string>();
  const [showAudit, setShowAudit] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const isPro = isProPlan(planTier);
  const audit = useMemo(() => auditResumeText(auditText ?? ''), [auditText]);
  const dirty = draft !== profile;

  async function loadFile(file: File) {
    if (busy) return;
    if (!canUploadResume(planTier)) {
      onOpenPro('You’ve used your free resume uploads for today.');
      return;
    }
    const invalidFile = validateFileMeta(file);
    if (invalidFile) {
      setNotice({ message: invalidFile, error: true });
      return;
    }
    setBusy('upload');
    setNotice(undefined);
    try {
      const text = await extractResumeFileText(file);
      const check = validateResumeText(file.name, text);
      if (check.status === 'rejected') {
        setNotice({ message: check.reason, error: true });
        return;
      }
      const parsed = parseResumeIntoProfile(text, { ...draft, skills: [] }, file.name);
      setDraft({ ...parsed, skills: parsed.skills.length ? parsed.skills : draft.skills });
      if (!isPro) recordResumeUpload();
      setShowAudit(false);
      setNotice({ message: check.status === 'warning' ? check.reason : 'Resume read. Review the details and save your profile.' });
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : 'Could not read the resume.', error: true });
    } finally {
      setBusy(null);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy('save');
    try {
      await onSave(draft);
      setNotice({ message: 'Profile saved. Matched Jobs will use your latest skills.' });
    } catch {
      setNotice({ message: 'Could not save your profile in this browser. Try again.', error: true });
    } finally {
      setBusy(null);
    }
  }

  function openAudit() {
    const text = draft.resumeText?.trim();
    if (!text) return;
    if (text !== auditText) {
      if (!canCheckAts(planTier)) {
        onOpenPro('You’ve used your free resume checks for today.');
        return;
      }
      if (!isPro) recordAtsCheck();
      setAuditText(text);
    }
    setShowAudit(true);
  }

  function addSkill(event: React.FormEvent) {
    event.preventDefault();
    const value = skillInput.trim();
    if (!value) return;
    setDraft((previous) => previous.skills.some((skill) => skill.toLowerCase() === value.toLowerCase())
      ? previous
      : { ...previous, skills: [...previous.skills, value] });
    setSkillInput('');
  }

  function renderFields(fields: typeof CORE_FIELDS | typeof OPTIONAL_FIELDS) {
    return fields.map(([key, label]) => (
      <label key={key} className="min-w-0 text-sm font-medium text-slate-800">
        {label}
        <input
          type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
          value={draft[key] ?? ''}
          onChange={(event) => {
            const value = event.target.value;
            setDraft((previous) => {
              if (key !== 'fullName') return { ...previous, [key]: value };
              const [firstName = '', ...surname] = value.trim().split(/\s+/);
              return { ...previous, fullName: value, firstName, lastName: surname.join(' ') };
            });
          }}
          className={INPUT}
        />
      </label>
    ));
  }

  if (showAudit) {
    return (
      <div className="space-y-4">
        <button type="button" className="k-secondary" onClick={() => setShowAudit(false)}>Back to resume</button>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Resume feedback</h1>
        <ResumeAuditPanel audit={audit} isPro={isPro} sampleResume={draft.resumeFileName === 'sample-btech-resume.pdf'} onOpenPro={onOpenPro} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Resume</h1>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">Manage the details used for job matching and autofill.</p>
      </header>

      <section aria-label="Resume file" className="k-panel flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void loadFile(file);
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileText className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold text-slate-950">{draft.resumeFileName || 'No resume uploaded'}</p>
            <p className="text-xs text-slate-600">PDF, TXT, or MD · 10 MB max</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".pdf,.txt,.md" hidden onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void loadFile(file);
          }} />
          <button type="button" className={draft.resumeFileName ? 'k-secondary' : 'k-primary'} disabled={Boolean(busy)} onClick={() => fileRef.current?.click()}>
            <FileUp className="h-4 w-4" aria-hidden="true" /> {busy === 'upload' ? 'Reading resume…' : draft.resumeFileName ? 'Replace resume' : 'Upload resume'}
          </button>
          {draft.resumeText?.trim() && (
            <button type="button" disabled={Boolean(busy)} className="k-secondary" onClick={openAudit}>Check resume</button>
          )}
        </div>
      </section>

      {notice && (
        <p role={notice.error ? 'alert' : 'status'} className={`rounded-lg px-4 py-3 text-sm ${notice.error ? 'bg-rose-50 text-rose-900' : 'bg-blue-50 text-blue-900'}`}>
          {notice.message}
        </p>
      )}

      <form id="dashboard-resume-form" onSubmit={save} className="k-panel p-4 sm:p-5">
        <fieldset disabled={Boolean(busy)} className="min-w-0">
          <legend className="font-display text-base font-bold text-slate-950">Profile details</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{renderFields(CORE_FIELDS)}</div>
          <details className="mt-4 border-t border-slate-200 pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">Links and optional details</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{renderFields(OPTIONAL_FIELDS)}</div>
            <label className="mt-3 block text-sm font-medium text-slate-800">
              Summary
              <textarea className={INPUT} value={draft.summary} rows={2} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-800">
              Highlighted project
              <textarea className={INPUT} value={draft.customAnswers.proudProject} rows={2}
                onChange={(event) => setDraft({ ...draft, customAnswers: { ...draft.customAnswers, proudProject: event.target.value } })} />
            </label>
          </details>
        </fieldset>
      </form>

      <section aria-label="Skills" className="k-panel p-4 sm:p-5">
        <h2 className="font-display text-base font-bold text-slate-950">Skills</h2>
        {draft.skills.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {draft.skills.map((skill) => (
              <li key={skill} className="flex max-w-full items-center rounded-lg bg-slate-100 pl-3 text-sm text-slate-800">
                <span className="break-all">{skill}</span>
                <button type="button" disabled={Boolean(busy)} aria-label={`Remove ${skill}`}
                  onClick={() => setDraft((previous) => ({ ...previous, skills: previous.skills.filter((value) => skill !== value) }))}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-slate-200">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={addSkill} className="mt-3 flex max-w-sm items-end gap-2">
          <input aria-label="Skill to add" className={INPUT} placeholder="e.g. Python" value={skillInput} disabled={Boolean(busy)} onChange={(event) => setSkillInput(event.target.value)} />
          <button type="submit" disabled={!skillInput.trim() || Boolean(busy)} className="k-secondary shrink-0 disabled:opacity-60">
            <Plus className="h-4 w-4" aria-hidden="true" /> Add skill
          </button>
        </form>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{dirty ? 'You have unsaved changes.' : 'Profile saved in this browser.'}</p>
        <button type="submit" form="dashboard-resume-form" disabled={!dirty || Boolean(busy)} className="k-primary">
          {busy === 'save' ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </div>
  );
}
