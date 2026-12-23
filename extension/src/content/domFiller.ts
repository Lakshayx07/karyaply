import type { FieldKey, ScannedField, UserProfile } from '../types';
import { classifyField, getDisplayLabel, resolveProfileValue } from './fieldMapper';

type FillableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface UndoSnapshot {
  el: FillableElement;
  previousValue: string;
  previousChecked?: boolean;
  previousBorder: string;
  previousShadow: string;
}

const elementRegistry = new Map<string, FillableElement>();
let lastUndoSnapshots: UndoSnapshot[] = [];

function isVisible(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function fillSelectFuzzy(el: HTMLSelectElement, value: string): boolean {
  const target = value.trim().toLowerCase();
  if (!target) return false;
  const options = Array.from(el.options);

  let match = options.find((opt) => opt.text.trim().toLowerCase() === target || opt.value.trim().toLowerCase() === target);
  if (!match) {
    match = options.find(
      (opt) => opt.text.toLowerCase().includes(target) || target.includes(opt.text.trim().toLowerCase()) && opt.text.trim().length > 1
    );
  }
  if (!match) return false;

  el.value = match.value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function applyHighlight(el: FillableElement): void {
  el.style.outline = '2px solid rgba(0, 113, 227, 0.55)';
  el.style.outlineOffset = '1px';
  el.style.transition = 'outline 0.25s ease';
}

export function scanFormFields(profile: UserProfile): ScannedField[] {
  elementRegistry.clear();
  const candidates = Array.from(
    document.querySelectorAll<FillableElement>('input, textarea, select')
  );

  const results: ScannedField[] = [];
  let idx = 0;

  for (const el of candidates) {
    if (el.disabled || (el instanceof HTMLInputElement && el.readOnly)) continue;
    if (!isVisible(el)) continue;

    const classification = classifyField(el);
    if (!classification) continue;

    const value = resolveProfileValue(classification.key, profile);
    if (!value) continue;

    const id = `ap-field-${idx++}`;
    elementRegistry.set(id, el);

    results.push({
      id,
      label: getDisplayLabel(el),
      tagName: el.tagName.toLowerCase(),
      inputType: el.getAttribute('type') || el.tagName.toLowerCase(),
      mappedKey: classification.key,
      confidence: classification.confidence,
      valuePreview: value.length > 52 ? `${value.slice(0, 52)}…` : value,
      selected: classification.confidence >= 0.78,
    });
  }

  return results;
}

export function fillScannedFields(
  selections: Array<{ id: string; key: FieldKey }>,
  profile: UserProfile
): { filledCount: number; skippedCount: number } {
  const snapshots: UndoSnapshot[] = [];
  let filledCount = 0;
  let skippedCount = 0;

  for (const sel of selections) {
    const el = elementRegistry.get(sel.id);
    if (!el || !el.isConnected) {
      skippedCount += 1;
      continue;
    }

    const value = resolveProfileValue(sel.key, profile);
    if (!value) {
      skippedCount += 1;
      continue;
    }

    const snap: UndoSnapshot = {
      el,
      previousValue: el.value,
      previousChecked: el instanceof HTMLInputElement ? el.checked : undefined,
      previousBorder: el.style.outline,
      previousShadow: el.style.outlineOffset,
    };

    if (el instanceof HTMLSelectElement) {
      if (fillSelectFuzzy(el, value)) {
        snapshots.push(snap);
        applyHighlight(el);
        filledCount += 1;
      } else {
        skippedCount += 1;
      }
    } else if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
      const truthy = ['yes', 'true', '1', 'agree'].includes(value.trim().toLowerCase());
      el.checked = truthy;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      snapshots.push(snap);
      applyHighlight(el);
      filledCount += 1;
    } else {
      setNativeValue(el, value);
      snapshots.push(snap);
      applyHighlight(el);
      filledCount += 1;
    }
  }

  if (snapshots.length > 0) {
    lastUndoSnapshots = snapshots;
  }

  return { filledCount, skippedCount };
}

export function undoLastFill(): number {
  let restored = 0;
  for (const snap of lastUndoSnapshots) {
    if (!snap.el.isConnected) continue;
    if (snap.el instanceof HTMLInputElement && (snap.el.type === 'checkbox' || snap.el.type === 'radio')) {
      snap.el.checked = Boolean(snap.previousChecked);
      snap.el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (snap.el instanceof HTMLSelectElement) {
      snap.el.value = snap.previousValue;
      snap.el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      setNativeValue(snap.el, snap.previousValue);
    }
    snap.el.style.outline = snap.previousBorder;
    snap.el.style.outlineOffset = snap.previousShadow;
    restored += 1;
  }
  lastUndoSnapshots = [];
  return restored;
}
