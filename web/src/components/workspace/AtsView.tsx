import { useState } from 'react';
import { BookmarkPlus, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { apiMatch } from '../../lib/api';
import { computeLocalMatch } from '../../lib/atsMatcher';
import {
  FREE_LIMITS,
  canCheckAts,
  getDailyUsage,
  isProPlan,
  recordAtsCheck,
  type PlanTier,
} from '../../lib/usageLimits';
import type { ApplicationRecord, MatchResult, UserProfile, WebSettings } from '../../types/app';

interface Props {
  profile: UserProfile;
  settings: WebSettings;
  planTier: PlanTier;
  onSaveJob: (app: Omit<ApplicationRecord, 'id' | 'appliedAt' | 'updatedAt'>) => Promise<void>;
  onOpenPro: (message?: string) => void;
}

const SAMPLE_JD = `We are looking for a Software Engineering Intern (Full-Stack) who is strong in Data Structures & Algorithms, React, TypeScript, Node.js, Express.js, PostgreSQL, REST APIs, and Git. Experience with Docker, Redis, AWS, or CI/CD is a plus. You will collaborate with product engineers to design scalable APIs and crisp user interfaces.`;

export default function AtsView({ profile, settings, planTier, onSaveJob, onOpenPro }: Props) {
  const [company, setCompany] = useState('NovaStack Labs');
  const [role, setRole] = useState('Software Engineering Intern');
  const [url, setUrl] = useState('');
  const [jd, setJd] = useState(SAMPLE_JD);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [source, setSource] = useState('');

  const isPro = isProPlan(planTier);
  const usage = getDailyUsage();

  async function handleAnalyze() {
    if (!canCheckAts(planTier)) {
      const msg = `Daily ATS check limit exceeded (${FREE_LIMITS.maxAtsChecksPerDay}/${FREE_LIMITS.maxAtsChecksPerDay} checks used today). Subscribe to ₹99/mo or ₹149/2 mo for unlimited checks.`;
      setSavedNotice(msg);
      onOpenPro(msg);
      return;
    }

    const resumeText = [profile.resumeText, profile.skills.join(', '), profile.summary].join('\n').trim();
    if (!resumeText || jd.trim().length < 15) return;

    setLoading(true);
    setSavedNotice('');
    try {
      const serverRes = await apiMatch(settings.apiBaseUrl, resumeText, jd);
      setResult(serverRes);
      setSource('Express API');
      if (!isPro) recordAtsCheck();
    } catch {
      setResult(computeLocalMatch(resumeText, jd));
      setSource('Local engine');
      if (!isPro) recordAtsCheck();
    } finally {
      setLoading(false);
    }
  }

  async function handleTrack() {
    await onSaveJob({
      company: company.trim() || 'Company',
      role: role.trim() || 'Software Intern',
      url: url.trim(),
      location: '',
      status: 'saved',
      matchScore: result?.score ?? null,
      notes: result?.missingSkills.length ? `Missing: ${result.missingSkills.slice(0, 4).join(', ')}` : 'Analyzed in ATS Studio',
    });
    setSavedNotice(`Saved "${role || 'Role'}" at ${company || 'Company'} to your Tracker!`);
  }

  const radius = 50;
  const circ = 2 * Math.PI * radius;
  const offset = result ? circ - (result.score / 100) * circ : circ;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">ATS Analyzer</p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
          Check your match before applying.
        </h1>
        <p className="mt-1 text-[14.5px] text-[#6e6e73]">
          Uses skill taxonomy normalization (~100+ tech terms) and TF-IDF cosine similarity against your parsed resume.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)] space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className="rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <input
              className="rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              placeholder="Role Title"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>
          <input
            className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:bg-white focus:outline-none"
            placeholder="Job URL (optional)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <textarea
            className="min-h-[210px] w-full resize-none rounded-2xl border border-black/10 bg-[#fbfbfd] p-4 text-[13.5px] leading-relaxed focus:border-[#0071e3] focus:bg-white focus:outline-none"
            placeholder="Paste the full job description here…"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
          />
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || jd.trim().length < 15}
            className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-3 text-[14px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.24)] transition hover:bg-[#0077ed] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Run ATS Match
          </button>
          <p className="text-center text-[11.5px] text-[#86868b]">
            {isPro
              ? 'Pro Plan · Unlimited ATS checks'
              : `Free Plan · ${Math.max(0, FREE_LIMITS.maxAtsChecksPerDay - usage.atsChecks)}/${FREE_LIMITS.maxAtsChecksPerDay} checks left today`}
          </p>
        </div>

        <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
          {!result ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#0071e3]">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-[17px] font-bold text-[#1d1d1f]">Ready to analyze</p>
              <p className="mt-1 max-w-[260px] text-[13px] text-[#6e6e73]">
                Click “Run ATS Match” to compare your resume skills against this job description.
              </p>
            </div>
          ) : (
            <div className="space-y-5 animate-pop-in">
              <div className="flex items-center gap-5">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                  <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={radius} fill="none" stroke="#ececef" strokeWidth="8" />
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="#0071e3"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                      style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                  </svg>
                  <span className="absolute font-display text-[26px] font-bold text-[#1d1d1f]">{result.score}%</span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868b]">
                    Via {source}
                  </p>
                  <p className="mt-0.5 font-display text-[20px] font-bold text-[#1d1d1f]">
                    {result.score >= 80 ? 'Strong Match' : result.score >= 60 ? 'Good Match' : 'Needs Tailoring'}
                  </p>
                  <div className="mt-1.5 flex gap-3 font-mono text-[11.5px] text-[#6e6e73]">
                    <span>Skills {result.keywordCoverage}%</span>
                    <span>Text {result.cosineSimilarity}%</span>
                  </div>
                </div>
              </div>

              {result.matchedSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                    Matched ({result.matchedSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.matchedSkills.map((s) => (
                      <span key={s} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.missingSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                    Missing ({result.missingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.missingSkills.map((s) => (
                      <span key={s} className="rounded-full bg-amber-50 px-2.5 py-1 text-[11.5px] font-medium text-amber-800">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[#f5f5f7] p-4 text-[12.5px] leading-relaxed text-[#424245]">
                {result.suggestions[0]}
              </div>

              <button
                type="button"
                onClick={handleTrack}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black/10 bg-white py-2.5 text-[13px] font-semibold text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
              >
                <BookmarkPlus className="h-4 w-4 text-[#0071e3]" />
                Save Job to Tracker
              </button>

              {savedNotice && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {savedNotice}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
