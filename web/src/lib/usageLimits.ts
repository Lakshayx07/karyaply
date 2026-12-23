export type PlanTier = 'free' | 'pro_99' | 'pro_149';

export const FREE_LIMITS = {
  maxResumeUploadsPerDay: 3,
  maxAtsChecksPerDay: 3,
  maxCompanies: 5,
} as const;

interface DailyUsage {
  date: string;
  resumeUploads: number;
  atsChecks: number;
}

const USAGE_KEY = 'karyaply_daily_usage';
const PLAN_KEY = 'karyaply_plan_tier';

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isProPlan(plan: PlanTier): boolean {
  return plan === 'pro_99' || plan === 'pro_149';
}

export function loadPlan(): PlanTier {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (raw === 'pro_99' || raw === 'pro_149' || raw === 'pro') {
      return raw === 'pro' ? 'pro_99' : raw;
    }
    return 'free';
  } catch {
    return 'free';
  }
}

export function savePlan(plan: PlanTier): void {
  try {
    localStorage.setItem(PLAN_KEY, plan);
  } catch {
    // ignore storage errors
  }
}

export function getDailyUsage(): DailyUsage {
  const today = todayKey();
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyUsage;
      if (parsed.date === today) {
        return {
          date: today,
          resumeUploads: Number(parsed.resumeUploads) || 0,
          atsChecks: Number(parsed.atsChecks) || 0,
        };
      }
    }
  } catch {
    // ignore
  }
  return { date: today, resumeUploads: 0, atsChecks: 0 };
}

function saveDailyUsage(usage: DailyUsage): void {
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(usage));
  } catch {
    // ignore
  }
}

export function canUploadResume(plan: PlanTier): boolean {
  if (isProPlan(plan)) return true;
  return getDailyUsage().resumeUploads < FREE_LIMITS.maxResumeUploadsPerDay;
}

export function recordResumeUpload(): DailyUsage {
  const usage = getDailyUsage();
  const next: DailyUsage = { ...usage, resumeUploads: usage.resumeUploads + 1 };
  saveDailyUsage(next);
  return next;
}

export function canCheckAts(plan: PlanTier): boolean {
  if (isProPlan(plan)) return true;
  return getDailyUsage().atsChecks < FREE_LIMITS.maxAtsChecksPerDay;
}

export function recordAtsCheck(): DailyUsage {
  const usage = getDailyUsage();
  const next: DailyUsage = { ...usage, atsChecks: usage.atsChecks + 1 };
  saveDailyUsage(next);
  return next;
}
