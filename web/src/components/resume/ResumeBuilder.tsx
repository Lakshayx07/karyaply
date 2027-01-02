import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { ArrowLeft, ArrowRight, Download, Plus, Trash2, X } from 'lucide-react';
import type { UserProfile } from '../../types/app';
import { newResumeEntry, resumeContent, startResumeDraft, type EntryKind, type ResumeDraft, type ResumeEntry } from '../../lib/resumeBuilder';
import ResumePreview from './ResumePreview';

const STEPS = ['Contact & skills', 'Education & experience', 'Projects & achievements', 'Preview'];
const INPUT_STYLE = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-normal text-slate-950 outline-none placeholder:text-slate-500 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 sm:text-sm';

interface Props {
  visible: boolean;
  signedIn: boolean;
  profile: UserProfile;
  onClose: () => void;
  onRequireSignIn: () => void;
}

export default function ResumeBuilder({ visible, signedIn, profile, onClose, onRequireSignIn }: Props) {
  const [draft, setDraft] = useState(() => startResumeDraft(profile));
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const content = resumeContent(draft);
  const previewing = step === STEPS.length - 1;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (visible) element.showModal();
    else element.close();
    return () => element.close();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    heading.current?.focus({ preventScroll: true });
    scrollArea.current?.scrollTo(0, 0);
  }, [step, visible]);

  function update<K extends keyof ResumeDraft>(key: K, value: ResumeDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  }

  function nextStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 2 && !content.sections.length) {
      setError('Add at least one skill, qualification, experience, or project before previewing your resume.');
      return;
    }
    setStep(step + 1);
  }

  async function download() {
    if (!signedIn) {
      onRequireSignIn();
      return;
    }
    setDownloading(true);
    setError('');
    try {
      const { downloadResumePdf } = await import('./downloadResumePdf');
      await downloadResumePdf(content);
    } catch {
      setError('Could not generate your PDF. Try downloading it again.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-950 shadow-2xl backdrop:bg-slate-950/45 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)]"
    >
      <div className="flex max-h-[calc(100dvh-1rem)] flex-col sm:max-h-[calc(100dvh-3rem)]">
        <header className="shrink-0 border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} ref={heading} tabIndex={-1} className="font-display text-xl font-bold tracking-tight outline-none sm:text-2xl">
              {previewing ? 'Review your resume' : 'Create resume'}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close resume builder" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-blue-700">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <ol aria-label="Resume builder steps" className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600">
            {STEPS.map((label, index) => (
              <li key={label} aria-current={step === index ? 'step' : undefined} className={step === index ? 'font-semibold text-blue-800' : undefined}>
                {label}
              </li>
            ))}
          </ol>
        </header>
        <div ref={scrollArea} className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-4 py-4 sm:px-6 sm:py-6">
          {previewing ? (
            <>
              <ResumePreview content={content} />
              {!signedIn && <p className="mt-4 text-center text-sm text-slate-600">Sign in to download the PDF for free. Your draft will stay open.</p>}
            </>
          ) : (
            <form id={titleId + '-details'} onSubmit={nextStep} className="space-y-5">
              {step === 0 && (
                <>
                  <fieldset className="grid gap-4 sm:grid-cols-2">
                    <legend className="mb-3 text-base font-bold">Contact details</legend>
                    <Input label="Full name" autoComplete="name" value={draft.name} onChange={(value) => update('name', value)} maxLength={100} required />
                    <Input label="Email address" type="email" autoComplete="email" value={draft.email} onChange={(value) => update('email', value)} maxLength={180} required />
                    <Input label="Phone number" type="tel" autoComplete="tel" value={draft.phone} onChange={(value) => update('phone', value)} maxLength={45} />
                    <Input label="City and region" placeholder="Bengaluru, India" value={draft.location} onChange={(value) => update('location', value)} maxLength={100} />
                    <Input label="LinkedIn profile" placeholder="linkedin.com/in/your-name" value={draft.linkedin} onChange={(value) => update('linkedin', value)} maxLength={300} />
                    <Input label="GitHub profile" placeholder="github.com/your-name" value={draft.github} onChange={(value) => update('github', value)} maxLength={300} />
                    <Input label="Portfolio website" placeholder="yourname.dev" value={draft.portfolio} onChange={(value) => update('portfolio', value)} maxLength={300} />
                  </fieldset>
                  <TextArea label="Professional summary (optional)" value={draft.summary} onChange={(value) => update('summary', value)} placeholder="Describe the work you do and the strengths you bring in one or two sentences." maxLength={450} />
                  <TextArea label="Technical skills" value={draft.skills} onChange={(value) => update('skills', value)} placeholder="List the languages, frameworks, and tools you can discuss. Separate them with commas." maxLength={600} />
                </>
              )}
              {step === 1 && (
                <>
                  <EntryEditor kind="education" entries={draft.education} onChange={(entries) => update('education', entries)} />
                  <EntryEditor kind="experience" entries={draft.experience} onChange={(entries) => update('experience', entries)} />
                </>
              )}
              {step === 2 && (
                <>
                  <EntryEditor kind="projects" entries={draft.projects} onChange={(entries) => update('projects', entries)} />
                  <TextArea label="Achievements, certifications, or leadership" value={draft.achievements} onChange={(value) => update('achievements', value)} placeholder="Add one item per line. Include the award, organization, and result or year where relevant." maxLength={1800} />
                </>
              )}
            </form>
          )}
        </div>
        <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          {error && <p role="alert" className="mb-2 text-sm text-rose-800">{error}</p>}
          <div className="flex flex-wrap justify-between gap-3">
            {step > 0 ? (
              <button type="button" className="k-secondary" onClick={() => { setError(''); setStep(step - 1); }}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {previewing ? 'Edit details' : 'Back'}
              </button>
            ) : <span />}
            {previewing ? (
              <button type="button" className="k-primary" onClick={() => void download()} disabled={downloading}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloading ? 'Preparing PDF…' : signedIn ? 'Download PDF' : 'Sign in to download'}
              </button>
            ) : (
              <button type="submit" form={titleId + '-details'} className="k-primary">
                {step === 2 ? 'Preview resume' : 'Continue'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </dialog>
  );
}

const ENTRY_FIELDS = {
  education: {
    heading: 'Education',
    item: 'education',
    title: 'Degree or program',
    organization: 'School or university',
    dates: 'Graduation or date range',
    details: 'GPA, honors, or relevant coursework',
    hint: 'Optional. Add one detail per line.',
  },
  experience: {
    heading: 'Experience',
    item: 'experience',
    title: 'Job or internship title',
    organization: 'Company or organization',
    dates: 'Dates',
    details: 'Accomplishments',
    hint: 'One bullet per line. Describe what you did and the result. Use numbers you can verify.',
  },
  projects: {
    heading: 'Projects',
    item: 'project',
    title: 'Project name',
    organization: '',
    dates: 'Dates (optional)',
    details: 'Contribution and impact',
    hint: 'One bullet per line. Mention what you built, the tools you used, and how you tested or shipped it.',
  },
} satisfies Record<EntryKind, Record<string, string>>;

function EntryEditor({ kind, entries, onChange }: { kind: EntryKind; entries: ResumeEntry[]; onChange: (entries: ResumeEntry[]) => void }) {
  const labels = ENTRY_FIELDS[kind];
  const edit = (id: string, key: keyof Omit<ResumeEntry, 'id'>, value: string) => {
    onChange(entries.map((entry) => entry.id === id ? { ...entry, [key]: value } : entry));
  };
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-base font-bold">{labels.heading}</legend>
      {entries.map((entry, index) => (
        <section key={entry.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{labels.heading} {index + 1}</h3>
            <button type="button" onClick={() => onChange(entries.filter((item) => item.id !== entry.id))} aria-label={'Remove ' + labels.item + ' ' + (index + 1)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-800 focus-visible:outline focus-visible:outline-blue-700">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={labels.title} value={entry.title} onChange={(value) => edit(entry.id, 'title', value)} maxLength={130} required />
            {labels.organization && <Input label={labels.organization} value={entry.organization} onChange={(value) => edit(entry.id, 'organization', value)} maxLength={130} required />}
            <Input label={labels.dates} value={entry.dates} onChange={(value) => edit(entry.id, 'dates', value)} placeholder={kind === 'education' ? 'Expected May 2027' : 'May 2025 - Aug 2025'} maxLength={80} />
            {kind === 'projects' ? (
              <Input label="Project link" value={entry.url} onChange={(value) => edit(entry.id, 'url', value)} placeholder="github.com/your-name/project" maxLength={320} />
            ) : (
              <Input label="Location (optional)" value={entry.location} onChange={(value) => edit(entry.id, 'location', value)} maxLength={100} />
            )}
          </div>
          <TextArea label={labels.details} value={entry.details} onChange={(value) => edit(entry.id, 'details', value)} placeholder={labels.hint} maxLength={1800} />
        </section>
      ))}
      <button type="button" className="k-secondary" onClick={() => onChange([...entries, newResumeEntry()])}>
        <Plus className="h-4 w-4" aria-hidden="true" /> Add {labels.item}
      </button>
    </fieldset>
  );
}

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function Input({ label, onChange, ...props }: InputProps) {
  return (
    <label className="block text-sm font-semibold text-slate-800">
      {label}
      <input
        {...props}
        pattern={props.required && !props.type ? '.*\\S.*' : undefined}
        className={INPUT_STYLE}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder, maxLength }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
}) {
  return (
    <label className="block text-sm font-semibold text-slate-800">
      {label}
      <textarea rows={3} className={INPUT_STYLE} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} />
    </label>
  );
}
