import { useState } from 'react';
import { Check, Copy, Loader2, Wand2 } from 'lucide-react';
import { generateTailoredAnswer } from '../../lib/aiHelper';
import type { UserProfile, WebSettings } from '../../types/app';

interface Props {
  profile: UserProfile;
  settings: WebSettings;
}

const PRESETS = [
  'Why do you want to join this company?',
  'Tell me about yourself.',
  'Write a short cover letter for this role.',
  'Describe a technical project you are proud of.',
];

export default function AiStudioView({ profile, settings }: Props) {
  const [company, setCompany] = useState('Atlassian');
  const [role, setRole] = useState('Software Engineering Intern');
  const [jd, setJd] = useState('');
  const [question, setQuestion] = useState(PRESETS[0]);
  const [answer, setAnswer] = useState('');
  const [providerUsed, setProviderUsed] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const res = await generateTailoredAnswer({
        question,
        company,
        role,
        jobDescription: jd,
        profile,
        settings,
      });
      setAnswer(res.answer);
      setProviderUsed(res.providerUsed);
    } finally {
      setLoading(false);
    }
  }

  async function copyAnswer() {
    await navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">AI Answer Studio</p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.03em] text-[#1d1d1f] sm:text-[34px]">
          Tailored answers, zero fluff.
        </h1>
        <p className="mt-1 text-[14.5px] text-[#6e6e73]">
          Uses your Gemini or OpenAI key when configured — or falls back cleanly to smart offline templates.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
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
              placeholder="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setQuestion(p)}
                className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
                  question === p ? 'bg-[#1d1d1f] text-white' : 'bg-[#f5f5f7] text-[#424245] hover:bg-black/[0.08]'
                }`}
              >
                {p.replace(' for this role.', '').replace('you are proud of.', '').slice(0, 32)}
              </button>
            ))}
          </div>

          <textarea
            className="min-h-[82px] w-full resize-none rounded-2xl border border-black/10 bg-[#fbfbfd] p-3.5 text-[13.5px] focus:border-[#0071e3] focus:bg-white focus:outline-none"
            placeholder="Application question…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />

          <textarea
            className="min-h-[90px] w-full resize-none rounded-2xl border border-black/10 bg-[#fbfbfd] p-3.5 text-[13.5px] focus:border-[#0071e3] focus:bg-white focus:outline-none"
            placeholder="Optional JD snippet for tighter tailoring…"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
          />

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-3 text-[14px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.24)] transition hover:bg-[#0077ed]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            Generate Answer
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.025)]">
          {answer ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071e3]">
                    Generated Draft
                  </span>
                  <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 font-mono text-[10.5px] uppercase text-[#6e6e73]">
                    via {providerUsed}
                  </span>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-[14.5px] leading-[1.7] text-[#1d1d1f] animate-pop-in">
                  {answer}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-black/[0.06] pt-4">
                <span className="text-[12px] text-[#86868b]">
                  {answer.trim().split(/\s+/).length} words
                </span>
                <button
                  type="button"
                  onClick={copyAnswer}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-black/80"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy answer'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#0071e3]">
                <Wand2 className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-[17px] font-bold text-[#1d1d1f]">Your draft appears here</p>
              <p className="mt-1 max-w-[260px] text-[13px] text-[#6e6e73]">
                Pick a preset or type any application question, then click Generate Answer.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
