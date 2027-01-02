import { useId, useState, type Ref } from 'react';
import { ArrowLeft, ArrowRight, CircleAlert, Plus, X } from 'lucide-react';
import type { UserProfile } from '../types/app';

interface Props {
  profile: UserProfile;
  headingRef: Ref<HTMLHeadingElement>;
  onChange: (profile: UserProfile) => void;
  onBack: () => void;
  onCheckAts: () => void;
  onConfirm: () => void;
  confirmLabel: string;
}

interface Field {
  key: 'fullName' | 'email' | 'phone' | 'college' | 'degree' | 'branch' | 'graduationYear' | 'cgpa' | 'github' | 'linkedin';
  label: string;
  placeholder: string;
  optional?: boolean;
  type?: 'email' | 'tel' | 'url';
  inputMode?: 'numeric' | 'decimal';
  autoComplete?: string;
  validate?: (value: string) => string | undefined;
}

const CONTACT: Field[] = [
  { key: 'fullName', label: 'Full name', placeholder: 'Your full name', autoComplete: 'name' },
  {
    key: 'email', label: 'Email address', placeholder: 'you@example.com', type: 'email', autoComplete: 'email',
    validate: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : 'Check the email address.',
  },
  {
    key: 'phone', label: 'Phone number', placeholder: '+91 98765 43210', type: 'tel', autoComplete: 'tel',
    validate: (value) => /^\+?[0-9 ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))
      ? undefined : 'Check the phone number and country code.',
  },
];

const EDUCATION: Field[] = [
  { key: 'college', label: 'College or university', placeholder: 'Your institution' },
  { key: 'degree', label: 'Degree', placeholder: 'B.Tech' },
  { key: 'branch', label: 'Branch or major', placeholder: 'Computer Science', optional: true },
  {
    key: 'graduationYear', label: 'Graduation year', placeholder: '2027', inputMode: 'numeric',
    validate: (value) => /^\d{4}$/.test(value) ? undefined : 'Use a four-digit year.',
  },
  { key: 'cgpa', label: 'CGPA', placeholder: '8.5', inputMode: 'decimal', optional: true },
];

const LINKS: Field[] = [
  { key: 'github', label: 'GitHub URL', placeholder: 'https://github.com/…', type: 'url', optional: true },
  { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/…', type: 'url', optional: true },
];

function fieldIssue(field: Field, value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return field.optional ? undefined : 'Missing';
  return field.validate?.(trimmed);
}

export default function ProfileReview({ profile, headingRef, onChange, onBack, onCheckAts, onConfirm, confirmLabel }: Props) {
  const prefix = useId();
  const [skillInput, setSkillInput] = useState('');
  const skills = profile.skills ?? [];
  const needsAttention = [...CONTACT, ...EDUCATION].filter((field) => fieldIssue(field, profile[field.key])).length +
    Number(skills.length === 0);

  function updateField(key: Field['key'], value: string) {
    if (key === 'fullName') {
      const [firstName = '', ...lastName] = value.trim().split(/\s+/);
      onChange({ ...profile, fullName: value, firstName, lastName: lastName.join(' ') });
      return;
    }
    onChange({ ...profile, [key]: value });
  }

  function addSkill(event: React.FormEvent) {
    event.preventDefault();
    const skill = skillInput.trim();
    if (!skill) return;
    if (!skills.some((existing) => existing.toLowerCase() === skill.toLowerCase())) {
      onChange({ ...profile, skills: [...skills, skill] });
    }
    setSkillInput('');
  }

  function renderField(field: Field) {
    const id = `${prefix}-${field.key}`;
    const issue = fieldIssue(field, profile[field.key]);
    const invalid = Boolean(issue && issue !== 'Missing');
    return (
      <div key={field.key} className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <label htmlFor={id} className="text-sm font-semibold text-slate-800">{field.label}</label>
          {field.optional && <span className="text-xs text-slate-500">Optional</span>}
          {issue && !invalid && <span id={`${id}-issue`} className="text-xs font-medium text-amber-800">{issue}</span>}
        </div>
        <input
          id={id}
          type={field.type ?? 'text'}
          inputMode={field.inputMode}
          autoComplete={field.autoComplete}
          aria-invalid={invalid || undefined}
          aria-describedby={issue ? `${id}-issue` : undefined}
          value={profile[field.key] ?? ''}
          onChange={(event) => updateField(field.key, event.target.value)}
          placeholder={field.placeholder}
          className={`mt-1.5 min-h-11 w-full rounded-lg border px-3 py-2 text-base text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:text-sm ${issue ? 'border-amber-400 bg-amber-50/70' : 'border-slate-300 bg-white'}`}
        />
        {invalid && <p id={`${id}-issue`} className="mt-1 text-xs font-medium text-amber-800">{issue}</p>}
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-20 font-display text-2xl font-bold tracking-tight text-slate-950 focus:outline-none sm:text-[34px]">
        Review your profile
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        {profile.resumeFileName ? <>Imported from <strong className="break-all font-semibold text-slate-800">{profile.resumeFileName}</strong>. </> : null}
        Check the details and edit anything we missed.
      </p>

      {needsAttention > 0 && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {needsAttention} {needsAttention === 1 ? 'item needs' : 'items need'} attention. You can fill them in now or later.
        </p>
      )}

      <div className="mt-5 space-y-4">
        <fieldset className="k-panel p-4 sm:p-5">
          <legend className="px-1 text-sm font-bold text-slate-900">Name and contact</legend>
          <div className="grid gap-3 sm:grid-cols-2">{CONTACT.map(renderField)}</div>
        </fieldset>

        <fieldset className="k-panel p-4 sm:p-5">
          <legend className="px-1 text-sm font-bold text-slate-900">Education</legend>
          <div className="grid gap-3 sm:grid-cols-2">{EDUCATION.map(renderField)}</div>
        </fieldset>

        <section aria-labelledby={`${prefix}-skills`} className="k-panel space-y-3 p-4 sm:p-5">
          <h3 id={`${prefix}-skills`} className="text-sm font-bold text-slate-900">Skills ({skills.length})</h3>
          {skills.length ? (
            <ul className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <li key={skill} className="inline-flex min-w-0 items-center rounded-xl bg-slate-100 pl-3 text-sm font-medium text-slate-800">
                  <span className="break-all">{skill}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => onChange({ ...profile, skills: skills.filter((existing) => existing !== skill) })}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-200 focus-visible:outline focus-visible:outline-blue-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Missing skills. Add a few to improve your job matches.</p>
          )}
          <form onSubmit={addSkill} className="flex max-w-md gap-2">
            <input
              aria-label="Skill to add"
              placeholder="e.g. Python"
              value={skillInput}
              onChange={(event) => setSkillInput(event.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:text-sm"
            />
            <button type="submit" disabled={!skillInput.trim()} className="k-secondary shrink-0 disabled:opacity-50">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add skill
            </button>
          </form>
        </section>

        <details className="k-panel px-4 py-1 sm:px-5">
          <summary className="cursor-pointer py-3 text-sm font-semibold text-slate-800">Profile links <span className="font-normal text-slate-500">(optional)</span></summary>
          <div className="grid gap-3 pb-4 sm:grid-cols-2">{LINKS.map(renderField)}</div>
        </details>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-slate-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to upload
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onCheckAts} className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 hover:underline">
            Check ATS score
          </button>
          <button type="button" onClick={onConfirm} className="k-primary">
            {confirmLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
