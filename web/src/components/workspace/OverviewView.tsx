import { ArrowRight, Briefcase, CheckCircle2, Compass, FileText, Puzzle, Sparkles, TrendingUp } from 'lucide-react';
import { STATUS_META, STATUS_ORDER, type ApplicationRecord, type UserProfile } from '../../types/app';

export type WorkspaceTab = 'overview' | 'jobs' | 'resume' | 'tracker' | 'extension';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  isSynced: boolean;
  onNavigate: (tab: WorkspaceTab) => void;
}

export default function OverviewView({ profile, applications, isSynced, onNavigate }: Props) {
  const total = applications.length;
  const interviews = applications.filter((a) => a.status === 'interview' || a.status === 'offer').length;
  const oaCount = applications.filter((a) => a.status === 'oa').length;
  const scored = applications.filter((a) => a.matchScore != null);
  const avgScore = scored.length
    ? Math.round(scored.reduce((sum, a) => sum + (a.matchScore ?? 0), 0) / scored.length)
    : null;

  const stats = [
    { label: 'Total Tracked', value: total, icon: Briefcase, sub: `${oaCount} in OA stage` },
    { label: 'Interviews & Offers', value: interviews, icon: CheckCircle2, sub: total ? `${Math.round((interviews / total) * 100)}% conversion` : 'Start logging jobs' },
    { label: 'Avg ATS Match', value: avgScore != null ? `${avgScore}%` : '—', icon: TrendingUp, sub: `${scored.length} analyzed` },
    { label: 'Parsed Skills', value: profile.skills.length, icon: Sparkles, sub: profile.resumeFileName || 'Upload resume' },
  ];

  const recent = [...applications]
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
            Workspace Overview
          </p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
            Welcome back{profile.firstName ? `, ${profile.firstName}` : ''}.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#6e6e73]">
            {isSynced
              ? 'Synced with your local Express + SQLite backend. Ready to autofill via extension.'
              : 'Working in local mode — sign in under Extension & Sync anytime to back up to SQLite.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('jobs')}
          className="btn-sheen inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.24)] transition hover:bg-[#0077ed]"
        >
          Browse Matched Jobs
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, sub }) => (
          <div key={label} className="card-lift rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.025)]">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6e6e73]">{label}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f5f5f7] text-[#0071e3]">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-[30px] font-bold leading-none tracking-[-0.03em] text-[#1d1d1f]">
              {value}
            </p>
            <p className="mt-2 truncate text-[11.5px] text-[#86868b]">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* Pipeline Breakdown */}
        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
              Application Pipeline
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="text-[12px] font-semibold text-[#0071e3] hover:underline"
            >
              Open board →
            </button>
          </div>

          <div className="mt-5 space-y-3.5">
            {STATUS_ORDER.map((status) => {
              const count = applications.filter((a) => a.status === status).length;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const meta = STATUS_META[status];
              return (
                <div key={status}>
                  <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                    <span className="inline-flex items-center gap-2 font-medium text-[#1d1d1f]">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11.5px] text-[#6e6e73]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#f5f5f7]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${meta.dot}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
            <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
              Quick Actions
            </h2>
            <div className="mt-4 space-y-2.5">
              {[
                { tab: 'jobs' as const, title: 'Browse Matched Jobs', desc: 'Live internships and fresher roles in India', icon: Compass },
                { tab: 'resume' as const, title: 'Update Resume Profile', desc: 'Upload PDF/TXT & auto-parse skills', icon: FileText },
                { tab: 'extension' as const, title: 'Pair Autofill Extension', desc: '1-click fill on LinkedIn / Workday', icon: Puzzle },
              ].map(({ tab, title, desc, icon: Icon }) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onNavigate(tab)}
                  className="flex w-full items-center gap-3.5 rounded-2xl bg-[#f5f5f7] p-3.5 text-left transition hover:bg-black/[0.06]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0071e3] shadow-sm">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-[#1d1d1f]">{title}</p>
                    <p className="truncate text-[11.5px] text-[#6e6e73]">{desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#a1a1a6]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            Recent Applications
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="text-[12px] font-semibold text-[#0071e3] hover:underline"
          >
            View all →
          </button>
        </div>

        <div className="mt-4 divide-y divide-black/[0.05]">
          {recent.map((app) => {
            const meta = STATUS_META[app.status];
            return (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#1d1d1f]">{app.role}</p>
                  <p className="truncate text-[12px] text-[#6e6e73]">
                    {app.company} {app.location ? `· ${app.location}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {app.matchScore != null && (
                    <span className="font-mono text-[11.5px] font-medium text-[#424245]">
                      {app.matchScore}% ATS
                    </span>
                  )}
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                    {meta.label}
                  </span>
                </div>
              </div>
            );
          })}
          {recent.length === 0 && (
            <p className="py-6 text-center text-[13px] text-[#86868b]">No applications logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
