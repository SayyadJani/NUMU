'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LogOut,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Search,
  ChevronDown,
} from 'lucide-react';
import {
  adminApi,
  type AdminUser,
  type Role,
  purgeBrowserAuthStorage,
} from '@/lib/api';
import { StatusBadge } from '@/components/ui/primitives';
import { NumuLogo, CharacterAvatar } from '@/components/ui/brand';
import {
  ADMIN_FEATURE_GROUPS,
  ADMIN_NAV_ITEMS,
} from '@/components/layout/admin-nav-config';
import { AdminLoginView } from '@/components/layout/AdminLoginView';

const ALLOWED_STAFF_ROLES: Role[] = ['PLATFORM_ADMIN', 'TRAINER', 'COLLEGE_ADMIN'];

type NotifyFn = (message: string, type?: 'success' | 'error') => void;

const AdminNotifyContext = createContext<NotifyFn>(() => {});

export function useAdminNotify(): NotifyFn {
  return useContext(AdminNotifyContext);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/overview';
  const router = useRouter();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback<NotifyFn>((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const checkSession = useCallback(async () => {
    setAuthLoading(true);
    purgeBrowserAuthStorage();
    try {
      const me = await adminApi.me();
      if (me && ALLOWED_STAFF_ROLES.includes(me.role)) {
        setUser(me);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const handleLogin = async (identifier: string, password: string) => {
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await adminApi.login(identifier, password);
      if (!ALLOWED_STAFF_ROLES.includes(res.user.role)) {
        await adminApi.logout().catch(() => null);
        setLoginError(
          `Access Denied: Role "${res.user.role}" does not have admin privileges.`,
        );
        return;
      }
      setUser(res.user);
      notify(`Welcome back, ${res.user.name || res.user.username || 'Admin'}!`);
    } catch (err: any) {
      setLoginError(err?.message || 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await adminApi.logout().catch(() => null);
    setUser(null);
    notify('Signed out of NUMU Admin');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#fbfcfd] flex flex-col items-center justify-center text-slate-900 gap-4">
        <NumuLogo size="lg" badge="ADMIN" />
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <div className="w-3.5 h-3.5 border-2 border-emerald-600/30 border-t-emerald-700 rounded-full animate-spin" />
          <span>Loading Admin Workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLoginView
        onLogin={handleLogin}
        loginLoading={loginLoading}
        loginError={loginError}
      />
    );
  }

  const filteredNavItems = cmdQuery.trim()
    ? ADMIN_NAV_ITEMS.filter((item) =>
        `${item.label} ${item.subtitle} ${item.keywords}`
          .toLowerCase()
          .includes(cmdQuery.trim().toLowerCase()),
      )
    : ADMIN_NAV_ITEMS;

  const isRouteActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const currentNav =
    ADMIN_NAV_ITEMS.find((n) => isRouteActive(n.href)) ||
    (pathname.startsWith('/submissions')
      ? {
          id: 'submissions',
          href: '/submissions',
          label: 'Submissions Log',
          group: 'Assessments & Broadcasts',
        }
      : ADMIN_NAV_ITEMS[0]);

  return (
    <AdminNotifyContext.Provider value={notify}>
      <div className="min-h-screen bg-[#f5f7f8] text-slate-900">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold animate-in fade-in slide-in-from-bottom-3 bg-slate-900 text-white border-slate-800">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* ── Fixed Top Header ── */}
        <header className="fixed top-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/overview">
              <NumuLogo size="sm" badge="ADMIN" />
            </Link>
          </div>

          {/* Center Quick Module Search (⌘K) */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={cmdQuery}
                onFocus={() => setCmdOpen(true)}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdOpen(true);
                }}
                placeholder="Search feature (Core CS, DSA, System Design, Tests)..."
                className="w-full h-9 pl-9 pr-14 rounded-full bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-slate-200/80 focus:border-emerald-600 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none transition-all"
              />
              <kbd className="absolute right-3 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-400 bg-white border border-slate-200 rounded-md">
                ⌘K
              </kbd>
            </div>

            {cmdOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setCmdOpen(false)} />
                <div className="absolute left-0 right-0 top-11 z-20 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 space-y-1 max-h-96 overflow-y-auto">
                  {filteredNavItems.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-400">
                      No matching features found.
                    </div>
                  ) : (
                    filteredNavItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            router.push(item.href);
                            setCmdOpen(false);
                            setCmdQuery('');
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-emerald-50/80 text-left transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 text-emerald-700" />
                            <div>
                              <div className="text-xs font-bold text-slate-900 group-hover:text-[#0b5c39]">
                                {item.label}
                              </div>
                              <div className="text-[10px] text-slate-400">{item.subtitle}</div>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-700" />
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right: Student App Link & Admin Account Menu */}
          <div className="flex items-center gap-2.5">
            <a
              href="http://localhost:3000/dashboard"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors"
            >
              <span>Open Student App</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
              >
                <CharacterAvatar seed={user.name || user.email} size={30} />
                <span className="hidden sm:block text-xs font-bold text-slate-800 max-w-[120px] truncate">
                  {user.name || user.username || 'Admin'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 z-20 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {user.name || user.username}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      <div className="mt-1.5">
                        <StatusBadge value={user.role} />
                      </div>
                    </div>
                    <div className="p-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* ── Structured Left Sidebar (4 Clear Feature Sections) ── */}
        <aside className="fixed left-0 top-14 z-20 hidden lg:flex h-[calc(100vh-56px)] w-[256px] flex-col justify-between border-r border-slate-200/85 bg-white px-3.5 py-4 select-none">
          <div className="space-y-5 overflow-y-auto no-scrollbar">
            {ADMIN_FEATURE_GROUPS.map((group) => {
              const groupItems = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
              return (
                <div key={group} className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    {group}
                  </div>
                  {groupItems.map((item) => {
                    const active = isRouteActive(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className={`relative w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition-all text-left ${
                          active
                            ? 'bg-emerald-50/90 text-[#0b5c39] font-bold shadow-2xs ring-1 ring-emerald-200/80'
                            : 'font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0b5c39]" />
                        )}
                        <div
                          className={`p-1.5 rounded-lg shrink-0 ${
                            active ? 'bg-[#0b5c39] text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate leading-tight">{item.label}</div>
                          <div
                            className={`text-[10px] truncate mt-0.5 ${
                              active ? 'text-emerald-700/85 font-semibold' : 'text-slate-400 font-normal'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 px-2 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>NUMU Admin Panel</span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-rose-600 font-bold hover:underline cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Feature Switcher Bar */}
        <div className="lg:hidden fixed top-14 left-0 right-0 z-20 bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* ── Main Content Workspace ── */}
        <div className="pt-26 lg:pt-14 lg:pl-[256px] min-h-screen flex flex-col">
          <div className="bg-white/80 backdrop-blur-xs border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-500">
                <Link href="/overview" className="font-bold text-[#0b5c39] hover:underline">
                  Admin
                </Link>
                <span>/</span>
                <span className="text-slate-400">{currentNav?.group || 'Workspace'}</span>
                <span>/</span>
                <span className="font-extrabold text-slate-900">
                  {currentNav?.label || 'Module'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(['core-cs', 'questions', 'system-design', 'development', 'tests'] as const).map(
                  (tabId) => {
                    const nav = ADMIN_NAV_ITEMS.find((n) => n.id === tabId);
                    if (!nav) return null;
                    const isCurrent = isRouteActive(nav.href);
                    return (
                      <Link
                        key={tabId}
                        href={nav.href}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                          isCurrent
                            ? 'bg-[#0b5c39] text-white'
                            : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {nav.label}
                      </Link>
                    );
                  },
                )}
              </div>
            </div>
          </div>

          <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </AdminNotifyContext.Provider>
  );
}
