import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { RankedJob } from '../data/jobsCatalog';
import { apiDirectApply } from '../lib/api';
import type { ApplicationDraft, UserProfile, WebSettings } from '../types/app';

interface Props {
  job: RankedJob | null;
  profile: UserProfile;
  settings: WebSettings;
  onClose: () => void;
  onRecordApplication: (application: ApplicationDraft) => Promise<void>;
  saved?: boolean;
}

export default function ApplyModal({ job, profile, settings, onClose, onRecordApplication, saved }: Props) {
  const [coverNote, setCoverNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [copied, setCopied] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (job && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [job]);

  if (!job) return null;
  const posting = job;
  const direct = posting.applyChannel === 'direct';
  const details = [
    ['Full name', profile.fullName],
    ['Email', profile.email],
    ['Phone', profile.phone],
    ['GitHub', profile.github],
    ['LinkedIn', profile.linkedin],
    ['Education', [profile.degree, profile.branch, profile.college, profile.graduationYear, profile.cgpa ? `CGPA ${profile.cgpa}` : ''].filter(Boolean).join(' · ')],
  ].filter(([, value]) => value?.trim());

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  function application(status: ApplicationDraft['status']): ApplicationDraft {
    return {
      company: posting.company, role: posting.role, url: posting.applyUrl, location: posting.location, status,
      matchScore: posting.matchScore, notes: '',
    };
  }

  async function record(status: 'saved' | 'applied') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onRecordApplication(application(status));
      if (status === 'saved') close();
      else setConfirmation('Marked applied in your tracker.');
    } catch {
      setError('Could not update your tracker. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submitDirect(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!profile.fullName.trim() || !profile.email.trim()) {
      setError('Add your full name and email to your resume profile before submitting.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await apiDirectApply(settings.apiBaseUrl, settings.authToken, {
        jobId: posting.id,
        company: posting.company,
        role: posting.role,
        candidateName: profile.fullName,
        candidateEmail: profile.email,
        candidatePhone: profile.phone,
        resumeFileName: profile.resumeFileName || 'resume-profile.pdf',
        profile,
        coverNote,
        matchScore: posting.matchScore,
      });
      setConfirmation(`Submitted. Reference ${result.confirmationId}.`);
      try {
        await onRecordApplication({ ...application('applied'), notes: `Submission reference: ${result.confirmationId}` });
      } catch {
        setError('The application was submitted, but the tracker could not be updated.');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not submit the application.');
    } finally {
      setBusy(false);
    }
  }

  async function copyDetail(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setError('');
    } catch {
      setError('Could not copy this field. You can select and copy its text.');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="track-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl bg-white p-4 shadow-xl backdrop:bg-slate-950/45 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="track-title" className="break-words font-display text-xl font-bold text-slate-950">{posting.role}</h2>
          <p className="mt-1 text-sm text-slate-600">{posting.company}</p>
        </div>
        <button type="button" aria-label="Close job tracker dialog" onClick={close} disabled={busy} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {confirmation ? (
        <div className="mt-4 space-y-3">
          <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{confirmation}</p>
          <button type="button" onClick={close} className="k-primary">Done</button>
        </div>
      ) : direct ? (
        <form onSubmit={submitDirect} className="mt-4 space-y-3">
          <p className="text-sm text-slate-600">Submit your saved resume profile to this application.</p>
          <label className="grid gap-1 text-sm font-medium text-slate-800">
            Note to the hiring team (optional)
            <textarea value={coverNote} onChange={(event) => setCoverNote(event.target.value)} className="min-h-24 rounded-lg border border-slate-300 p-3" />
          </label>
          <button type="submit" className="k-primary" disabled={busy}>Submit application</button>
        </form>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">Apply on the employer’s website. After submitting there, mark the role as applied in your tracker.</p>
          <a href={posting.applyUrl} target="_blank" rel="noopener noreferrer" className="k-secondary">
            Open job posting <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          {details.length > 0 && (
            <details className="rounded-xl border border-slate-200 px-3 py-1">
              <summary className="cursor-pointer py-3 text-sm font-semibold text-slate-800">Copy resume details</summary>
              <dl className="divide-y divide-slate-100 pb-2">
                {details.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2 py-1.5">
                    <div className="min-w-0">
                      <dt className="text-xs text-slate-600">{label}</dt>
                      <dd className="break-words text-sm text-slate-950">{value}</dd>
                    </div>
                    <button type="button" aria-label={`Copy ${label}`} onClick={() => copyDetail(label, value)}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-blue-700 hover:bg-blue-50">
                      {copied === label ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                ))}
              </dl>
              {copied && <p role="status" className="sr-only">Copied {copied}</p>}
            </details>
          )}
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
            <button type="button" onClick={() => record('applied')} disabled={busy} className="k-primary">Mark as applied</button>
            {!saved && <button type="button" onClick={() => record('saved')} disabled={busy} className="k-secondary">Save for later</button>}
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
    </dialog>
  );
}
