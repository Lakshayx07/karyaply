import { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, Plus, Search, X } from 'lucide-react';
import { STATUS_META, STATUS_ORDER, type ApplicationDraft, type ApplicationRecord, type ApplicationStatus } from '../../types/app';

interface Props {
  applications: ApplicationRecord[];
  initialStatus: ApplicationStatus | 'all';
  onSave: (draft: ApplicationDraft, id?: string) => Promise<void>;
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const EMPTY: ApplicationDraft = { company: '', role: '', location: '', url: '', notes: '', status: 'saved', matchScore: null };
const INPUT = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 sm:text-sm';
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function isPostingLink(value: string) {
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

export default function TrackerView({ applications, initialStatus, onSave, onUpdateStatus, onDelete }: Props) {
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<ApplicationDraft>();
  const [editId, setEditId] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement>();
  const term = query.trim().toLowerCase();
  const visible = applications
    .filter((application) => (statusFilter === 'all' || application.status === statusFilter) &&
      [application.role, application.company, application.location].some((value) => value.toLowerCase().includes(term)))
    .sort((a, b) => (b.updatedAt || b.appliedAt).localeCompare(a.updatedAt || a.appliedAt));

  useEffect(() => {
    if (!draft) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [draft]);

  function openForm(application?: ApplicationRecord) {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    setEditId(application?.id);
    setDraft(application ?? EMPTY);
    setConfirmDelete(false);
    setError('');
  }

  function closeForm() {
    dialogRef.current?.close();
    setDraft(undefined);
    setConfirmDelete(false);
    triggerRef.current?.focus();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || busy) return;
    const company = draft.company.trim();
    const role = draft.role.trim();
    const url = draft.url.trim();
    if (!company || !role) {
      setError('Enter a company and role.');
      return;
    }
    if (url && !isPostingLink(url)) {
      setError('Enter a job link beginning with https:// or http://.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSave({ ...draft, company, role, url, location: draft.location.trim(), notes: draft.notes.trim() }, editId);
      if (statusFilter !== 'all' && statusFilter !== draft.status) setStatusFilter('all');
      if (!editId) setQuery('');
      closeForm();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save the application.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editId || busy) return;
    setBusy(true);
    setError('');
    try {
      await onDelete(editId);
      closeForm();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not remove the application.');
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const header = ['Company', 'Role', 'Location', 'Status', 'Match Score', 'URL', 'Notes', 'Applied At'];
    const rows = applications.map((app) => [app.company, app.role, app.location, app.status, app.matchScore ?? '', app.url, app.notes, app.appliedAt]);
    const csv = [header, ...rows].map((row) => row.map((value) => {
      const cell = String(value);
      return `"${(/^[\s]*[=+@-]/.test(cell) ? "'" + cell : cell).replace(/"/g, '""')}"`;
    }).join(',')).join('\r\n');
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = 'karyaply-applications.csv';
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Tracker</h1>
          <p className="mt-1 text-sm text-slate-600">Saved roles and applications in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {applications.length > 0 && (
            <button type="button" onClick={exportCsv} className="k-secondary"><Download className="h-4 w-4" aria-hidden="true" /> Export CSV</button>
          )}
          <button type="button" onClick={() => openForm()} className="k-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Add application</button>
        </div>
      </header>

      {applications.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <label className="relative min-w-0 flex-1 basis-48 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-500" aria-hidden="true" />
            <input type="search" aria-label="Search applications" placeholder="Search company, role, or city" value={query} onChange={(event) => setQuery(event.target.value)} className={`${INPUT} pl-9`} />
          </label>
          <select aria-label="Filter applications by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ApplicationStatus | 'all')} className={`${INPUT} w-auto`}>
            <option value="all">All statuses</option>
            {STATUS_ORDER.map((status) => <option key={status} value={status}>{STATUS_META[status].label}</option>)}
          </select>
        </div>
      )}

      {visible.length ? (
        <ul className="k-panel divide-y divide-slate-200">
          {visible.map((app) => {
            const date = Date.parse(app.updatedAt || app.appliedAt);
            return (
              <li key={app.id} className="grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-slate-950 sm:text-base">{app.role}</p>
                  <p className="mt-1 break-words text-xs text-slate-600 sm:text-sm">{app.company}{app.location ? ` · ${app.location}` : ''}</p>
                  {Number.isFinite(date) && <p className="mt-1 text-xs text-slate-500">Updated {dateFormat.format(date)}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <select
                    aria-label={`Status for ${app.role}`}
                    value={app.status}
                    onChange={async (event) => {
                      try {
                        await onUpdateStatus(app.id, event.target.value as ApplicationStatus);
                        setError('');
                      } catch {
                        setError('Could not update the status. Try again.');
                      }
                    }}
                    className={`min-h-11 max-w-full rounded-lg border border-transparent px-2 text-sm font-semibold ${STATUS_META[app.status].badge}`}
                  >
                    {STATUS_ORDER.map((status) => <option key={status} value={status}>{STATUS_META[status].label}</option>)}
                  </select>
                  {isPostingLink(app.url) && (
                    <a href={app.url} target="_blank" rel="noopener noreferrer" aria-label={`Open posting for ${app.role} (opens in a new tab)`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">
                      Posting <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <button type="button" aria-label={`Edit ${app.role} at ${app.company}`} className="min-h-11 text-sm font-semibold text-blue-700 hover:underline" onClick={() => openForm(app)}>Edit</button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="k-panel p-5">
          <p className="font-semibold text-slate-950">{applications.length ? 'No matching applications' : 'Your tracker is empty'}</p>
          <p className="mt-1 text-sm text-slate-600">{applications.length ? 'Try a different search or status.' : 'Save a role from Jobs or add a role you found elsewhere.'}</p>
        </div>
      )}
      {!draft && error && <p role="alert" className="text-sm text-rose-800">{error}</p>}

      {draft && (
        <dialog ref={dialogRef} aria-labelledby="tracker-title"
          onCancel={(event) => { event.preventDefault(); if (!busy) closeForm(); }}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-950/45"
        >
          <form onSubmit={submit} className="space-y-3 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="tracker-title" className="font-display text-xl font-bold text-slate-950">{editId ? 'Edit application' : 'Add application'}</h2>
              <button type="button" aria-label="Close application editor" disabled={busy} onClick={closeForm} className="grid h-11 w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
              {([
                ['company', 'Company', true, 150], ['role', 'Role title', true, 200],
                ['location', 'Location', false, 150], ['url', 'Job link', false, 1000],
              ] as const).map(([key, label, required, maxLength]) => (
                <label key={key} className="grid gap-1 text-sm font-medium text-slate-800">
                  {label}{required ? '' : ' (optional)'}
                  <input autoFocus={key === 'company'} value={draft[key]} required={required} maxLength={maxLength} className={INPUT}
                    onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
                </label>
              ))}
              <label className="grid gap-1 text-sm font-medium text-slate-800">
                Status
                <select value={draft.status} className={INPUT} onChange={(event) => setDraft({ ...draft, status: event.target.value as ApplicationStatus })}>
                  {STATUS_ORDER.map((status) => <option key={status} value={status}>{STATUS_META[status].label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-800 sm:col-span-2">
                Notes (optional)
                <textarea className={INPUT} rows={3} maxLength={4000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
              </label>
            </fieldset>
            {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-rose-50 p-3">
                <p className="text-sm text-rose-950">Remove this application from your tracker?</p>
                <button type="button" onClick={remove} disabled={busy} className="min-h-11 font-semibold text-rose-800 hover:underline">Remove application</button>
                <button type="button" onClick={() => setConfirmDelete(false)} disabled={busy} className="k-secondary">Keep it</button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="submit" disabled={busy} className="k-primary">Save application</button>
                {editId && <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} className="min-h-11 text-sm font-semibold text-rose-800 hover:underline">Remove</button>}
              </div>
            )}
          </form>
        </dialog>
      )}
    </div>
  );
}
