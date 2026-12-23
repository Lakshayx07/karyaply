import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, RotateCcw, Sparkles } from 'lucide-react';

interface DemoField {
  label: string;
  placeholder: string;
  value: string;
  confidence: string;
}

const DEMO_FIELDS: DemoField[] = [
  { label: 'Full Name', placeholder: 'Enter your name', value: 'Aarav Sharma', confidence: '98%' },
  { label: 'Email Address', placeholder: 'you@college.edu', value: 'aarav.sharma@university.edu', confidence: '99%' },
  { label: 'Phone Number', placeholder: '+91 00000 00000', value: '+91 98765 43210', confidence: '97%' },
  { label: 'GitHub Profile', placeholder: 'github.com/username', value: 'https://github.com/aaravsharma', confidence: '99%' },
  { label: 'University / College', placeholder: 'Your institute', value: 'Rishihood University', confidence: '95%' },
  { label: 'CGPA & Graduation Year', placeholder: 'e.g. 8.8 · 2027', value: '8.82 · Class of 2027', confidence: '96%' },
];

export default function InteractiveDemo() {
  const [filledCount, setFilledCount] = useState(0);
  const [running, setRunning] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  function clearTimers() {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }

  function handleAutofill() {
    clearTimers();
    setRunning(true);
    setFilledCount(0);

    DEMO_FIELDS.forEach((_, index) => {
      const id = window.setTimeout(() => {
        setFilledCount(index + 1);
        if (index === DEMO_FIELDS.length - 1) {
          setRunning(false);
        }
      }, 170 * (index + 1));
      timersRef.current.push(id);
    });
  }

  function handleUndo() {
    clearTimers();
    setRunning(false);
    setFilledCount(0);
  }

  const isDone = filledCount === DEMO_FIELDS.length && !running;

  return (
    <div
      className="mx-auto mt-14 max-w-[940px] animate-scale-in"
      style={{ animationDelay: '340ms' }}
    >
      <div className="relative overflow-hidden rounded-[30px] border border-black/[0.08] bg-[#f5f5f7]/90 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.18)] backdrop-blur-sm">
        {/* Browser chrome */}
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-white/90 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="hidden rounded-full bg-[#f5f5f7] px-5 py-1 font-mono text-[11px] text-[#6e6e73] sm:block">
            careers.acme.dev/swe-intern/apply
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#86868b]">
            <span className={`h-1.5 w-1.5 rounded-full ${isDone ? 'bg-emerald-500' : running ? 'animate-pulse bg-[#0071e3]' : 'bg-[#a1a1a6]'}`} />
            {isDone ? 'Filled' : running ? 'Filling…' : 'Interactive'}
          </span>
        </div>

        {/* Mock page body */}
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_296px]">
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] sm:p-6">
            <div className="mb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Acme Labs</p>
              <h3 className="mt-1 font-display text-[21px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
                Software Engineering Intern
              </h3>
              <p className="mt-0.5 text-[13px] text-[#6e6e73]">Bengaluru · Summer 2027</p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {DEMO_FIELDS.map((field, idx) => {
                const isFilled = idx < filledCount;
                const isActive = running && idx === filledCount;
                return (
                  <div key={field.label}>
                    <label className="mb-1 block text-[11.5px] font-medium text-[#424245]">
                      {field.label}
                    </label>
                    <div
                      className={`relative overflow-hidden rounded-xl border px-3 py-2 text-[13px] transition-all duration-300 ${
                        isFilled
                          ? 'scale-[1.01] border-[#0071e3]/45 bg-[#0071e3]/[0.045] font-medium text-[#1d1d1f] shadow-[0_0_0_3px_rgba(0,113,227,0.08)]'
                          : isActive
                          ? 'border-[#0071e3]/30 bg-white text-[#a1a1a6]'
                          : 'border-black/10 bg-[#fbfbfd] text-[#a1a1a6]'
                      }`}
                    >
                      <span className={isFilled ? 'inline-block animate-pop-in' : ''}>
                        {isFilled ? field.value : field.placeholder}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Floating Karyaply Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_14px_38px_rgba(0,0,0,0.07)]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-white shadow-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="font-display text-[13px] font-bold leading-none text-[#1d1d1f]">Karyaply</p>
                    <p className="mt-0.5 text-[10.5px] text-[#86868b]">
                      {filledCount}/{DEMO_FIELDS.length} fields filled
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                  88% ATS
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {DEMO_FIELDS.slice(0, 4).map((f, idx) => {
                  const isFilled = idx < filledCount;
                  return (
                    <div
                      key={f.label}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 transition-colors duration-300 ${
                        isFilled ? 'bg-[#0071e3]/[0.06]' : 'bg-[#f5f5f7]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full transition-all duration-300 ${
                            isFilled ? 'scale-100 bg-[#0071e3] text-white' : 'scale-90 bg-black/10 text-transparent'
                          }`}
                        >
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        <span className="text-[11.5px] font-medium text-[#1d1d1f]">{f.label}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#6e6e73]">{f.confidence}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {!isDone && !running ? (
                <button
                  type="button"
                  onClick={handleAutofill}
                  className="btn-sheen w-full rounded-full bg-[#0071e3] py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.28)] transition hover:bg-[#0077ed] active:scale-[0.98]"
                >
                  Try Autofill Preview
                </button>
              ) : running ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3]/90 py-2.5 text-[13px] font-semibold text-white"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Autofilling…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-black/10 bg-[#f5f5f7] py-2.5 text-[13px] font-medium text-[#1d1d1f] transition hover:bg-black/[0.06] active:scale-[0.98]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Undo Fill
                </button>
              )}
              <p className="text-center text-[10.5px] text-[#86868b]">
                Review before submitting · Never auto-submits
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
