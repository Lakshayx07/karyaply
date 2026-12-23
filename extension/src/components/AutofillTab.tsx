import { useState } from 'react';
import { Check, Loader2, PlusCircle, RotateCcw, ScanSearch, Sparkles } from 'lucide-react';
import type { ApplicationRecord, PageContext, ScannedField, UserProfile } from '../types';

interface Props {
  profile: UserProfile;
  onLogApplication: (app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) => Promise<void>;
  onNavigateProfile: () => void;
}

async function sendToActiveTab<T>(message: Record<string, unknown>): Promise<T> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
    throw new Error('Open this extension in Chrome on a job application page to scan forms.');
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active browser tab found.');

  try {
    return (await chrome.tabs.sendMessage(tab.id, message)) as T;
  } catch {
    // Inject content script lazily if the tab was already open before install
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['contentScript.js'],
    });
    return (await chrome.tabs.sendMessage(tab.id, message)) as T;
  }
}

export default function AutofillTab({ profile, onLogApplication, onNavigateProfile }: Props) {
  const [fields, setFields] = useState<ScannedField[]>([]);
  const [pageCtx, setPageCtx] = useState<PageContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [canUndo, setCanUndo] = useState(false);

  const hasProfile = Boolean(profile.fullName || profile.email || profile.phone);

  async function handleScan() {
    setError('');
    setStatus('');
    setLoading(true);
    try {
      const scanRes = await sendToActiveTab<{ ok: boolean; fields: ScannedField[]; error?: string }>({
        type: 'SCAN_FIELDS',
        profile,
      });
      if (!scanRes.ok) throw new Error(scanRes.error || 'Scan failed');
      setFields(scanRes.fields);

      const ctxRes = await sendToActiveTab<{ ok: boolean; context: PageContext }>({
        type: 'EXTRACT_JD',
      });
      if (ctxRes.ok) setPageCtx(ctxRes.context);

      setStatus(
        scanRes.fields.length > 0
          ? `Found ${scanRes.fields.length} matching field${scanRes.fields.length === 1 ? '' : 's'}. Review before filling.`
          : 'No matching fields found on this page.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan this page.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFill() {
    const selected = fields.filter((f) => f.selected);
    if (selected.length === 0) return;
    setError('');
    setLoading(true);
    try {
      const res = await sendToActiveTab<{ ok: boolean; filledCount: number; skippedCount: number }>({
        type: 'FILL_FIELDS',
        profile,
        selections: selected.map((f) => ({ id: f.id, key: f.mappedKey })),
      });
      if (!res.ok) throw new Error('Fill failed');
      setCanUndo(res.filledCount > 0);
      setStatus(`Filled ${res.filledCount} field${res.filledCount === 1 ? '' : 's'}. Review carefully before submitting.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fill fields.');
    } finally {
      setLoading(false);
    }
  }

  async function handleUndo() {
    setError('');
    try {
      const res = await sendToActiveTab<{ ok: boolean; restored: number }>({ type: 'UNDO_FILL' });
      if (res.ok) {
        setCanUndo(false);
        setStatus(`Reverted ${res.restored} field${res.restored === 1 ? '' : 's'}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Undo failed.');
    }
  }

  async function handleTrack() {
    const company = pageCtx?.company || 'Company';
    const role = pageCtx?.role || 'Software Role';
    await onLogApplication({
      company,
      role,
      url: pageCtx?.url || '',
      location: pageCtx?.location || '',
      status: 'applied',
      matchScore: null,
      notes: 'Autofilled with Karyaply',
    });
    setStatus(`Logged "${role}" at ${company} to Tracker.`);
  }

  function toggleField(id: string) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f)));
  }

  const selectedCount = fields.filter((f) => f.selected).length;

  return (
    <div className="space-y-3">
      {!hasProfile && (
        <div className="apple-card border-[#0071e3]/20 bg-[#0071e3]/[0.04]">
          <p className="text-[12.5px] font-medium text-[#1d1d1f]">Set up your resume profile first</p>
          <p className="mt-0.5 text-[11.5px] text-[#6e6e73]">
            Upload your PDF/TXT resume once and Karyaply maps it onto any job form.
          </p>
          <button onClick={onNavigateProfile} className="apple-btn-primary mt-2.5 px-3 py-1.5 text-[11.5px]">
            Open Profile
          </button>
        </div>
      )}

      <div className="apple-card">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-tight text-[#1d1d1f]">Smart Page Autofill</h2>
            <p className="mt-0.5 text-[11.5px] text-[#6e6e73]">
              Works on Workday, Greenhouse, Lever, Internshala, LinkedIn &amp; generic forms.
            </p>
          </div>
          <Sparkles className="h-4 w-4 shrink-0 text-[#0071e3]" />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={handleScan} disabled={loading || !hasProfile} className="apple-btn-primary flex-1">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="h-3.5 w-3.5" />}
            Scan Form
          </button>
          {canUndo && (
            <button onClick={handleUndo} className="apple-btn-secondary">
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
          )}
        </div>

        {status && (
          <p className="mt-2.5 rounded-xl bg-[#f5f5f7] px-3 py-2 text-[11.5px] text-[#1d1d1f]">{status}</p>
        )}
        {error && (
          <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>
        )}
      </div>

      {fields.length > 0 && (
        <div className="apple-card space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#1d1d1f]">
              Preview ({selectedCount}/{fields.length} selected)
            </span>
            <span className="text-[10.5px] text-[#86868b]">Review before submit</span>
          </div>

          <div className="max-h-[210px] space-y-1.5 overflow-y-auto pr-1">
            {fields.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => toggleField(f.id)}
                className={`flex w-full items-start gap-2.5 rounded-xl border p-2 text-left transition ${
                  f.selected
                    ? 'border-[#0071e3]/35 bg-[#0071e3]/[0.04]'
                    : 'border-black/[0.06] bg-white opacity-65'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                    f.selected ? 'border-[#0071e3] bg-[#0071e3] text-white' : 'border-black/20 bg-white'
                  }`}
                >
                  {f.selected && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium text-[#1d1d1f]">{f.label}</span>
                    <span className="shrink-0 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-[#6e6e73]">
                      {Math.round(f.confidence * 100)}%
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#6e6e73]">{f.valuePreview}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <button onClick={handleFill} disabled={loading || selectedCount === 0} className="apple-btn-primary flex-1">
              Fill {selectedCount} Field{selectedCount === 1 ? '' : 's'}
            </button>
            <button onClick={handleTrack} className="apple-btn-secondary" title="Log this job to Tracker">
              <PlusCircle className="h-3.5 w-3.5" />
              Log
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-black/[0.05] bg-[#f5f5f7]/70 px-3.5 py-2.5 text-[11px] text-[#6e6e73]">
        <strong className="font-medium text-[#1d1d1f]">Safety first:</strong> Karyaply never auto-clicks Submit. You always inspect every field before applying.
      </div>
    </div>
  );
}
