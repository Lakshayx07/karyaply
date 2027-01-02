import { Sparkles } from 'lucide-react';
import type { PlanTier } from '../lib/storage';
import type { AuthUser, UserProfile } from '../types/app';
import UserProfileMenu from './UserProfileMenu';

interface Props {
  onOpenDashboard: () => void;
  onSignIn: () => void;
  returningUser: boolean;
  user: AuthUser | null;
  profile: UserProfile;
  planTier: PlanTier;
  onOpenPro: () => void;
  onSignOut: () => void;
}

export default function Navbar({
  onOpenDashboard,
  onSignIn,
  returningUser,
  user,
  profile,
  planTier,
  onOpenPro,
  onSignOut,
}: Props) {
  const showDashboard = Boolean(user && returningUser);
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
          <a href="#get-started" className="transition hover:text-[#1d1d1f]">Resume setup</a>
          <a href="#privacy" className="transition hover:text-[#1d1d1f]">Privacy</a>
          <a href="#plans" className="transition hover:text-[#1d1d1f]">Plans</a>
          <a href="#download" className="transition hover:text-[#1d1d1f]">Install</a>
        </nav>

        <div className="flex items-center gap-2.5">
          {!user && (
            <button type="button" onClick={onSignIn} className="k-primary shrink-0">
              Sign in
            </button>
          )}
          {showDashboard && (
            <button type="button" onClick={onOpenDashboard} className="k-primary">
              Dashboard
            </button>
          )}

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
