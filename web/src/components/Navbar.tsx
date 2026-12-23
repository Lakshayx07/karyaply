import { Sparkles } from 'lucide-react';
import type { PlanTier } from '../lib/storage';
import type { AuthUser, UserProfile } from '../types/app';
import UserProfileMenu from './UserProfileMenu';

interface Props {
  onStart: () => void;
  onOpenDashboard: () => void;
  returningUser: boolean;
  user: AuthUser | null;
  profile: UserProfile;
  planTier: PlanTier;
  onOpenPro: () => void;
  onSignOut: () => void;
}

export default function Navbar({
  onStart,
  onOpenDashboard,
  returningUser,
  user,
  profile,
  planTier,
  onOpenPro,
  onSignOut,
}: Props) {
  return (
    <header className="glass-nav sticky top-0 z-40 border-b border-black/[0.05]">
      <div className="mx-auto flex h-14 max-w-[1060px] items-center justify-between px-5 sm:px-6">
        <a href="#top" className="flex items-center gap-2 text-[#1d1d1f]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-b from-[#0a84ff] to-[#005ecb] text-white shadow-[0_2px_8px_rgba(0,113,227,0.3)]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-[15px] font-bold tracking-[-0.025em]">Karyaply</span>
        </a>

        <nav className="hidden items-center gap-8 text-[12.5px] font-medium text-[#6e6e73] md:flex">
          <a href="#get-started" className="transition hover:text-[#1d1d1f]">How it works</a>
          <a href="#privacy" className="transition hover:text-[#1d1d1f]">Privacy</a>
          <a href="#plans" className="transition hover:text-[#1d1d1f]">Plans</a>
          <a href="#download" className="transition hover:text-[#1d1d1f]">Install App</a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={returningUser ? onOpenDashboard : onStart}
            className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-[12px] font-semibold text-white transition hover:bg-black/80 active:scale-[0.98]"
          >
            {returningUser ? 'Dashboard' : 'Get Started'}
          </button>

          {user && (
            <UserProfileMenu
              user={user}
              profile={profile}
              planTier={planTier}
              onOpenDashboard={onOpenDashboard}
              onOpenPro={onOpenPro}
              onSignOut={onSignOut}
            />
          )}
        </div>
      </div>
    </header>
  );
}
