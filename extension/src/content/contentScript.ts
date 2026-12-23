import type { FieldKey, UserProfile } from '../types';
import { fillScannedFields, scanFormFields, undoLastFill } from './domFiller';
import { extractPageContext } from './jdExtractor';

interface ContentMessage {
  type: 'SCAN_FIELDS' | 'FILL_FIELDS' | 'UNDO_FILL' | 'EXTRACT_JD' | 'TOGGLE_PILL';
  profile?: UserProfile;
  selections?: Array<{ id: string; key: FieldKey }>;
  enabled?: boolean;
}

const PILL_ID = 'karyaply-floating-pill';

function removePill(): void {
  document.getElementById(PILL_ID)?.remove();
}

function mountPillIfFormDetected(): void {
  if (document.getElementById(PILL_ID)) return;
  const fieldCount = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]), textarea, select').length;
  if (fieldCount < 3) return;

  const pill = document.createElement('div');
  pill.id = PILL_ID;
  pill.style.cssText = [
    'position:fixed',
    'right:20px',
    'bottom:20px',
    'z-index:2147483640',
    'display:flex',
    'align-items:center',
    'gap:8px',
    'padding:8px 14px',
    'border-radius:999px',
    'background:rgba(255,255,255,0.92)',
    'backdrop-filter:blur(16px)',
    '-webkit-backdrop-filter:blur(16px)',
    'border:1px solid rgba(0,0,0,0.08)',
    'box-shadow:0 8px 28px rgba(0,0,0,0.12)',
    'font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
    'font-size:12px',
    'font-weight:600',
    'color:#1d1d1f',
    'cursor:pointer',
    'user-select:none',
  ].join(';');

  const dot = document.createElement('span');
  dot.style.cssText = 'width:8px;height:8px;border-radius:999px;background:#0071e3;display:inline-block;';

  const label = document.createElement('span');
  label.textContent = 'Karyaply ready';

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.setAttribute('aria-label', 'Dismiss');
  closeBtn.style.cssText = 'border:none;background:none;color:#86868b;font-size:15px;line-height:1;cursor:pointer;padding:0 2px;';
  closeBtn.onclick = (e) => {
    e.stopPropagation();
    removePill();
  };

  pill.append(dot, label, closeBtn);
  pill.onclick = () => {
    label.textContent = 'Click extension icon ↗';
    setTimeout(() => {
      if (label.isConnected) label.textContent = 'Karyaply ready';
    }, 2400);
  };

  document.body.appendChild(pill);
}

chrome.storage?.local.get(['karyaply_settings'], (res) => {
  const show = res?.karyaply_settings?.showFloatingPill !== false;
  if (show) mountPillIfFormDetected();
});

chrome.runtime.onMessage.addListener((message: ContentMessage, _sender, sendResponse) => {
  try {
    if (message.type === 'SCAN_FIELDS' && message.profile) {
      const fields = scanFormFields(message.profile);
      sendResponse({ ok: true, fields });
      return true;
    }
    if (message.type === 'FILL_FIELDS' && message.profile && message.selections) {
      const result = fillScannedFields(message.selections, message.profile);
      sendResponse({ ok: true, ...result });
      return true;
    }
    if (message.type === 'UNDO_FILL') {
      const restored = undoLastFill();
      sendResponse({ ok: true, restored });
      return true;
    }
    if (message.type === 'EXTRACT_JD') {
      const context = extractPageContext();
      sendResponse({ ok: true, context });
      return true;
    }
    if (message.type === 'TOGGLE_PILL') {
      if (message.enabled) mountPillIfFormDetected();
      else removePill();
      sendResponse({ ok: true });
      return true;
    }
  } catch (err) {
    sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Content script error' });
  }
  return false;
});
