import { CheckCircle2, Search, Sparkles, X } from 'lucide-react';
import type { PlatformOption } from '../lib/platform';

interface Props {
  platform: PlatformOption | null;
  installed: boolean;
  onClose: () => void;
}

export default function DownloadModal({ platform, installed, onClose }: Props) {
  if (!platform) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md transition-opacity"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[470px] animate-pop-in rounded-[28px] border border-black/[0.08] bg-white p-7 shadow-[0_32px_90px_rgba(0,0,0,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
              <Sparkles className="h-3.5 w-3.5" />
              {platform.name} Web App
            </p>
            <h3 className="mt-1 font-display text-[23px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
              {installed ? 'Karyaply is installed!' : `Add Karyaply to ${platform.name}`}
            </h3>
            <p className="mt-1 text-[13.5px] text-[#6e6e73]">
              No extension zip needed — installs the website directly as a standalone app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-[#86868b] transition hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {installed ? (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="mt-2.5 text-[14px] font-semibold text-emerald-900">
              Ready in your launcher
            </p>
            <p className="mt-1 text-[12.5px] text-emerald-800">{platform.launchHint}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <ol className="space-y-3 text-[13px] text-[#424245]">
              {platform.chromeSteps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3]/10 font-display text-[12px] font-bold text-[#0071e3]">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            <div className="rounded-2xl bg-[#f5f5f7] p-4">
              <p className="text-[12px] font-semibold text-[#1d1d1f]">{platform.altLabel}</p>
              <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-[#6e6e73]">
                {platform.altSteps.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/[0.04] px-4 py-3 text-[12px] text-[#1d1d1f]">
              <Search className="h-4 w-4 shrink-0 text-[#0071e3]" />
              <span>{platform.launchHint}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-sheen mt-6 w-full rounded-full bg-[#0071e3] py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#0077ed]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
