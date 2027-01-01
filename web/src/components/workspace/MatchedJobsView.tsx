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
  onOpenPro: (message?: string) => void;
}

const MODES = ['all', 'Remote', 'Hybrid', 'On-site'] as const;

export default function MatchedJobsView({ profile, applications, planTier, onApplyJob, onOpenPro }: Props) {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'india' | 'international'>('india');
  const [newestFirst, setNewestFirst] = useState(false);
  const [modeFilter, setModeFilter] = useState<typeof MODES[number]>('all');
  const hasResume = Boolean(profile.resumeFileName) || profile.skills.length > 0;
  const feed = useLiveJobs(hasResume, profile.skills);
  const appliedUrls = new Set(applications.filter((app) => app.status !== 'saved').map((app) => app.url));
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
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-[28px] font-bold text-[#1d1d1f] sm:text-[34px]">Live openings matched to your résumé</h1>
        <p className="mt-1 text-[14.5px] text-[#6e6e73]">
          {hasResume ? 'Explore internships and early-career openings in India, including roles that offer remote work from India.' : 'Upload a résumé in Resume Studio to rank live openings by your skills.'}
        </p>
      </div>
      {hasResume && (
        <>
          <div role="group" aria-label="Job region" className="inline-flex flex-wrap gap-2">
            <button type="button" aria-pressed={region === 'india'} onClick={() => setRegion('india')} className={`rounded-full border px-4 py-2 text-[13px] font-semibold ${region === 'india' ? 'border-[#0071e3] bg-[#0071e3] text-white' : 'border-black/10 text-[#1d1d1f]'}`}>
              India{feed.checkedAt ? ` (${indiaCount})` : ''}
            </button>
            <button type="button" aria-pressed={region === 'international'} onClick={() => setRegion('international')} className={`rounded-full border px-4 py-2 text-[13px] font-semibold ${region === 'international' ? 'border-[#0071e3] bg-[#0071e3] text-white' : 'border-black/10 text-[#1d1d1f]'}`}>
              International{feed.checkedAt ? ` (${internationalCount})` : ''}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-[360px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" aria-hidden="true" />
              <input
                aria-label="Search openings"
                className="w-full rounded-full border border-black/10 bg-white py-2 pl-10 pr-4 text-[13px] focus:border-[#0071e3] focus:outline-none"
                placeholder="Search company, role, location, or skill…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div className="inline-flex flex-wrap rounded-full bg-[#f5f5f7] p-1">
              {MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={modeFilter === mode}
                  onClick={() => setModeFilter(mode)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-semibold capitalize ${modeFilter === mode ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <label className="flex items-center gap-2">
              Sort by
              <select value={newestFirst ? 'updated' : 'match'} onChange={(event) => setNewestFirst(event.target.value === 'updated')} className="rounded-lg border border-black/10 bg-white px-2 py-1">
                <option value="match">Best skill match</option>
                <option value="updated">Most recent</option>
              </select>
            </label>
          </div>
          <LiveJobsStatus {...feed} empty={ranked.length === 0} filtered={Boolean(search) || modeFilter !== 'all'} region={region === 'india' ? 'in India' : 'outside India'} />
          <div className="grid gap-4 md:grid-cols-2">
            {visibleJobs.map((job) => (
              <LiveJobCard key={job.id} job={job} isApplied={appliedUrls.has(job.applyUrl)} onTrack={onApplyJob} />
            ))}
            {lockedCount > 0 && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-8 text-center">
                <p className="font-display text-[19px] font-bold text-[#1d1d1f]">{lockedCount} more openings</p>
                <button
                  type="button"
                  onClick={() => onOpenPro(`The free plan shows up to ${FREE_LIMITS.maxCompanies} openings at a time.`)}
                  className="mt-4 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white"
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
