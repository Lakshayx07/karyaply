import { ArrowRight, ArrowUpRight, Briefcase, FilePlus2, FileUp, LayoutDashboard, ShieldCheck } from 'lucide-react';

interface Props {
  onStart: () => void;
  onCreateResume: () => void;
}

const PREVIEW_APPLICATIONS = [
  { role: 'Frontend Internship', location: 'Bengaluru', status: 'Saved', color: 'bg-blue-50 text-blue-700' },
  { role: 'Data Analyst Internship', location: 'Mumbai', status: 'Applied', color: 'bg-amber-50 text-amber-800' },
  { role: 'Software Engineer Trainee', location: 'Pune', status: 'Interview', color: 'bg-emerald-50 text-emerald-800' },
];

export default function LandingHero({ onStart, onCreateResume }: Props) {
  return (
    <section className="k-hero overflow-hidden border-b border-slate-200 px-5 py-14 sm:px-8 sm:py-24">
      <div className="mx-auto grid max-w-[1160px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-blue-700">Internships and fresher jobs in India</p>
          <h1 className="mt-4 max-w-[12ch] font-display text-[clamp(2.65rem,6vw,4.75rem)] font-extrabold leading-[1.04] tracking-[-0.065em] text-slate-950">
            Find your first role.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            Upload your resume, discover roles that fit your skills, and manage every application in one place.
          </p>
          <div className="mt-7 flex flex-col items-start gap-3">
            <button type="button" onClick={onStart} className="k-primary">
              <FileUp className="h-[18px] w-[18px]" aria-hidden="true" />
              Upload resume
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={onCreateResume} aria-haspopup="dialog" className="k-secondary">
              <FilePlus2 className="h-[18px] w-[18px]" aria-hidden="true" />
              Create resume
            </button>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
            Resume parsing happens in your browser.
          </p>
        </div>

        <figure className="min-w-0 rounded-[28px] border border-blue-900/10 bg-[#e8f0fd] p-3 shadow-[0_24px_60px_-42px_rgba(20,66,140,0.55)] sm:p-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#122341] px-4 py-3 text-white sm:px-5">
              <span className="flex items-center gap-2 text-sm font-bold">
                <LayoutDashboard className="h-4 w-4 text-blue-300" aria-hidden="true" /> Karyaply workspace
              </span>
              <figcaption className="text-xs font-medium text-blue-200">Example workspace</figcaption>
            </div>
            <div className="px-4 py-5 sm:px-6 sm:py-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <Briefcase className="h-5 w-5 text-blue-700" aria-hidden="true" /> Application tracker
              </h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {PREVIEW_APPLICATIONS.map((app) => (
                  <li key={app.role} className="flex items-center justify-between gap-2 py-3.5">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-slate-900 sm:text-sm">{app.role}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{app.location}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${app.color}`}>{app.status}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-center gap-1.5 border-t border-slate-200 pt-4 text-xs text-slate-600">
                <ArrowUpRight className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                Open employer postings and track your progress.
              </p>
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}
