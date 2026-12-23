import { useMemo, useState } from 'react';
import { Check, CheckCircle2, ExternalLink, MapPin, Search, Send } from 'lucide-react';
import { rankJobsForSkills, type RankedJob } from '../../data/jobsCatalog';
import { FREE_LIMITS, isProPlan, type PlanTier } from '../../lib/usageLimits';
import type { ApplicationRecord, UserProfile } from '../../types/app';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  planTier: PlanTier;
  onApplyJob: (job: RankedJob) => void;
  onOpenPro: (message?: string) => void;
}

export default function MatchedJobsView({ profile, applications, planTier, onApplyJob, onOpenPro }: Props) {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'Direct' | 'Remote' | 'Hybrid' | 'On-site'>('all');

  const appliedKeys = useMemo(
    () =>
      new Set(
        applications
          .filter((a) => a.status !== 'saved')
          .map((a) => `${a.company.toLowerCase()}::${a.role.toLowerCase()}`)
      ),
    [applications]
  );

  const ranked = useMemo(() => {
    const all = rankJobsForSkills(profile.skills);
    return all.filter((j) => {
      if (modeFilter === 'Direct' && j.applyChannel !== 'direct') return false;
      if (modeFilter !== 'all' && modeFilter !== 'Direct' && j.mode !== modeFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      const isPro = isProPlan(planTier);
  const visibleJobs = isPro ? ranked : ranked.slice(0, FREE_LIMITS.maxCompanies);
  const lockedCount = isPro ? 0 : Math.max(0, ranked.length - FREE_LIMITS.maxCompanies);

  return (
        j.company.toLowerCase().includes(q) ||
        j.role.toLowerCase().includes(q) ||
        j.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [profile.skills, modeFilter, query]);

  const isPro = isProPlan(planTier);
  const visibleJobs = isPro ? ranked : ranked.slice(0, FREE_LIMITS.maxCompanies);
  const lockedCount = isPro ? 0 : Math.max(0, ranked.length - FREE_LIMITS.maxCompanies);

  const hasResume = Boolean(profile.resumeFileName) || profile.skills.length > 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
          Personalized Feed
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
          Jobs matched to your resume.
        </h1>
        <p className="mt-1 text-[14.5px] text-[#6e6e73]">
          {hasResume
            ? `Structured with company stack requirements matched against your ${profile.skills.length} resume skills.`
            : 'Upload your resume in Resume Studio first to see real skill-matched percentages.'}
        </p>
      </div>

      {!hasResume ? (
        <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">
          <p className="font-display text-[18px] font-bold text-[#1d1d1f]">
            No resume uploaded yet
          </p>
          <p className="mx-auto mt-1.5 max-w-[360px] text-[13.5px] text-[#6e6e73]">
            Upload your PDF or TXT resume in Resume Studio so we can extract your real skills and rank matching companies.
          </p>
        </div>
      ) : (
        <>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-[360px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
          <input
            className="w-full rounded-full border border-black/10 bg-white py-2 pl-10 pr-4 text-[13px] focus:border-[#0071e3] focus:outline-none"
            placeholder="Search company, role, or skill…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="inline-flex flex-wrap rounded-full bg-[#f5f5f7] p-1">
          {(['all', 'Direct', 'Remote', 'Hybrid', 'On-site'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`rounded-full px-3 py-1.5 text-[12px] font-semibold capitalize transition ${
                modeFilter === m ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visibleJobs.map((job) => {
          const isApplied = appliedKeys.has(`${job.company.toLowerCase()}::${job.role.toLowerCase()}`);
          const isDirect = job.applyChannel === 'direct';
          const isPro = isProPlan(planTier);
  const visibleJobs = isPro ? ranked : ranked.slice(0, FREE_LIMITS.maxCompanies);
  const lockedCount = isPro ? 0 : Math.max(0, ranked.length - FREE_LIMITS.maxCompanies);

  return (
            <div
              key={job.id}
              className="card-lift flex flex-col justify-between rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-black/[0.05] pb-3">
                  <div className="flex items-center gap-2">
                    {isDirect ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-emerald-800">
                        Direct Submit
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6e6e73]">
                        {job.type} · {job.posted}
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

                <dl className="mt-4 space-y-2 text-[13.5px]">
                  <div className="grid grid-cols-[86px_1fr] items-baseline gap-2">
                    <dt className="text-[12px] font-medium text-[#86868b]">Company</dt>
                    <dd className="font-semibold text-[#0071e3]">{job.company}</dd>
                  </div>
                  <div className="grid grid-cols-[86px_1fr] items-baseline gap-2">
                    <dt className="text-[12px] font-medium text-[#86868b]">Job</dt>
                    <dd className="font-display font-bold text-[#1d1d1f]">{job.role}</dd>
                  </div>
                  <div className="grid grid-cols-[86px_1fr] items-baseline gap-2">
                    <dt className="text-[12px] font-medium text-[#86868b]">Location</dt>
                    <dd className="inline-flex items-center gap-1 text-[#424245]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#86868b]" />
                      {job.location} · {job.mode}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[86px_1fr] items-baseline gap-2">
                    <dt className="text-[12px] font-medium text-[#86868b]">Stipend</dt>
                    <dd className="font-semibold text-[#1d1d1f]">{job.stipend}</dd>
                  </div>
                </dl>

                <p className="mt-3 text-[12.5px] leading-relaxed text-[#6e6e73]">{job.description}</p>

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

              <div className="mt-5 pt-2">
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
                      <CheckCircle2 className="h-4 w-4" />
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
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#0071e3]/35 bg-[#0071e3]/[0.03] p-8 text-center">
            <p className="font-display text-[19px] font-bold text-[#1d1d1f]">
              +{lockedCount} more companies locked
            </p>
            <p className="mt-2 max-w-[290px] text-[13px] leading-relaxed text-[#6e6e73]">
              Free plan unlocks {FREE_LIMITS.maxCompanies} companies. Upgrade to ₹99/mo or ₹149/2 mo to access every matched role.
            </p>
            <button
              type="button"
              onClick={() => onOpenPro(`Free plan includes ${FREE_LIMITS.maxCompanies} companies. Subscribe to ₹99/mo or ₹149/2 mo to unlock all ${ranked.length} companies.`)}
              className="btn-sheen mt-5 rounded-full bg-[#0071e3] px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0077ed]"
            >
              Unlock All Companies
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-[11.5px] text-[#86868b]">
        Company tech stacks reflect publicly reported engineering requirements. Stipends marked (Est.) are indicative market estimates — always confirm live details on the official portal.
      </p>
        </>
      )}
    </div>
  );
}
