import { useState } from 'react';
import { Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus } from '../types';

interface Props {
  applications: ApplicationRecord[];
  onAdd: (app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) => Promise<void>;
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_OPTIONS: ApplicationStatus[] = ['saved', 'applied', 'oa', 'interview', 'offer', 'rejected'];

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  saved: 'bg-gray-100 text-gray-700',
  applied: 'bg-blue-100 text-blue-700',
  oa: 'bg-purple-100 text-purple-700',
  interview: 'bg-amber-100 text-amber-800',
  offer: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function TrackerTab({ applications, onAdd, onUpdateStatus, onDelete }: Props) {
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');
  const [adding, setAdding] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [url, setUrl] = useState('');

  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  async function submitNew(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    await onAdd({
      company: company.trim(),
      role: role.trim(),
      url: url.trim(),
      location: '',
      status: 'applied',
      matchScore: null,
      notes: '',
    });
    setCompany('');
    setRole('');
    setUrl('');
    setAdding(false);
  }

  function exportCsv() {
    const header = ['Company', 'Role', 'Status', 'Match Score', 'URL', 'Applied At'];
    const rows = applications.map((a) => [
      a.company,
      a.role,
      a.status,
      a.matchScore ?? '',
      a.url,
      a.appliedAt,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'karyaply-applications.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="space-y-3">
      <div className="apple-card flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#6e6e73]">Total Tracked</p>
          <p className="text-[22px] font-semibold tracking-tight text-[#1d1d1f]">{applications.length}</p>
        </div>
        <div className="flex gap-1.5">
          <button onClick={exportCsv} disabled={applications.length === 0} className="apple-btn-secondary px-2.5 py-1.5 text-[11px]">
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button onClick={() => setAdding((v) => !v)} className="apple-btn-primary px-3 py-1.5 text-[11px]">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      {adding && (
        <form onSubmit={submitNew} className="apple-card space-y-2">
          <input className="apple-input" placeholder="Company name" value={company} onChange={(e) => setCompany(e.target.value)} required />
          <input className="apple-input" placeholder="Role title" value={role} onChange={(e) => setRole(e.target.value)} required />
          <input className="apple-input" placeholder="Job URL (optional)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="submit" className="apple-btn-primary w-full py-1.5 text-[12px]">Save Application</button>
        </form>
      )}

      <div className="flex gap-1 overflow-x-auto pb-1">
        {(['all', ...STATUS_OPTIONS] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-medium capitalize transition ${
              filter === st ? 'bg-[#1d1d1f] text-white' : 'bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="apple-card py-8 text-center">
          <p className="text-[12.5px] font-medium text-[#1d1d1f]">No applications yet</p>
          <p className="mt-1 text-[11px] text-[#86868b]">Log jobs after autofilling or add one manually.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((app) => (
            <div key={app.id} className="apple-card space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{app.role}</p>
                  <p className="truncate text-[11.5px] text-[#6e6e73]">{app.company}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {app.url && (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg p-1 text-[#86868b] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(app.id)}
                    className="rounded-lg p-1 text-[#86868b] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <select
                  value={app.status}
                  onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                  className={`rounded-full border-0 px-2.5 py-0.5 text-[10.5px] font-semibold capitalize focus:outline-none ${STATUS_STYLES[app.status]}`}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <span className="text-[10.5px] text-[#86868b]">
                  {new Date(app.appliedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
