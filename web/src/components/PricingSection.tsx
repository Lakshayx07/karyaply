import { useState } from 'react';
import { Check, Crown, Sparkles, X } from 'lucide-react';
import type { PlanTier } from '../lib/storage';

interface PricingProps {
  currentPlan: PlanTier;
  onStartFree: () => void;
  onSelectPlan: (plan: 'pro_99' | 'pro_149') => void;
}

const PLANS: Array<{
  id: PlanTier;
  name: string;
  price: string;
  period: string;
  badge?: string;
  savings?: string;
  tagline: string;
  features: string[];
  cta: string;
  highlight: boolean;
}> = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: 'forever',
    tagline: 'Try Karyaply with daily limits before upgrading.',
    features: [
      'View & apply to 5 matched companies',
      '3 ATS score checks per day',
      '3 resume uploads per day',
      'Basic Remark & Solution feedback',
      'Up to 15 tracked applications',
      'Local-first privacy & PDF validation',
    ],
    cta: 'Continue Free',
    highlight: false,
  },
  {
    id: 'pro_99',
    name: 'Pro Monthly',
    price: '₹99',
    period: '/ month',
    badge: 'Most Flexible',
    tagline: 'Unlimited power for active internship & placement hunting.',
    features: [
      'All matched companies unlocked to apply',
      'Unlimited ATS score checks every day',
      'Unlimited resume uploads',
      'Full Remark, Solution & copyable rewrites',
      'AI Answer & Cover Letter Studio',
      'Unlimited Kanban tracker + CSV export',
      'Multi-device cloud sync',
    ],
    cta: 'Choose ₹99 / mo',
    highlight: false,
  },
  {
    id: 'pro_149',
    name: 'Pro 2 Months',
    price: '₹149',
    period: '/ 2 months',
    badge: 'Best Value',
    savings: 'Save ₹49 (₹74.5/mo)',
    tagline: 'Same unlimited Pro benefits for 2 full months at a discount.',
    features: [
      'Everything in the ₹99/month plan',
      '2 full months validity (25% off)',
      'All matched companies unlocked',
      'Unlimited ATS checks & resume uploads',
      'Priority Direct Partner / Campus drives',
      'Early access to new AI tools & templates',
    ],
    cta: 'Choose ₹149 / 2 mo',
    highlight: true,
  },
];

