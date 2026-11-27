'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Code2,
  Laptop,
  Network,
  Database,
  FileText,
  BookMarked,
  Trophy,
  Bell,
  Sun,
  Moon,
} from 'lucide-react';
import { CharacterAvatar } from '@/components/ui/character-avatar';
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { useAuth } from '@/contexts/auth-context';
import { useTheme } from '@/contexts/theme-context';
import { notificationsService } from '@/services/notifications.service';

interface DashboardShellProps {
  children: React.ReactNode;
}

type NextLinkHref = React.ComponentProps<typeof Link>['href'];

const RAIL_LINKS = [
  { label: 'Dashboard Home', href: '/dashboard', icon: Home, exact: true },
  { label: 'DSA Practice', href: '/dashboard/dsa', icon: Code2 },
  { label: 'Development Tracks', href: '/dashboard/development', icon: Laptop },
  { label: 'System Design', href: '/dashboard/system-design', icon: Network },
  { label: 'Core CS Subjects', href: '/dashboard/core', icon: Database },
  { label: 'Tests & Assessments', href: '/dashboard/tests', icon: FileText },
  { label: 'My Notes', href: '/dashboard/notes', icon: BookMarked },
  { label: 'Leaderboard', href: '/dashboard/leaderboard', icon: Trophy },
];

/**
 * TutorialCompactRail
 * ─────────────────────────────────────────────────────────────────────────────
 * Far-left 56px vertical icon navigation rail displayed during tutorial &
 * cheat-sheet sessions (`/dashboard/core/[slug]`, `/dashboard/system-design/[slug]`,
 * `/dashboard/development/[slug]`), matching the NxtWave CCBP learning player layout.
 */
function TutorialCompactRail() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    notificationsService
      .getUnreadCount()
      .then((c) => {
        if (mounted) setUnreadCount(c);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [pathname]);

  const profileHref = user?.username
    ? `/profile/${encodeURIComponent(user.username)}`
    : '/profile';

  return (
    <aside className="w-14 shrink-0 bg-white border-r border-slate-200/90 flex flex-col items-center justify-between py-3 z-30 select-none">
      {/* Top Brand Emblem & Primary Nav Icons */}
      <div className="flex flex-col items-center gap-1.5 w-full px-1.5">
        <Link
          href={'/dashboard' as NextLinkHref}
          title="NUMU Dashboard"
          className="w-9 h-9 rounded-xl bg-[#0b5c39] text-white font-black text-sm flex items-center justify-center shadow-xs hover:bg-[#08482c] transition-colors mb-2"
        >
          N
        </Link>

        {RAIL_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href as NextLinkHref}
              title={item.label}
              className={`group relative w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                isActive
                  ? 'bg-emerald-50 text-[#0b5c39] ring-1 ring-emerald-500/30 shadow-2xs'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 bg-[#0b5c39] rounded-r-full" />
              )}
              <Icon className="w-[18px] h-[18px]" />
            </Link>
          );
        })}
      </div>

      {/* Bottom Actions: Theme, Notifications & User Avatar */}
      <div className="flex flex-col items-center gap-2 w-full px-1.5">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
        >
          {isDark ? (
            <Moon className="w-4 h-4 text-emerald-600" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500" />
          )}
        </button>

        <Link
          href={'/dashboard/notifications' as NextLinkHref}
          title="Notifications"
          className="relative w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
        </Link>

        <Link
          href={profileHref as NextLinkHref}
          title={user?.name || user?.username || 'My Profile'}
          className="w-8 h-8 rounded-full overflow-hidden bg-[#0b5c39] ring-2 ring-emerald-600/25 hover:ring-emerald-600 transition-all"
        >
          <CharacterAvatar
            type={user?.profile?.avatarUrl || 'male'}
            size="sm"
            className="w-full h-full"
          />
        </Link>
      </div>
    </aside>
  );
}

/**
 * DashboardShell
 *
 * Responsively renders the global dashboard layout (fixed sidebar + header).
 * Automatically detects problem-solving practice sessions (/dashboard/dsa/problems/[slug])
 * and tutorial sessions (/dashboard/core/[slug], /dashboard/system-design/[slug], /dashboard/development/[slug])
 * to render a full-screen 3-column learning player (Compact Icon Rail + Dark Navy Timeline + Reader Canvas).
 */
export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();

  // Active problem-solving session: e.g. /dashboard/dsa/problems/two-sum
  const isPracticeSession =
    pathname.startsWith('/dashboard/dsa/problems/') &&
    pathname !== '/dashboard/dsa/problems';

  // Active Core CS, System Design, or Development tutorial session:
  // e.g. /dashboard/core/dbms?q=c1, /dashboard/system-design/hld?q=q7, /dashboard/development/track-be?q=dev-1
  const isTutorialSession =
    (pathname.startsWith('/dashboard/core/') && pathname !== '/dashboard/core') ||
    (pathname.startsWith('/dashboard/system-design/') && pathname !== '/dashboard/system-design') ||
    (pathname.startsWith('/dashboard/development/') && pathname !== '/dashboard/development');

  if (isPracticeSession) {
    return (
      <main className="w-full h-screen max-h-screen overflow-hidden bg-white">
        {children}
      </main>
    );
  }

  if (isTutorialSession) {
    return (
      <div className="h-screen max-h-screen overflow-hidden bg-white flex no-scrollbar">
        <TutorialCompactRail />
        <div className="flex-1 min-w-0 h-full overflow-hidden flex flex-col">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7f8] flex">
      {/* ── Persistent Sidebar (fixed, 200px wide) ── */}
      <DashboardSidebar />

      {/* ── Main content area offset by sidebar width ── */}
      <div className="flex-1 flex flex-col ml-[200px] min-w-0">
        {/* Persistent top navbar (fixed, clears sidebar) */}
        <DashboardHeader />

        {/* Child Pages mount inside the content area below header (pt-14 = 56px) */}
        <div className="flex-1 flex flex-col min-h-0 pt-14">
          {children}
        </div>
      </div>
    </div>
  );
}
