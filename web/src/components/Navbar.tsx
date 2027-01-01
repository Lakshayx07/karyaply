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
    <header className="glass-nav sticky top-0 z-40 border-b border-slate-200">
      <div className="mx-auto flex h-16 max-w-[1224px] items-center justify-between gap-2 px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2 text-[#1d1d1f]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-[17px] font-extrabold tracking-[-0.025em]">Karyaply</span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#6e6e73] md:flex">
          <a href="#get-started" className="transition hover:text-[#1d1d1f]">Résumé setup</a>
          <a href="#privacy" className="transition hover:text-[#1d1d1f]">Privacy</a>
          <a href="#plans" className="transition hover:text-[#1d1d1f]">Plans</a>
          <a href="#download" className="transition hover:text-[#1d1d1f]">Install</a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={returningUser ? onOpenDashboard : onStart}
            className="k-primary px-3.5 text-[13px] sm:px-5"
          >
            {returningUser ? 'Dashboard' : 'Get started'}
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