export function PricingSection({ currentPlan, onStartFree, onSelectPlan }: PricingProps) {
  return (
    <section id="plans" className="bg-[#f5f5f7] px-5 py-24 sm:px-6">
      <div className="mx-auto max-w-[1040px]">
        <div className="mx-auto max-w-[600px] text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
            Plans
          </p>
          <h2 className="mt-2 font-display text-[32px] font-bold leading-[1.08] tracking-[-0.035em] text-[#1d1d1f] sm:text-[42px]">
            Simple student pricing.
          </h2>
          <p className="mt-3 text-[15.5px] leading-[1.6] text-[#6e6e73]">
            Start free with daily limits. Upgrade anytime for unlimited companies, ATS checks, and resume uploads. Razorpay checkout coming soon.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`card-lift flex flex-col justify-between rounded-3xl border bg-white p-7 ${
                  plan.highlight
                    ? 'border-[#0071e3]/40 shadow-[0_20px_56px_-22px_rgba(0,113,227,0.28)]'
                    : 'border-black/[0.06]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-[17px] font-bold text-[#1d1d1f]">
                      {plan.id !== 'free' && <Crown className="h-4 w-4 text-[#0071e3]" />}
                      {plan.name}
                    </span>
                    {plan.badge && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          plan.highlight
                            ? 'bg-[#0071e3] text-white'
                            : 'bg-[#0071e3]/10 text-[#0071e3]'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-[40px] font-bold leading-none tracking-[-0.04em] text-[#1d1d1f]">
                      {plan.price}
                    </span>
                    <span className="text-[13px] text-[#6e6e73]">{plan.period}</span>
                  </div>
                  {plan.savings && (
                    <p className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {plan.savings}
                    </p>
                  )}
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#6e6e73]">{plan.tagline}</p>

                  <ul className="mt-6 space-y-2.5 border-t border-black/[0.06] pt-5 text-[12.5px] text-[#424245]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (plan.id === 'free') onStartFree();
                    else onSelectPlan(plan.id);
                  }}
                  className={`btn-sheen mt-7 w-full rounded-full py-2.5 text-[13px] font-semibold transition active:scale-[0.98] ${
                    isCurrent
                      ? 'bg-emerald-50 text-emerald-700'
                      : plan.highlight
                      ? 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
                      : 'bg-[#1d1d1f] text-white hover:bg-black/80'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : plan.cta}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface UpgradeModalProps {
  open: boolean;
  currentPlan: PlanTier;
  selectedPlan?: 'pro_99' | 'pro_149';
  limitMessage?: string;
  onClose: () => void;
  onActivatePlan: (plan: PlanTier) => void;
}

export function ProUpgradeModal({
  open,
  currentPlan,
  selectedPlan = 'pro_149',
  limitMessage,
  onClose,
  onActivatePlan,
}: UpgradeModalProps) {
  const [chosen, setChosen] = useState<'pro_99' | 'pro_149'>(selectedPlan);
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[470px] animate-pop-in rounded-[28px] border border-black/[0.08] bg-white p-7 shadow-[0_32px_90px_rgba(0,0,0,0.22)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
              <Sparkles className="h-3.5 w-3.5" />
              Upgrade Karyaply
            </p>
            <h3 className="mt-1 font-display text-[22px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
              {limitMessage ? 'Daily limit reached' : 'Unlock unlimited access'}
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[#6e6e73]">
              {limitMessage || 'Choose a student plan below to unlock all companies, unlimited ATS checks, and unlimited resume uploads.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#86868b] hover:bg-[#f5f5f7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Plan picker */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setChosen('pro_99')}
            className={`rounded-2xl border p-4 text-left transition ${
              chosen === 'pro_99' ? 'border-[#0071e3] bg-[#0071e3]/[0.04]' : 'border-black/10 bg-[#fbfbfd]'
            }`}
          >
            <p className="text-[12px] font-semibold text-[#6e6e73]">Monthly</p>
            <p className="mt-1 font-display text-[24px] font-bold text-[#1d1d1f]">₹99</p>
            <p className="text-[11px] text-[#86868b]">1 month unlimited</p>
          </button>
          <button
            type="button"
            onClick={() => setChosen('pro_149')}
            className={`relative rounded-2xl border p-4 text-left transition ${
              chosen === 'pro_149' ? 'border-[#0071e3] bg-[#0071e3]/[0.04]' : 'border-black/10 bg-[#fbfbfd]'
            }`}
          >
            <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-bold text-emerald-800">
              Best Value
            </span>
            <p className="text-[12px] font-semibold text-[#6e6e73]">2 Months</p>
            <p className="mt-1 font-display text-[24px] font-bold text-[#1d1d1f]">₹149</p>
            <p className="text-[11px] text-emerald-700 font-medium">Save ₹49 · ₹74.5/mo</p>
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-[#f5f5f7] p-3.5 text-[12px] leading-relaxed text-[#424245]">
          <strong className="text-[#1d1d1f]">Razorpay integration coming soon:</strong> Payment checkout will be attached here shortly. You can activate a demo preview right now to test unlimited features.
        </div>

        {!joined ? (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) setJoined(true);
            }}
          >
            <input
              type="email"
              required
              placeholder="Notify me when Razorpay is live"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 rounded-full border border-black/10 px-4 py-2 text-[12.5px] focus:border-[#0071e3] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#1d1d1f] px-4 py-2 text-[12px] font-semibold text-white"
            >
              Notify
            </button>
          </form>
        ) : (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-700">
            Saved! We’ll notify {email} when Razorpay checkout goes live.
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onActivatePlan(chosen);
              onClose();
            }}
            className="btn-sheen flex-1 rounded-full bg-[#0071e3] py-2.5 text-[13px] font-semibold text-white hover:bg-[#0077ed]"
          >
            Activate {chosen === 'pro_99' ? '₹99/mo' : '₹149/2mo'} Preview
          </button>
          {currentPlan !== 'free' && (
            <button
              type="button"
              onClick={() => {
                onActivatePlan('free');
                onClose();
              }}
              className="rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-medium text-[#6e6e73] hover:bg-[#f5f5f7]"
            >
              Back to Free
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
