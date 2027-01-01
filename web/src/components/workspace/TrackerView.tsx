import { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, LayoutGrid, List, Plus, Search, Trash2, X } from 'lucide-react';
import {
  STATUS_META,
  STATUS_ORDER,
  type ApplicationRecord,
  type ApplicationStatus,
} from '../../types/app';

interface Props {
  applications: ApplicationRecord[];
  onAdd: (app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) => Promise<void>;
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function TrackerView({ applications, onAdd, onUpdateStatus, onDelete }: Props) {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('applied');
  const addDialog = useRef<HTMLDialogElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = addDialog.current;
    if (showAdd && dialog && !dialog.open) dialog.showModal();
  }, [showAdd]);

  function closeAdd() {
    addDialog.current?.close();
    setShowAdd(false);
    addButton.current?.focus();
  }

  const filtered = applications.filter((a) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return a.company.toLowerCase().includes(q) || a.role.toLowerCase().includes(q) || a.location.toLowerCase().includes(q);
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    await onAdd({
      company: company.trim(),
      role: role.trim(),
      location: location.trim(),
      url: url.trim(),
      status,
      matchScore: null,
      notes: '',
    });
    setCompany('');
    setRole('');
    setLocation('');
    setUrl('');
    closeAdd();
  }

  function exportCsv() {
    const header = ['Company', 'Role', 'Location', 'Status', 'ATS Score', 'URL', 'Applied At'];
    const rows = applications.map((a) => [a.company, a.role, a.location, a.status, a.matchScore ?? '', a.url, a.appliedAt]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'karyaply-applications.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
            Job tracker
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={applications.length === 0}
            className="k-secondary disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            ref={addButton}
            onClick={() => setShowAdd(true)}
            className="k-primary"
          >
            <Plus className="h-4 w-4" />
            Add application
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-[340px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
          <input
            type="search"
            aria-label="Search applications"
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:text-sm"
            placeholder="Search company or role…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="hidden rounded-xl border border-slate-200 bg-white p-1 md:inline-flex">
          <button
            type="button"
            aria-pressed={viewMode === 'board'}
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
              viewMode === 'board' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
              viewMode === 'table' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="k-panel p-5 sm:p-7">
          <p className="font-display text-lg font-bold text-slate-950">{applications.length ? 'No matching applications' : 'Your tracker is empty'}</p>
          <p className="mt-1 text-sm text-slate-600">{applications.length ? 'Try a different company, role, or city.' : 'Use Add application to start tracking a role.'}</p>
        </div>
      ) : (
        <>
        <div className={`grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3 ${viewMode === 'table' ? 'md:hidden' : ''}`}>
          {STATUS_ORDER.map((colStatus) => {
            const meta = STATUS_META[colStatus];
            const items = filtered.filter((a) => a.status === colStatus);
            return (
              <div
                key={colStatus}
                className={`min-w-0 flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3 sm:p-4 md:min-h-[200px] ${items.length ? 'flex' : 'hidden md:flex'}`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 font-display text-[13.5px] font-bold text-[#1d1d1f]">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#6e6e73]">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map((app) => (
                    <div key={app.id} className="card-lift rounded-2xl border border-black/[0.05] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-[#1d1d1f]">{app.role}</p>
                          <p className="truncate text-[12px] text-[#6e6e73]">
                            {app.company}{app.location ? ` · ${app.location}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDelete(app.id)}
                          className="rounded-lg p-1 text-[#a1a1a6] transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {app.notes && (
                        <p className="mt-2 line-clamp-2 text-[11.5px] text-[#6e6e73]">{app.notes}</p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-black/[0.04]">
                        <select
                          aria-label={`Status for ${app.role}`}
                          value={app.status}
                          onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                          className={`min-h-11 rounded-lg border-0 px-2.5 py-0.5 text-sm font-semibold md:min-h-8 ${meta.badge}`}
                        >
                          {STATUS_ORDER.map((s) => (
                            <option key={s} value={s}>{STATUS_META[s].label}</option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          {app.matchScore != null && (
                            <span className="font-mono text-[11px] font-medium text-[#424245]">
                              {app.matchScore}%
                            </span>
                          )}
                          {app.url && (
                            <a href={app.url} target="_blank" rel="noreferrer" className="text-[#86868b] hover:text-[#0071e3]">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-black/10 py-6 text-center text-[11.5px] text-[#a1a1a6]">
                      No items
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      {viewMode === 'table' && (
        <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-black/[0.06] bg-[#f5f5f7]/70 text-[11.5px] font-semibold uppercase tracking-wide text-[#6e6e73]">
                <tr>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">ATS</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {filtered.map((app) => (
                  <tr key={app.id} className="transition hover:bg-[#fbfbfd]">
                    <td className="px-5 py-3.5 font-semibold text-[#1d1d1f]">{app.role}</td>
                    <td className="px-5 py-3.5 text-[#424245]">{app.company}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={app.status}
                        onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                        className={`rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${STATUS_META[app.status].badge}`}
                      >
                        {STATUS_ORDER.map((s) => (
                          <option key={s} value={s}>{STATUS_META[s].label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#424245]">
                      {app.matchScore != null ? `${app.matchScore}%` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-[#86868b]">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {app.url && (
                          <a href={app.url} target="_blank" rel="noreferrer" className="text-[#86868b] hover:text-[#0071e3]">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button type="button" onClick={() => onDelete(app.id)} className="text-[#86868b] hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {showAdd && (
        <dialog
          ref={addDialog}
          aria-labelledby="tracker-add-title"
          onCancel={(event) => { event.preventDefault(); closeAdd(); }}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[440px] overflow-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-950/50"
        >
          <form onSubmit={submit} className="space-y-3 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="tracker-add-title" className="font-display text-xl font-bold text-slate-950">Add application</h2>
              <button type="button" aria-label="Close add application" onClick={closeAdd} className="grid h-11 w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <label className="block space-y-1 text-sm font-medium text-slate-800">
              Company
              <input autoFocus className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base" value={company} onChange={(event) => setCompany(event.target.value)} required />
            </label>
            <label className="block space-y-1 text-sm font-medium text-slate-800">
              Role title
              <input className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base" value={role} onChange={(event) => setRole(event.target.value)} required />
            </label>
            <label className="block space-y-1 text-sm font-medium text-slate-800">
              Location (optional)
              <input className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base" value={location} onChange={(event) => setLocation(event.target.value)} />
            </label>
            <label className="block space-y-1 text-sm font-medium text-slate-800">
              Job link (optional)
              <input type="url" className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base" value={url} onChange={(event) => setUrl(event.target.value)} />
            </label>
            <label className="block space-y-1 text-sm font-medium text-slate-800">
              Status
              <select value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base">
                {STATUS_ORDER.map((key) => <option key={key} value={key}>{STATUS_META[key].label}</option>)}
              </select>
            </label>
            <button type="submit" className="k-primary w-full">Save application</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
