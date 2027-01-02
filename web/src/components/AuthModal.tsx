import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { apiGoogleLogin, apiLogin, apiRegister } from '../lib/api';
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
const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-950 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 sm:text-sm';

export default function AuthModal({ open, ...props }: Props) {
  return open ? <SignInDialog {...props} /> : null;
}

function SignInDialog({ apiBaseUrl, profile, reason, onClose, onSuccess }: Omit<Props, 'open'>) {
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [googleUnavailable, setGoogleUnavailable] = useState(!GOOGLE_CLIENT_ID);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let active = true;

    function renderGoogleButton() {
      const google = window.google?.accounts?.id;
      const mount = googleButtonRef.current;
      if (!active || !google || !mount) return false;

      google.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        callback: async ({ credential }) => {
          if (!active) return;
          if (!credential) {
            setError('Google sign-in did not complete. Please try again.');
            return;
          }
          setBusy(true);
          setError('');
          try {
            const result = await apiGoogleLogin(apiBaseUrl, credential);
            if (active) onSuccessRef.current(result.token, result.user);
          } catch {
            if (active) setError('Could not sign in with Google. Try again or use email.');
          } finally {
            if (active) setBusy(false);
          }
        },
      });

      mount.replaceChildren();
      google.renderButton(mount, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        logo_alignment: 'left',
        width: Math.min(380, Math.floor(mount.clientWidth)),
      });
      return true;
    }

    if (renderGoogleButton()) return () => { active = false; };

    const interval = window.setInterval(() => {
      if (renderGoogleButton()) {
        window.clearInterval(interval);
        window.clearTimeout(timeout);
      }
    }, 200);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setGoogleUnavailable(true);
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [apiBaseUrl]);

  async function handleEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '').trim();
    const password = String(fields.get('password') ?? '');
    setBusy(true);
    setError('');

    try {
      const result = creatingAccount
        ? await apiRegister(apiBaseUrl, String(fields.get('name') ?? '').trim(), email, password)
        : await apiLogin(apiBaseUrl, email, password);
      if (dialogRef.current?.open) onSuccessRef.current(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error && !/failed to fetch|networkerror/i.test(err.message)
        ? err.message
        : 'Could not connect to Karyaply. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[430px] overflow-auto rounded-3xl border border-slate-200 bg-white text-slate-950 shadow-2xl backdrop:bg-slate-950/45"
    >
      <div className="relative p-5 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in"
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-blue-700"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="mb-5 pr-9">
          <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-blue-700 text-white">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 id={titleId} className="font-display text-2xl font-bold tracking-tight">
            {creatingAccount ? 'Create your Karyaply account' : 'Sign in to Karyaply'}
          </h2>
          <p id={descriptionId} className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {reason ?? 'Access your saved jobs and application tracker.'}
          </p>
        </div>

        {googleUnavailable ? (
          <p className="mb-4 text-sm text-slate-600">Google sign-in is unavailable here. You can continue with email.</p>
        ) : (
          <>
            <div ref={googleButtonRef} className="flex min-h-10 w-full justify-center" aria-label="Google sign-in" />
            <div className="my-4 flex items-center gap-3 text-xs font-medium text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              or use email
              <span className="h-px flex-1 bg-slate-200" />
            </div>
          </>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-3">
          {creatingAccount && (
            <label className="block text-sm font-medium">
              Full name
              <input name="name" autoComplete="name" defaultValue={profile.fullName} className={inputClass} required />
            </label>
          )}
          <label className="block text-sm font-medium">
            Email address
            <input name="email" type="email" autoComplete="username" defaultValue={profile.email} className={inputClass} required />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              name="password"
              type="password"
              autoComplete={creatingAccount ? 'new-password' : 'current-password'}
              minLength={creatingAccount ? 6 : undefined}
              className={inputClass}
              required
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          <button type="submit" disabled={busy} className="k-primary w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {creatingAccount ? 'Create account' : 'Sign in with email'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          {creatingAccount ? 'Already have an account?' : 'New to Karyaply?'}{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() => { setCreatingAccount(!creatingAccount); setError(''); }}
            className="font-semibold text-blue-700 hover:underline"
          >
            {creatingAccount ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </div>
    </dialog>
  );
}
