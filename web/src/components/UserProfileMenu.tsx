import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Sparkles,
} from 'lucide-react';
import type { PlanTier } from '../lib/storage';
import type { AuthUser, UserProfile } from '../types/app';

interface Props {
  user: AuthUser;
  profile: UserProfile;
  planTier: PlanTier;
  onOpenDashboard?: () => void;
  onOpenResume?: () => void;
  onOpenPro: () => void;
  onSignOut: () => void;
}

export default function UserProfileMenu({
  user,
  profile,
  planTier,
  onOpenDashboard,
  onOpenResume,
  onOpenPro,
  onSignOut,
}: Props) {
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = (user.name || user.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const providerLabel =
    user.provider === 'google'
      ? 'Google Account'
      : user.provider === 'google-demo'
      ? 'Google (Demo Mode)'
      : 'Email Account';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open user profile"
        className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-black/10 bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-[12px] font-bold text-white shadow-sm ring-2 ring-transparent transition hover:ring-[#0071e3]/25"
      >
        {user.picture && !imgFailed ? (
          <img
            src={user.picture}
            alt={user.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[300px] animate-pop-in rounded-[22px] border border-black/[0.08] bg-white p-4 shadow-[0_24px_60px_rgba(0,0,0,0.16)]">
          {/* Header */}
          <div className="flex items-center gap-3 pb-3.5 border-b border-black/[0.06]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-[14px] font-bold text-white">
              {user.picture && !imgFailed ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[14.5px] font-bold text-[#1d1d1f]">
                {user.name}
              </p>
              <p className="flex items-center gap-1 truncate text-[11.5px] text-[#6e6e73]">
                <Mail className="h-3 w-3 shrink-0" />
                {user.email}
              </p>
              <span className="mt-1 inline-block rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-semibold text-[#424245]">
                {providerLabel}
              </span>
            </div>
          </div>

          {/* Saved Details Summary */}
          <div className="mt-3 space-y-2 rounded-2xl bg-[#f5f5f7] p-3 text-[12px] text-[#424245]">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
              <span className="truncate">
                {profile.college
                  ? `${profile.degree} · ${profile.college}`
                  : 'No college added yet'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
              <span>{profile.skills.length} skills extracted{profile.cgpa ? ` · CGPA ${profile.cgpa}` : ''}</span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
              <span className="truncate">
                {profile.resumeFileName || 'No resume uploaded'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-3 space-y-1">
            {onOpenDashboard && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenDashboard();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#0071e3]" />
                Open Dashboard
              </button>
            )}
            {onOpenResume && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenResume();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
              >
                <FileText className="h-4 w-4 text-[#0071e3]" />
                Edit Resume &amp; Details
              </button>
            )}
            <div className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11.5px] font-medium text-[#0071e3]">
              <Sparkles className="h-3.5 w-3.5" />
              Free Trial · All Features Unlocked
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
