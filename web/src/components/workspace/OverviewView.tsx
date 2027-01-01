import { ArrowRight, Briefcase, CalendarDays, FileText, Puzzle } from 'lucide-react';
import { STATUS_META, STATUS_ORDER, type ApplicationRecord, type UserProfile } from '../../types/app';

export type WorkspaceTab = 'overview' | 'jobs' | 'resume' | 'tracker' | 'extension';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  isSynced: boolean;
  onNavigate: (tab: WorkspaceTab) => void;
}

export default function OverviewView({ profile, applications, isSynced, onNavigate }: Props) {
  const counts = new Map(STATUS_ORDER.map((status) => [status, 0]));
  for (const application of applications) {
    counts.set(application.status, (counts.get(application.status) ?? 0) + 1);
  }

  const recent = [...applications]
    .sort((a, b) => new Date(b.updatedAt || b.appliedAt).getTime() - new Date(a.updatedAt || a.appliedAt).getTime())
    .slice(0, 5);
  const hasResume = Boolean(profile.resumeFileName) || profile.skills.length > 0;

  return (
    <div className="space-y-5">
      <section aria-labelledby="workspace-heading" className="k-hero rounded-2xl border border-blue-100 p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-blue-800">Overview</p>
            <h1 id="workspace-heading" className="mt-1 break-words font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              {profile.firstName ? `Welcome, ${profile.firstName}` : 'Your career workspace'}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              {hasResume ? 'Keep track of applications and decide what to work on next.' : 'Add a résumé to find roles that match the skills you already have.'}
            </p>
          </div>
          <button type="button" onClick={() => onNavigate(hasResume ? 'jobs' : 'resume')} className="k-primary">
            {hasResume ? 'Browse jobs' : 'Add a résumé'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {[
          { label: 'Tracked', count: applications.length },
          { label: 'Saved', count: counts.get('saved') },
          { label: 'Interviews', count: counts.get('interview') },
          { label: 'Offers', count: counts.get('offer') },
        ].map(({ label, count }) => (
          <div key={label} className="k-panel p-3.5 sm:p-4">
            <dt className="text-xs font-medium text-slate-600 sm:text-sm">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950">{count}</dd>
          </div>
        ))}
      </dl>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-heading" className="k-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="recent-heading" className="font-display text-lg font-bold text-slate-950">Recent applications</h2>
            <button type="button" onClick={() => onNavigate('tracker')} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
              Open tracker <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {recent.length ? (
            <ul className="mt-1 divide-y divide-slate-100">
              {recent.map((application) => {
                const status = STATUS_META[application.status];
                return (
                  <li key={application.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-slate-950">{application.role}</p>
                      <p className="mt-0.5 break-words text-xs text-slate-600">
                        {application.company}{application.location ? ` · ${application.location}` : ''}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${status.badge}`}>{status.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <Briefcase className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-950">No applications yet</p>
              <p className="mt-1 text-sm text-slate-600">Add an application to track it from saved to offer.</p>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section aria-labelledby="pipeline-heading" className="k-panel p-4 sm:p-5">
            <h2 id="pipeline-heading" className="flex items-center gap-2 font-display text-lg font-bold text-slate-950">
              <CalendarDays className="h-5 w-5 text-blue-700" aria-hidden="true" />
              Application stages
            </h2>
            <dl className="mt-3 space-y-2.5">
              {STATUS_ORDER.map((status) => (
                <div key={status} className="flex items-center justify-between text-sm">
                  <dt className="flex items-center gap-2 text-slate-700">
                    <span className={`h-2 w-2 rounded-full ${STATUS_META[status].dot}`} aria-hidden="true" />
                    {STATUS_META[status].label}
                  </dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{counts.get(status)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="account-tools" className="k-panel p-4 sm:p-5">
            <h2 id="account-tools" className="font-display text-lg font-bold text-slate-950">Your tools</h2>
            <button type="button" className="mt-2 flex min-h-11 w-full items-center gap-2 text-left text-sm font-semibold text-blue-700 hover:underline" onClick={() => onNavigate('resume')}>
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" /> {hasResume ? 'Manage résumé' : 'Add a résumé'}
            </button>
            <button type="button" className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-semibold text-blue-700 hover:underline" onClick={() => onNavigate('extension')}>
              <Puzzle className="h-4 w-4 shrink-0" aria-hidden="true" /> {isSynced ? 'Manage extension and sync' : 'Set up extension and sync'}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
