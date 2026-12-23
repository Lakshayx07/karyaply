import { useEffect, useRef, useState } from 'react';
import { Loader2, Mail, ShieldCheck, X } from 'lucide-react';
import { apiGoogleDemoLogin, apiGoogleLogin, apiLogin, apiRegister } from '../lib/api';
import type { AuthUser, UserProfile } from '../types/app';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (opts: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
          disableAutoSelect?: () => void;
        };
      };
    };
  }
}

interface Props {
  open: boolean;
  apiBaseUrl: string;
  profile: UserProfile;
  reason?: string;
  onClose: () => void;
  onSuccess: (token: string, user: AuthUser) => void;
}

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';

function GoogleLogo() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthModal({
  open,
  apiBaseUrl,
  profile,
  reason = 'Sign in to continue applying and track your submission safely.',
  onClose,
  onSuccess,
}: Props) {
  const [showEmail, setShowEmail] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState(profile.fullName || '');
  const [email, setEmail] = useState(profile.email || '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [gsiFailed, setGsiFailed] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (!open || !GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    setGsiFailed(false);

    const mountButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      const containerWidth = googleBtnRef.current.parentElement?.clientWidth || 340;
      const width = Math.max(240, Math.min(340, Math.floor(containerWidth)));

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        callback: async (resp) => {
          if (!resp.credential) {
            setError('Google did not return a credential. Please try again.');
            return;
          }
          setBusy(true);
          setError('');
          try {
            const result = await apiGoogleLogin(apiBaseUrl, resp.credential);
            onSuccessRef.current(result.token, result.user);
          } catch (err) {
            const rawMsg = err instanceof Error ? err.message : 'Google sign-in verification failed.';
            if (/failed to fetch|networkerror/i.test(rawMsg)) {
              setError(`Cannot reach API server (${apiBaseUrl}). Check VITE_API_BASE_URL on Vercel, Render status, and ALLOWED_ORIGINS.`);
            } else {
              setError(rawMsg);
            }
          } finally {
            setBusy(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width,
      });
      return true;
    };

    if (mountButton()) return;

    const interval = window.setInterval(() => {
      if (mountButton()) window.clearInterval(interval);
    }, 200);

    const timeout = window.setTimeout(() => {
      if (!cancelled && !window.google?.accounts?.id) {
        setGsiFailed(true);
        window.clearInterval(interval);
      }
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [open, apiBaseUrl]);

  if (!open) return null;

  const demoEmail = profile.email?.trim() || 'student@gmail.com';
  const demoName = profile.fullName?.trim() || demoEmail.split('@')[0];

  async function handleDemoGoogle() {
    setBusy(true);
    setError('');
    try {
      const res = await apiGoogleDemoLogin(apiBaseUrl, demoName, demoEmail);
      onSuccessRef.current(res.token, res.user);
    } catch {
      onSuccessRef.current('local-demo-token', {
        id: 'local-google-demo',
        name: demoName,
        email: demoEmail,
        picture: '',
        provider: 'google-demo',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res =
        mode === 'register'
          ? await apiRegister(apiBaseUrl, name.trim(), email.trim(), password)
          : await apiLogin(apiBaseUrl, email.trim(), password);
      onSuccessRef.current(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Check if server is running.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] animate-pop-in rounded-[28px] border border-black/[0.08] bg-white p-7 shadow-[0_32px_90px_rgba(0,0,0,0.22)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Almost there
            </p>
            <h3 className="mt-1.5 font-display text-[24px] font-bold tracking-[-0.025em] text-[#1d1d1f]">
              Sign in to apply
            </h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#6e6e73]">{reason}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-[#86868b] hover:bg-[#f5f5f7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {GOOGLE_CLIENT_ID ? (
            <div className="flex flex-col items-center">
              {!gsiFailed ? (
                <div ref={googleBtnRef} className="flex min-h-[44px] w-full items-center justify-center" />
              ) : (
                <div className="w-full rounded-2xl bg-amber-50 p-3 text-center text-[12px] text-amber-800">
                  Google Sign-In script couldn’t load (check network or ad-blocker). Use email sign-in below.
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleDemoGoogle}
                className="flex w-full items-center justify-center gap-3 rounded-full border border-black/15 bg-white py-3 text-[14px] font-semibold text-[#1d1d1f] shadow-sm transition hover:bg-[#f5f5f7] active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleLogo />}
                Continue with Google
              </button>
              <p className="text-center text-[11px] leading-relaxed text-[#86868b]">
                Demo mode (<span className="font-medium text-[#424245]">{demoEmail}</span>) · Add{' '}
                <code className="rounded bg-[#f5f5f7] px-1 font-mono text-[10px]">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                <code className="rounded bg-[#f5f5f7] px-1 font-mono text-[10px]">web/.env</code> for live Google OAuth.
              </p>
            </>
          )}

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-black/[0.07]" />
            </div>
            <div className="relative flex justify-center">
              <button
                type="button"
                onClick={() => setShowEmail((v) => !v)}
                className="inline-flex items-center gap-1.5 bg-white px-3 text-[12px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
              >
                <Mail className="h-3.5 w-3.5" />
                {showEmail ? 'Hide email sign-in' : 'Or continue with email'}
              </button>
            </div>
          </div>

          {showEmail && (
            <form onSubmit={handleEmailAuth} className="space-y-2.5 animate-fade-up">
              <div className="flex gap-1 rounded-full bg-[#f5f5f7] p-0.5">
                {(['register', 'login'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`flex-1 rounded-full py-1.5 text-[11.5px] font-semibold capitalize transition ${
                      mode === m ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
                    }`}
                  >
                    {m === 'register' ? 'Create Account' : 'Sign In'}
                  </button>
                ))}
              </div>
              {mode === 'register' && (
                <input
                  className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}
              <input
                type="email"
                className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                className="w-full rounded-xl border border-black/10 bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:border-[#0071e3] focus:outline-none"
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={busy}
                className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] py-2.5 text-[13px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === 'register' ? 'Sign Up & Apply' : 'Sign In & Apply'}
              </button>
            </form>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-[12px] font-medium text-rose-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
