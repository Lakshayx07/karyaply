import { useState } from 'react';
import { Search } from 'lucide-react';
import type { RankedJob } from '../../data/jobsCatalog';
import { useLiveJobs } from '../../hooks/useLiveJobs';
import { FREE_LIMITS, isProPlan, type PlanTier } from '../../lib/usageLimits';
import type { ApplicationRecord, UserProfile } from '../../types/app';
import LiveJobCard from '../LiveJobCard';
import LiveJobsStatus from '../LiveJobsStatus';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  planTier: PlanTier;
  onApplyJob: (job: RankedJob) => void;
  onSaveJob: (job: RankedJob) => Promise<void>;
  onOpenResume: () => void;
  onOpenPro: (message?: string) => void;
}

const MODES = ['all', 'Remote', 'Hybrid', 'On-site'] as const;

export default function MatchedJobsView({ profile, applications, planTier, onApplyJob, onSaveJob, onOpenResume, onOpenPro }: Props) {
  const [query, setQuery] = useState('');
  const [saveError, setSaveError] = useState('');
  const [region, setRegion] = useState<'india' | 'international'>('india');
  const [newestFirst, setNewestFirst] = useState(false);
  const [modeFilter, setModeFilter] = useState<typeof MODES[number]>('all');
  const hasResume = Boolean(profile.resumeFileName) || profile.skills.length > 0;
  const feed = useLiveJobs(hasResume, profile.skills);
  const tracking = new Map(applications.filter((app) => app.url).map((app) => [app.url, app.status]));
  const search = query.trim().toLowerCase();
  const indiaCount = feed.jobs.filter((job) => job.isIndia).length;
  const internationalCount = feed.jobs.length - indiaCount;
  const ranked = feed.jobs.filter((job) =>
    (region === 'india' ? job.isIndia : !job.isIndia) &&
    (modeFilter === 'all' || job.mode === modeFilter) &&
    [job.company, job.role, job.location, ...job.skills].some((value) => value.toLowerCase().includes(search)),
  );
  if (newestFirst) {
    ranked.sort((a, b) => b.listingDate - a.listingDate);
  }
  const visibleJobs = isProPlan(planTier) ? ranked : ranked.slice(0, FREE_LIMITS.maxCompanies);
  const lockedCount = ranked.length - visibleJobs.length;

  return (
    <div className="space-y-4 animate-fade-up sm:space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold leading-tight text-[#1d1d1f] sm:text-[34px]">Jobs</h1>
        <p className="mt-1 text-[14.5px] text-[#6e6e73]">
          {hasResume ? 'Find live internships and fresher roles matched to your skills.' : 'Add a resume or skills to see your best matches.'}
        </p>
      </div>
      {!hasResume && (
        <div className="k-panel p-5"><button type="button" className="k-primary" onClick={onOpenResume}>Set up resume</button></div>
      )}
      {hasResume && (
        <>
          <div role="group" aria-label="Job region" className="inline-flex flex-wrap gap-2">
            <button type="button" aria-pressed={region === 'india'} onClick={() => setRegion('india')} className={`min-h-11 rounded-full border px-4 py-2 text-[13px] font-semibold ${region === 'india' ? 'border-[#0071e3] bg-[#0071e3] text-white' : 'border-black/10 text-[#1d1d1f]'}`}>
              India{feed.checkedAt ? ` (${indiaCount})` : ''}
            </button>
            <button type="button" aria-pressed={region === 'international'} onClick={() => setRegion('international')} className={`min-h-11 rounded-full border px-4 py-2 text-[13px] font-semibold ${region === 'international' ? 'border-[#0071e3] bg-[#0071e3] text-white' : 'border-black/10 text-[#1d1d1f]'}`}>
              International{feed.checkedAt ? ` (${internationalCount})` : ''}
            </button>
          </div>
          <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
            <div className="relative col-span-2 min-w-0 sm:col-span-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search openings"
                className="min-h-11 w-full rounded-xl border border-black/10 bg-white py-2 pl-10 pr-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0071e3] sm:text-[13px]"
                placeholder="Company, role, city, or skill"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <label className="grid min-w-0 gap-1 text-[12px] font-medium text-[#6e6e73]">
              Work mode
              <select
                value={modeFilter}
                onChange={(event) => setModeFilter(event.target.value as typeof MODES[number])}
                className="min-h-11 w-full rounded-xl border border-black/10 bg-white px-2 text-base text-[#1d1d1f] sm:text-[13px]"
              >
                {MODES.map((mode) => <option key={mode} value={mode}>{mode === 'all' ? 'Any work mode' : mode}</option>)}
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-[12px] font-medium text-[#6e6e73]">
              Sort by
              <select
                value={newestFirst ? 'updated' : 'match'}
                onChange={(event) => setNewestFirst(event.target.value === 'updated')}
                className="min-h-11 w-full rounded-xl border border-black/10 bg-white px-2 text-base text-[#1d1d1f] sm:text-[13px]"
              >
                <option value="match">Skill match</option>
                <option value="updated">Most recent</option>
              </select>
            </label>
          </div>
          <LiveJobsStatus {...feed} empty={ranked.length === 0} filtered={Boolean(search) || modeFilter !== 'all'} region={region === 'india' ? 'in India' : 'outside India'} />
          {saveError && <p role="alert" className="text-sm text-rose-800">{saveError}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {visibleJobs.map((job) => (
              <LiveJobCard
                key={job.id}
                job={job}
                onTrack={onApplyJob}
                trackingStatus={tracking.get(job.applyUrl)}
                onSave={async () => {
                  try {
                    await onSaveJob(job);
                    setSaveError('');
                  } catch {
                    setSaveError('Could not save this role in your tracker. Try again.');
                  }
                }}
              />
            ))}
            {lockedCount > 0 && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-8 text-center">
                <p className="font-display text-[19px] font-bold text-[#1d1d1f]">{lockedCount} more openings</p>
                <button
                  type="button"
                  onClick={() => onOpenPro(`The free plan shows up to ${FREE_LIMITS.maxCompanies} openings at a time.`)}
                  className="mt-4 min-h-11 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white"
                >
                  Unlock all openings
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
