import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { RankedJob } from '../data/jobsCatalog';
import { apiDirectApply } from '../lib/api';
import type { ApplicationRecord, UserProfile, WebSettings } from '../types/app';

interface Props {
  job: RankedJob | null;
  profile: UserProfile;
  settings: WebSettings;
  onClose: () => void;
  onRecordApplication: (
    app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>
  ) => Promise<void>;
}

export default function ApplyModal({
  job,
  profile,
  settings,
  onClose,
  onRecordApplication,
}: Props) {
  const [coverNote, setCoverNote] = useState(
    () =>
      `Hi ${job?.company ?? ''} Team, I am a ${profile.degree || 'B.Tech'} student (${profile.graduationYear || '2027'}) experienced with ${profile.skills.slice(0, 4).join(', ') || 'full-stack development'}. I would love to contribute to the ${job?.role ?? 'internship'} role.`
  );
  const [submitting, setSubmitting] = useState(false);
  const [portalOpened, setPortalOpened] = useState(false);
  const [error, setError] = useState('');
  const [confirmationId, setConfirmationId] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  if (!job) return null;

  const isDirect = job.applyChannel === 'direct';

  async function copyText(key: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  }

  async function handleDirectSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    setError('');
    if (!profile.fullName.trim() || !profile.email.trim()) {
      setError('Please complete your full name and email in your resume profile first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiDirectApply(settings.apiBaseUrl, {
        jobId: job.id,
        company: job.company,
        role: job.role,
        candidateName: profile.fullName,
        candidateEmail: profile.email,
        candidatePhone: profile.phone,
        resumeFileName: profile.resumeFileName || 'resume-profile.pdf',
        profile,
        coverNote,
        matchScore: job.matchScore,
      });

      setConfirmationId(res.confirmationId);
      await onRecordApplication({
        company: job.company,
        role: job.role,
        url: '',
        location: `${job.location} (${job.mode})`,
        status: 'applied',
        matchScore: job.matchScore,
        notes: `Submitted via Karyaply Direct · Ref ${res.confirmationId.slice(0, 8)}`,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach Karyaply backend (port 4000). Make sure the server is running.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openExternalPortal() {
    if (!job?.applyUrl) return;
    window.open(job.applyUrl, '_blank', 'noopener,noreferrer');
    setPortalOpened(true);
  }

  async function confirmExternalSubmitted() {
    if (!job) return;
    await onRecordApplication({
      company: job.company,
      role: job.role,
      url: job.applyUrl,
      location: `${job.location} (${job.mode})`,
      status: 'applied',
      matchScore: job.matchScore,
      notes: 'Confirmed submitted on official company portal.',
    });
    setConfirmationId('external-confirmed');
  }

  async function saveForLater() {
    if (!job) return;
    await onRecordApplication({
      company: job.company,
      role: job.role,
      url: job.applyUrl,
      location: `${job.location} (${job.mode})`,
      status: 'saved',
      matchScore: job.matchScore,
      notes: `${job.stipend} · Saved to apply later`,
    });
    onClose();
  }

  const quickFields = [
    { key: 'name', label: 'Full Name', value: profile.fullName },
    { key: 'email', label: 'Email', value: profile.email },
    { key: 'phone', label: 'Phone', value: profile.phone },
    { key: 'github', label: 'GitHub', value: profile.github },
    { key: 'linkedin', label: 'LinkedIn', value: profile.linkedin },
    { key: 'cgpa', label: 'Education', value: `${profile.degree} · ${profile.college} (${profile.graduationYear}) · CGPA ${profile.cgpa}` },
  ].filter((f) => Boolean(f.value?.trim()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[540px] animate-pop-in overflow-y-auto rounded-[28px] border border-black/[0.08] bg-white p-6 shadow-[0_32px_90px_rgba(0,0,0,0.22)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isDirect ? 'bg-emerald-50 text-emerald-700' : 'bg-[#0071e3]/10 text-[#0071e3]'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {isDirect ? 'Karyaply Direct Submit' : 'Official Company Portal'}
            </span>
            <h3 className="mt-2 font-display text-[22px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
              {job.role}
            </h3>
            <p className="text-[13.5px] text-[#6e6e73]">
              {job.company} · {job.stipend} · <span className="font-semibold text-[#1d1d1f]">{job.matchScore}% match</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#86868b] hover:bg-[#f5f5f7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Success Screen */}
        {confirmationId ? (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h4 className="mt-3 font-display text-[19px] font-bold text-emerald-900">
              {isDirect ? 'Application delivered!' : 'Marked as Applied!'}
            </h4>
            <p className="mt-1.5 text-[13px] text-emerald-800">
              {isDirect
                ? `Your profile, resume (${profile.resumeFileName || 'parsed profile'}), and cover note were saved to ${job.company} in the Karyaply database.`
                : `Tracked in your Dashboard under Applied. Keep an eye on your email for OA or interview updates.`}
            </p>
            {isDirect && (
              <p className="mt-3 inline-block rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-emerald-800 shadow-sm">
                Ref: {confirmationId.slice(0, 12)}
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-full bg-[#1d1d1f] py-2.5 text-[13px] font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : isDirect ? (
          /* Real Direct In-Platform Application Form */
          <form onSubmit={handleDirectSubmit} className="mt-5 space-y-4">
            <div className="rounded-2xl bg-[#f5f5f7] p-4 text-[12.5px] leading-relaxed text-[#424245]">
              This is a <strong className="text-[#1d1d1f]">Karyaply Direct Partner</strong> role. Submitting here genuinely saves your complete resume profile and cover note to the recruiter database.
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-black/[0.06] bg-[#fbfbfd] px-3 py-2">
                <p className="text-[10.5px] font-medium text-[#86868b]">Candidate</p>
                <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{profile.fullName || 'Missing name'}</p>
              </div>
              <div className="rounded-xl border border-black/[0.06] bg-[#fbfbfd] px-3 py-2">
                <p className="text-[10.5px] font-medium text-[#86868b]">Email</p>
                <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{profile.email || 'Missing email'}</p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#424245]">
                Short note to hiring team
              </label>
              <textarea
                className="min-h-[96px] w-full resize-none rounded-2xl border border-black/10 bg-[#fbfbfd] p-3.5 text-[13px] leading-relaxed focus:border-[#0071e3] focus:bg-white focus:outline-none"
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-[12.5px] font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-3 text-[13.5px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Real Application
            </button>
          </form>
        ) : (
          /* Honest External Official Portal Flow */
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl bg-[#f5f5f7] p-4 text-[12.5px] leading-relaxed text-[#424245]">
              <strong className="text-[#1d1d1f]">No fake submissions:</strong> {job.company} requires applying on their official portal. Copy your details below (or use our Chrome extension for 1-click autofill), submit there, and then confirm back here.
            </div>

            <div className="space-y-1.5">
              {quickFields.map((f) => (
                <div
                  key={f.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-[#fbfbfd] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-medium text-[#86868b]">{f.label}</p>
                    <p className="truncate text-[12.5px] font-medium text-[#1d1d1f]">{f.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(f.key, f.value)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0071e3] shadow-sm hover:bg-[#f5f5f7]"
                  >
                    {copiedKey === f.key ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === f.key ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={openExternalPortal}
              className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-3 text-[13.5px] font-semibold text-white hover:bg-[#0077ed]"
            >
              Open Official {job.company} Portal
              <ExternalLink className="h-4 w-4" />
            </button>

            {portalOpened ? (
              <div className="rounded-2xl border border-[#0071e3]/25 bg-[#0071e3]/[0.04] p-4 space-y-2.5">
                <p className="text-[12.5px] font-semibold text-[#1d1d1f]">
                  Did you finish submitting on {job.company}’s portal?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={confirmExternalSubmitted}
                    className="flex-1 rounded-full bg-emerald-600 py-2 text-[12.5px] font-semibold text-white hover:bg-emerald-700"
                  >
                    Yes, I Applied ✓
                  </button>
                  <button
                    type="button"
                    onClick={saveForLater}
                    className="flex-1 rounded-full border border-black/10 bg-white py-2 text-[12.5px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    Not Yet, Save
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={saveForLater}
                className="w-full text-center text-[12px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
              >
                Or save to tracker for later
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
