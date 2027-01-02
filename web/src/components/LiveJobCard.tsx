import { useState } from 'react';
import { Bookmark, ExternalLink, MapPin } from 'lucide-react';
import type { RankedJob } from '../data/jobsCatalog';
import { STATUS_META, type ApplicationStatus } from '../types/app';

const updatedDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});

interface Props {
  job: RankedJob;
  canOpenPosting: boolean;
  trackingStatus?: ApplicationStatus;
  onToggleSaved: (job: RankedJob) => Promise<void>;
  onTrack: (job: RankedJob) => void;
}

export default function LiveJobCard({ job, canOpenPosting, trackingStatus, onToggleSaved, onTrack }: Props) {
  const [updating, setUpdating] = useState(false);
  const saved = trackingStatus === 'saved';
  const [saveError, setSaveError] = useState(false);
  const applyClass = 'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0077ed]';

  async function toggleSaved() {
    setUpdating(true);
    setSaveError(false);
    try {
      await onToggleSaved(job);
    } catch {
      setSaveError(true);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <article className="card-lift flex min-w-0 flex-col justify-between rounded-3xl border border-black/[0.06] bg-white p-4 sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-black/[0.05] pb-3">
          <span className="rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[11px] font-semibold">{job.type}{job.isIndia ? ' · India' : ''}</span>
          <span className="text-[11px] font-semibold text-[#6e6e73]">
            {job.skills.length ? `${job.matchedSkills.length}/${job.skills.length} skills matched` : 'Skill match unavailable'}
          </span>
        </div>
        <p className="mt-4 text-[12px] font-semibold text-[#0071e3]">{job.company}</p>
        <h3 className="font-display text-[17px] font-bold text-[#1d1d1f]">{job.role}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#6e6e73]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {job.location}{job.mode && !job.location.toLowerCase().includes(job.mode.toLowerCase()) ? ` · ${job.mode}` : ''}
        </p>
        {job.listingDate > 0 && (
          <p className="mt-1 text-[11px] text-[#6e6e73]">
            {job.listingDateLabel} <time dateTime={new Date(job.listingDate).toISOString()}>
              {updatedDate.format(job.listingDate)}
            </time>
          </p>
        )}
        {job.description && <p className="mt-3 line-clamp-3 text-[12.5px] sm:line-clamp-none leading-relaxed text-[#6e6e73]">{job.description}</p>}
        {job.matchedSkills.length > 0 && (
          <ul aria-label="Matched skills" className="mt-3 flex flex-wrap gap-1.5">
            {job.matchedSkills.map((skill) => (
              <li key={skill} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] text-emerald-700">{skill}</li>
            ))}
          </ul>
        )}
        {job.missingSkills.length > 0 && (
          <details className="mt-2 text-[11px] text-[#6e6e73]">
            <summary className="cursor-pointer">Other skills mentioned in the posting</summary>
            <p className="mt-1">{job.missingSkills.join(', ')}</p>
          </details>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-5">
        {canOpenPosting && job.applyChannel === 'external' ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={applyClass}
            aria-label={`Apply for ${job.role} at ${job.company} (opens in a new tab)`}
          >
            Apply Now
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <button type="button" onClick={() => onTrack(job)} className={applyClass} aria-label={`Apply for ${job.role} at ${job.company}`}>
            Apply Now
          </button>
        )}
        {trackingStatus && !saved ? (
          <span className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold ${STATUS_META[trackingStatus].badge}`}>
            {STATUS_META[trackingStatus].label}
          </span>
        ) : (
          <button
            type="button"
            onClick={toggleSaved}
            disabled={updating}
            aria-busy={updating}
            aria-pressed={saved}
            aria-label={`Save job: ${job.role} at ${job.company}`}
            title={saved ? 'Unsave job' : 'Save job'}
            className={`k-secondary h-11 w-11 shrink-0 p-0 disabled:opacity-60 ${saved ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100' : ''}`}
          >
            <Bookmark className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        )}
        {(!trackingStatus || trackingStatus === 'saved') && (
          <button type="button" onClick={() => onTrack(job)} className="min-h-11 text-[12.5px] font-semibold text-blue-700 hover:underline">
            Track application
          </button>
        )}
      </div>
      {saveError && <p role="alert" className="mt-2 text-sm text-rose-800">Could not update this bookmark. Try again.</p>}
    </article>
  );
}
