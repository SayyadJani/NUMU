'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ServerCrash,
  RefreshCw,
  Home,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  ShieldAlert,
} from 'lucide-react';

export const SERVER_STATUS_EVENT = 'numu:server-status';

export interface ServerStatusEventDetail {
  online: boolean;
  statusCode?: number | undefined;
  reason?: string | undefined;
}

export function emitServerStatus(detail: ServerStatusEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ServerStatusEventDetail>(SERVER_STATUS_EVENT, { detail }));
}

export interface ServerErrorScreenProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  errorCode?: string | number | undefined;
  errorMessage?: string | undefined;
  appName?: string | undefined;
  homeHref?: string | undefined;
  healthUrl?: string | undefined;
  onRetry?: (() => void) | undefined;
}

export function ServerErrorScreen({
  title = 'Server Temporarily Unavailable',
  subtitle = 'We cannot reach the NUMU backend server right now. The service may be restarting, compiling, or undergoing maintenance.',
  errorCode = '503_SERVICE_UNAVAILABLE',
  errorMessage,
  appName = 'NUMU',
  homeHref = '/',
  healthUrl = '/api/v1/health',
  onRetry,
}: ServerErrorScreenProps) {
  const [checking, setChecking] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [recovered, setRecovered] = useState(false);

  const probeHealth = useCallback(async () => {
    setChecking(true);
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(healthUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok || (res.status < 500 && res.status !== 0)) {
        setRecovered(true);
        emitServerStatus({ online: true });
        if (onRetry) {
          onRetry();
        } else if (typeof window !== 'undefined') {
          window.location.reload();
        }
        return true;
      }
    } catch {
      // still offline
    } finally {
      setChecking(false);
      setCountdown(10);
    }
    return false;
  }, [healthUrl, onRetry]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void probeHealth();
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [probeHealth]);

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col items-center justify-center p-6 text-slate-900 relative overflow-hidden select-none">
      {/* Subtle Background Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage: 'radial-gradient(#10b981 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl border border-slate-200/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0b5c39] via-emerald-500 to-amber-500" />

        <div className="p-7 sm:p-9 space-y-6">
          {/* Header Badge & Icon */}
          <div className="flex items-start justify-between gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shadow-2xs shrink-0">
              {recovered ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              ) : (
                <ServerCrash className="w-7 h-7" />
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                <WifiOff className="w-3 h-3" />
                <span>{errorCode}</span>
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0b5c39] border border-emerald-200">
                {appName}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {recovered ? 'Connection Restored!' : title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Diagnostic Card */}
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-4 space-y-2.5 border border-slate-800 font-mono text-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                <Terminal className="w-3.5 h-3.5" />
                <span>System Diagnostics</span>
              </span>
              <span className="text-[10px] text-amber-400 font-semibold">
                Auto-retry in {countdown}s
              </span>
            </div>
            <div className="space-y-1 text-[11px] leading-relaxed text-slate-300">
              <div>
                <span className="text-slate-500">Status:</span>{' '}
                <span className="text-rose-400 font-semibold">Backend Unreachable (:4000)</span>
              </div>
              {errorMessage && (
                <div className="break-words">
                  <span className="text-slate-500">Detail:</span>{' '}
                  <span className="text-amber-300">{errorMessage}</span>
                </div>
              )}
              <div>
                <span className="text-slate-500">Action:</span>{' '}
                <span>Ensure @numu/api server & PostgreSQL are running</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void probeHealth()}
              disabled={checking}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-60 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking Server...' : 'Retry Connection Now'}</span>
            </button>

            <a
              href={homeHref}
              className="py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Home className="w-4 h-4 text-slate-500" />
              <span>Home</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Global Server Status Guard
 * Listens for backend network/502/503/504 failures emitted by API clients.
 * When the backend server is down, renders a full-page ServerErrorScreen
 * with automatic health polling that dismisses itself as soon as the server is back up.
 */
export function ServerConnectionGuard({
  appName = 'NUMU',
  healthUrl = '/api/v1/health',
  children,
}: {
  appName?: string | undefined;
  healthUrl?: string | undefined;
  children: React.ReactNode;
}) {
  const [downDetail, setDownDetail] = useState<ServerStatusEventDetail | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<ServerStatusEventDetail>;
      if (custom.detail?.online) {
        setDownDetail(null);
      } else {
        setDownDetail(custom.detail);
      }
    };
    window.addEventListener(SERVER_STATUS_EVENT, handler);
    return () => window.removeEventListener(SERVER_STATUS_EVENT, handler);
  }, []);

  if (downDetail && !downDetail.online) {
    return (
      <ServerErrorScreen
        appName={appName}
        healthUrl={healthUrl}
        errorCode={downDetail.statusCode ? `HTTP_${downDetail.statusCode}` : 'SERVER_OFFLINE'}
        errorMessage={downDetail.reason}
        onRetry={() => setDownDetail(null)}
      />
    );
  }

  return <>{children}</>;
}
