'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  User,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import {
  NumuLogo,
  PaperPlanes,
  AdminAuthShowcase,
} from '@/components/ui/brand';

export function AdminLoginView({
  onLogin,
  loginLoading,
  loginError,
}: {
  onLogin: (identifier: string, password: string) => Promise<void>;
  loginLoading: boolean;
  loginError: string | null;
}) {
  const [identifier, setIdentifier] = useState('admin@numu.edu');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onLogin(identifier.trim(), password);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#fbfcfd] text-slate-900 relative overflow-hidden">
      <PaperPlanes />
      <AdminAuthShowcase />

      <div
        className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-12 relative z-10"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        <div className="w-full max-w-[430px]">
          <div className="lg:hidden flex items-center justify-between mb-6">
            <NumuLogo size="md" badge="ADMIN" />
          </div>

          <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl shadow-xl shadow-slate-900/5 overflow-hidden">
            <div className="p-6 sm:p-8 pb-5 border-b border-slate-100">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-extrabold uppercase tracking-wider text-[#0b5c39] mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Staff &amp; Admin Portal
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-900">
                Sign in to Admin Console
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Manage practice tracks, Core CS tutorials, DSA problems, assessments, and student cohorts.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 pt-6 space-y-4">
              {loginError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{loginError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <User className="w-3.5 h-3.5 text-[#0b5c39]" />
                  Admin Email or Username
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@numu.edu"
                  autoComplete="username"
                  className="w-full h-11 px-4 rounded-xl bg-slate-50/80 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#0b5c39] transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <KeyRound className="w-3.5 h-3.5 text-[#0b5c39]" />
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full h-11 pl-4 pr-11 rounded-xl bg-slate-50/80 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#0b5c39] transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 block">
                    Quick Admin Credentials
                  </span>
                  <span className="font-mono text-[#0b5c39] text-xs font-bold">
                    admin@numu.edu • Admin@123
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('admin@numu.edu');
                    setPassword('Admin@123');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 border border-emerald-200 text-[#0b5c39] font-bold text-xs transition-colors shrink-0 cursor-pointer"
                >
                  Use Default
                </button>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full h-11 flex items-center justify-center gap-2 px-5 rounded-xl bg-[#0b5c39] hover:bg-[#094a2e] text-white font-bold text-sm shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {loginLoading ? (
                  <span>Signing in...</span>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Sign In to Admin</span>
                    <ArrowRight className="w-4 h-4 ml-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="px-6 py-3.5 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>NUMU Unified Admin</span>
              <a
                href="http://localhost:3000/dashboard"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#0b5c39] hover:underline inline-flex items-center gap-1"
              >
                Open Student App <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
