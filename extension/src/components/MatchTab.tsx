import { useState } from 'react';
import { Copy, Check, FileText, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { generateAnswer } from '../lib/aiHelper';
import { fetchServerMatch } from '../lib/api';
import { computeLocalAtsMatch } from '../lib/atsMatcher';
import type { AppSettings, MatchResult, PageContext, UserProfile } from '../types';

interface Props {
  profile: UserProfile;
  settings: AppSettings;
}

export default function MatchTab({ profile, settings }: Props) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [jd, setJd] = useState('');
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [question, setQuestion] = useState('Why do you want to join this company?');
  const [answer, setAnswer] = useState('');
  const [providerUsed, setProviderUsed] = useState('');
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [copied, setCopied] = useState(false);

  async function pullFromPage() {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    try {
      const res = (await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_JD' })) as {
        ok: boolean;
        context: PageContext;
      };
      if (res?.ok && res.context) {
        setCompany(res.context.company);
        setRole(res.context.role);
        setJd(res.context.description);
      }
    } catch {
      // ignore if tab has no content script
    }
  }

  async function handleMatch() {
    const resumeText = [profile.resumeText, profile.skills.join(', '), profile.summary].join('\n').trim();
    if (!resumeText || jd.trim().length < 10) return;

    setLoadingMatch(true);
    try {
      const result = await fetchServerMatch(settings.apiBaseUrl, resumeText, jd);
      setMatch(result);
    } catch {
      setMatch(computeLocalAtsMatch(resumeText, jd));
    } finally {
      setLoadingMatch(false);
    }
  }

  async function handleGenerate() {
    if (!question.trim()) return;
    setLoadingAi(true);
    try {
      const res = await generateAnswer({
        question,
        profile,
        settings,
        company,
        role,
        jobDescription: jd,
      });
      setAnswer(res.answer);
      setProviderUsed(res.providerUsed);
    } finally {
      setLoadingAi(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-3">
      <div className="apple-card space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[#1d1d1f]">ATS Keyword Match</h2>
          <button onClick={pullFromPage} className="apple-btn-secondary px-2.5 py-1 text-[11px]">
            <FileText className="h-3 w-3" />
            Pull Tab JD
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input className="apple-input" placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
          <input className="apple-input" placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} />
        </div>

        <textarea
          className="apple-input min-h-[82px] resize-none"
          placeholder="Paste the job description here (or click Pull Tab JD)..."
          value={jd}
          onChange={(e) => setJd(e.target.value)}
        />

        <button onClick={handleMatch} disabled={loadingMatch || jd.trim().length < 10} className="apple-btn-primary w-full">
          {loadingMatch ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Analyze Match
        </button>

        {match && (
          <div className="space-y-2.5 rounded-2xl bg-[#f5f5f7] p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#6e6e73]">ATS Alignment</p>
                <p className="text-[24px] font-semibold tracking-tight text-[#1d1d1f]">{match.score}%</p>
              </div>
              <div className="text-right text-[11px] text-[#6e6e73]">
                <p>Skills: {match.keywordCoverage}%</p>
                <p>Text sim: {match.cosineSimilarity}%</p>
              </div>
            </div>

            {match.matchedSkills.length > 0 && (
              <div>
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700">Matched</p>
                <div className="flex flex-wrap gap-1">
                  {match.matchedSkills.map((s) => (
                    <span key={s} className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-medium text-emerald-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {match.missingSkills.length > 0 && (
              <div>
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-amber-700">Missing</p>
                <div className="flex flex-wrap gap-1">
                  {match.missingSkills.map((s) => (
                    <span key={s} className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-medium text-amber-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {match.suggestions[0] && (
              <p className="text-[11px] leading-relaxed text-[#424245]">{match.suggestions[0]}</p>
            )}
          </div>
        )}
      </div>

      <div className="apple-card space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[#1d1d1f]">AI Answer Draft</h2>
          <span className="text-[10.5px] text-[#86868b]">
            {settings.aiApiKey ? settings.aiProvider.toUpperCase() : 'Template / Server'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          {['Why do you want to join this company?', 'Tell me about yourself', 'Write a short cover letter'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setQuestion(preset)}
              className="rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[10.5px] text-[#424245] hover:bg-black/[0.08]"
            >
              {preset.replace('Write a short ', '').replace('do you want to ', '')}
            </button>
          ))}
        </div>

        <textarea
          className="apple-input min-h-[54px] resize-none"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />

        <button onClick={handleGenerate} disabled={loadingAi} className="apple-btn-primary w-full">
          {loadingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          Generate Answer
        </button>

        {answer && (
          <div className="rounded-2xl bg-[#f5f5f7] p-3">
            <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-[#1d1d1f]">{answer}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wide text-[#86868b]">via {providerUsed}</span>
              <button onClick={handleCopy} className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0071e3]">
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
