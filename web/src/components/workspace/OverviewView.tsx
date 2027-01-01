import { ArrowRight, Briefcase, FileText } from 'lucide-react';
import { STATUS_META, type ApplicationRecord, type ApplicationStatus, type UserProfile } from '../../types/app';

export type WorkspaceTab = 'overview' | 'jobs' | 'tracker' | 'resume' | 'settings';

interface Props {
  profile: UserProfile;
  applications: ApplicationRecord[];
  onNavigate: (tab: WorkspaceTab, status?: ApplicationStatus) => void;
}

export default function OverviewView({ profile, applications, onNavigate }: Props) {
  const hasResume = Boolean(profile.resumeFileName || profile.skills.length);
  const recent = [...applications]
    .sort((a, b) => (b.updatedAt || b.appliedAt).localeCompare(a.updatedAt || a.appliedAt))
    .slice(0, 4);
  const stages = [
    { label: 'Saved', status: 'saved' },
    { label: 'Applied', status: 'applied' },
    { label: 'Interviews', status: 'interview' },
    { label: 'Offers', status: 'offer' },
  ] as const;

  return (
    <div className="space-y-5">
      <section aria-labelledby="workspace-heading" className="k-panel flex flex-wrap items-end justify-between gap-4 p-5 sm:p-7">
        <div className="min-w-0">
          <h1 id="workspace-heading" className="break-words font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {profile.firstName ? `Welcome, ${profile.firstName}` : 'Your workspace'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {hasResume ? 'Find roles and keep track of your applications.' : 'Add a resume to see which jobs match your skills.'}
          </p>
        </div>
        <button type="button" onClick={() => onNavigate(hasResume ? 'jobs' : 'resume')} className="k-primary">
          {hasResume ? 'Browse jobs' : 'Upload resume'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {applications.length > 0 && (
        <section aria-label="Current tracker statuses">
          <p className="mb-2 text-xs font-medium text-slate-600">Counts reflect each job’s current tracker status.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {stages.map(({ label, status }) => {
              const count = applications.filter((application) => application.status === status).length;
              return (
                <button key={status} type="button" onClick={() => onNavigate('tracker', status)}
                  className="k-panel flex min-h-[74px] items-center justify-between gap-2 p-3 text-left hover:border-blue-300 sm:p-4">
                  <span className="text-sm font-medium text-slate-700">{label}</span>
                  <span className="font-display text-xl font-bold tabular-nums text-slate-950">{count}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-heading" className="k-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="recent-heading" className="font-display text-base font-bold text-slate-950 sm:text-lg">Recent activity</h2>
            <button type="button" onClick={() => onNavigate('tracker')} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
              Open tracker <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {recent.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.map((application) => (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-slate-950">{application.role}</p>
                    <p className="mt-0.5 break-words text-xs text-slate-600">{application.company}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_META[application.status].badge}`}>{STATUS_META[application.status].label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 rounded-xl bg-slate-50 p-4">
              <Briefcase className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-950">No applications yet</p>
              <p className="mt-1 text-sm text-slate-600">Saved jobs and status updates will appear here.</p>
            </div>
          )}
        </section>

        <section aria-labelledby="resume-summary" className="k-panel self-start p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h2 id="resume-summary" className="font-display text-base font-bold text-slate-950 sm:text-lg">Your resume</h2>
          </div>
          <p className="mt-3 break-all text-sm text-slate-700">{profile.resumeFileName || 'No file uploaded'}</p>
          {!!profile.skills.length && <p className="mt-1 text-xs text-slate-500">{profile.skills.length} saved skills</p>}
          <button type="button" className="mt-3 k-secondary" onClick={() => onNavigate('resume')}>{hasResume ? 'Manage resume' : 'Set up resume'}</button>
        </section>
      </div>
    </div>
  );
}
