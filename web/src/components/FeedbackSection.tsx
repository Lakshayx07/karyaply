import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Lock, Star } from 'lucide-react';
import { apiSubmitFeedback } from '../lib/api';
import type { AuthUser } from '../types/app';

export interface PendingFeedback {
  rating: number;
  comment: string;
}

interface Props {
  apiBaseUrl: string;
  authToken: string;
  user: AuthUser | null;
  pendingAutoSubmit: PendingFeedback | null;
  onClearPendingAutoSubmit: () => void;
  onRequireLogin: (pending: PendingFeedback) => void;
  onSessionExpired: (pending: PendingFeedback) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs work',
  2: 'Okay',
  3: 'Good',
  4: 'Really good',
  5: 'Loved it!',
};

export default function FeedbackSection({
  apiBaseUrl,
  authToken,
  user,
  pendingAutoSubmit,
  onClearPendingAutoSubmit,
  onRequireLogin,
  onSessionExpired,
}: Props) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [sentMeta, setSentMeta] = useState<{
    emailStatus: 'sent' | 'not_configured' | 'failed';
    preview: string;
  } | null>(null);

  const activeStars = hovered || rating;

  async function doSend(stars: number, text: string, token: string, currentUser: AuthUser) {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiSubmitFeedback(apiBaseUrl, token, {
        rating: stars,
        comment: text.trim(),
        userName: currentUser.name,
        userEmail: currentUser.email,
      });

      setRating(stars);
      setComment(text);
      setSentMeta({
        emailStatus: res.emailStatus,
        preview: res.formattedMessage,
      });
      setSent(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send feedback.';
      // If session token is missing/expired/local-demo, prompt a fresh login and auto-retry!
      if (/invalid|expired|missing|authorization|401/i.test(message)) {
        onSessionExpired({ rating: stars, comment: text });
        return;
      }
      setError(`Could not deliver feedback: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (pendingAutoSubmit && user && authToken) {
      const { rating: r, comment: c } = pendingAutoSubmit;
      onClearPendingAutoSubmit();
      doSend(r, c, authToken, user);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAutoSubmit, user, authToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError('Tap a star rating first.');
      return;
    }

    if (!user || !authToken || authToken === 'local-demo-token') {
      onRequireLogin({ rating, comment });
      return;
    }

    await doSend(rating, comment, authToken, user);
  }

  return (
    <div className="mx-auto mt-16 max-w-[560px] rounded-3xl border border-black/[0.06] bg-[#fbfbfd] p-7 text-center sm:p-8">
      {sent ? (
        <div className="animate-pop-in py-2">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
          <h3 className="mt-3 font-display text-[20px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            Thank you for your feedback!
          </h3>
          {sentMeta?.preview && (
            <p className="mx-auto mt-2.5 max-w-[460px] rounded-xl bg-white px-4 py-2.5 text-[13px] font-medium leading-relaxed text-[#1d1d1f] shadow-sm">
              {sentMeta.preview}
            </p>
          )}
          <p className="mt-2.5 text-[12.5px] text-[#6e6e73]">
            {sentMeta?.emailStatus === 'sent'
              ? 'Email delivered to collageadda1@gmail.com.'
              : sentMeta?.emailStatus === 'failed'
              ? 'Saved in database, but email delivery failed (check server logs / Resend key).'
              : 'Saved in database. Configure RESEND_API_KEY in server/.env for email delivery.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setSentMeta(null);
              setRating(0);
              setComment('');
            }}
            className="mt-5 rounded-full border border-black/10 bg-white px-4 py-2 text-[12px] font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
          >
            Send another note
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
            Quick Feedback
          </p>
          <h3 className="mt-1.5 font-display text-[22px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
            How much do you like Karyaply?
          </h3>
          <p className="mt-1 text-[13.5px] text-[#6e6e73]">
            Your rating and written review are emailed directly to our team.
          </p>

          <div className="mt-5 flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= activeStars;
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={`Rate ${value} out of 5`}
                  onMouseEnter={() => setHovered(value)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => {
                    setRating(value);
                    setError('');
                  }}
                  className="rounded-full p-1 transition-transform duration-150 hover:scale-110 active:scale-95"
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      filled ? 'fill-amber-400 text-amber-400' : 'text-black/15'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <p className="mt-2 h-5 text-[12.5px] font-medium text-[#424245]">
            {activeStars ? RATING_LABELS[activeStars] : ''}
          </p>

          <textarea
            className="mt-3 min-h-[82px] w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-[13.5px] text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:border-[#0071e3] focus:outline-none focus:ring-4 focus:ring-[#0071e3]/10 transition"
            placeholder="Write your review or suggestion…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          {error && (
            <p className="mt-2.5 rounded-xl bg-red-50 px-3.5 py-2 text-[12px] font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-sheen mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_6px_18px_rgba(0,113,227,0.22)] transition hover:bg-[#0077ed] active:scale-[0.98] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {user && authToken !== 'local-demo-token' ? 'Send Feedback' : 'Sign in & Send Feedback'}
          </button>

          {(!user || authToken === 'local-demo-token') && (
            <p className="mt-2.5 inline-flex items-center justify-center gap-1 text-[11.5px] text-[#86868b]">
              <Lock className="h-3 w-3" />
              Login required so we can include your name with your rating.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
