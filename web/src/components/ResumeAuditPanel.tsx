import { useState } from 'react';
import { Check, CheckCircle2, Copy, Lightbulb, TrendingUp } from 'lucide-react';
import type { auditResumeText } from '../lib/resumeAudit';

interface Props {
  audit: ReturnType<typeof auditResumeText>;
  isPro: boolean;
  sampleResume: boolean;
  onOpenPro: (message?: string) => void;
}

export default function ResumeAuditPanel({ audit, isPro, sampleResume, onOpenPro }: Props) {
  const [copiedId, setCopiedId] = useState('');
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (audit.score / 100) * circ;
  const scoreColor = audit.score >= 80 ? '#10b981' : audit.score >= 60 ? '#0071e3' : '#f59e0b';

  return (
    <>
      {audit.wordCount === 0 ? (
        <p role="status" className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          No readable resume text is available. Use Upload to add a text-based PDF or a text file before running this check.
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-6 rounded-3xl bg-[#f5f5f7] p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
            <div className="relative mx-auto flex h-36 w-36 items-center justify-center sm:mx-0">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
                <circle cx="66" cy="66" r={radius} fill="none" stroke="#e4e4e7" strokeWidth="10" />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <div className="absolute text-center">
                <span className="font-display text-[32px] font-bold leading-none tracking-[-0.04em] text-[#1d1d1f]">
                  {audit.score}
                </span>
                <p className="mt-0.5 text-[11px] font-semibold text-[#6e6e73]">/ 100</p>
              </div>
            </div>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                  audit.score >= 80
                    ? 'bg-emerald-100 text-emerald-800'
                    : audit.score >= 60
                    ? 'bg-blue-100 text-[#0071e3]'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                {audit.grade}
              </span>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#424245]">
                Karyaply checks the text extracted from {sampleResume ? 'the sample resume' : 'your resume'}
                {' '}against its own checklist. This score does not predict the outcome of an employer’s screening process.
              </p>

              {/* Transparent rubric telemetry */}
              <div className="mt-3 flex flex-wrap gap-2 text-[11.5px] font-medium text-[#424245]">
                <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">
                  {audit.wordCount} words
                </span>
                <span className="rounded-full bg-white px-2.5 py-1 shadow-sm">
                  {audit.metricsCount} number or measure references
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 shadow-sm ${
                    audit.weakPhrasesFound.length > 0 ? 'bg-red-50 text-red-700' : 'bg-white text-emerald-700'
                  }`}
                >
                  {audit.weakPhrasesFound.length} weak phrase{audit.weakPhrasesFound.length === 1 ? '' : 's'}
                </span>
              </div>

              {/* Category bars */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {audit.breakdown.map((b) => (
                  <div key={b.label}>
                    <div className="mb-1 flex justify-between text-[11.5px] font-medium text-[#424245]">
                      <span>{b.label}</span>
                      <span className="font-mono text-[#6e6e73]">{b.score}/{b.max}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-[#0071e3] transition-all duration-500"
                        style={{ width: `${(b.score / b.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actionable Feedback BELOW ATS Score */}
          {audit.improvements.length > 0 && (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
                  Points to improve ({audit.improvements.length})
                </h3>
                <span className="text-[12px] font-medium text-[#6e6e73]">
                  Based on extracted resume text
                </span>
              </div>
              <div className="mt-4 divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-white">
                {audit.improvements.map((item) => (
                  <div key={item.id} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            item.severity === 'high' ? 'bg-red-500' : 'bg-[#0071e3]'
                          }`}
                        />
                        <p className="font-display text-[15px] font-bold tracking-[-0.015em] text-[#1d1d1f]">
                          {item.title}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          item.severity === 'high'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-[#f5f5f7] text-[#6e6e73]'
                        }`}
                      >
                        {item.severity === 'high' ? 'High impact' : item.category}
                      </span>
                    </div>

                    <p className="mt-2.5 pl-[18px] text-[13.5px] leading-[1.6] text-[#6e6e73]">
                      <strong className="font-semibold text-[#1d1d1f]">Remark: </strong>
                      {item.remark}
                    </p>

                    <div className="mt-2.5 ml-[18px] border-l-2 border-[#0071e3]/40 pl-3.5 text-[13.5px] leading-[1.6] text-[#1d1d1f]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0071e3]">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Solution:
                      </span>{' '}
                      {item.solution}
                    </div>

                    {item.evidence && (
                      <div className="ml-[18px] mt-3 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                        <p className="font-semibold text-slate-900">From your resume</p>
                        <blockquote className="mt-1 whitespace-pre-wrap break-words">{item.evidence}</blockquote>
                      </div>
                    )}

                    {item.rewrite && (
                      isPro ? (
                        <div className="ml-[18px] mt-3 rounded-xl bg-blue-50 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-blue-950">Suggested wording</p>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!item.rewrite) return;
                                await navigator.clipboard.writeText(item.rewrite);
                                setCopiedId(item.id);
                                setTimeout(() => setCopiedId(''), 1500);
                              }}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-blue-950 hover:bg-blue-100"
                            >
                              {copiedId === item.id ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                              {copiedId === item.id ? 'Copied' : 'Copy rewrite'}
                            </button>
                          </div>
                          <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-blue-950">{item.rewrite}</pre>
                        </div>
                      ) : (
                        <div className="ml-[18px] mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <p className="text-sm text-slate-700">A rewrite is available using details from your resume.</p>
                          <button
                            type="button"
                            onClick={() => onOpenPro('Preview Pro to see copyable rewrites based on the text in your resume.')}
                            className="k-secondary"
                          >
                            Unlock rewrite
                          </button>
                        </div>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {audit.strengths.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {audit.strengths.map((str) => (
                <span key={str} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {str}
                </span>
              ))}
            </div>
          )}

        </>
      )}
    </>
  );
}
