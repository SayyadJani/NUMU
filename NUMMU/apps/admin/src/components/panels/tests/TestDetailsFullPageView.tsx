'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Users,
  UserX,
  ShieldAlert,
  Clock,
  RefreshCcw,
  RotateCcw,
  UserCheck,
  Search,
  EyeOff,
  Maximize2,
  ClipboardX,
  ChevronDown,
  ChevronRight,
  Trophy,
  AlertTriangle,
  Radio,
  Calendar,
  Code2,
  Edit3,
  Play,
  Copy,
  Download,
  ListChecks,
} from 'lucide-react';
import { adminApi, downloadCsv, type AdminTestItem, type TestReassignMode } from '@/lib/api';
import { Button, Input, StatusBadge } from '@/components/ui/primitives';

type AttemptBucket = 'LIVE' | 'COMPLETED' | 'AUTO_SUBMITTED' | 'TIMED_OUT';
type FilterKey = 'ALL' | AttemptBucket | 'FLAGGED';
type PageTab = 'ATTEMPTS' | 'QUESTIONS';

interface Props {
  test: AdminTestItem;
  onBack: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  /** Open the "Reassign by User ID / email" modal for this test */
  onOpenReassign: (testId: string, query?: string | undefined) => void;
  /** Open the Arrange / Edit Test composer for this test */
  onEditTest?: ((test: AdminTestItem) => void) | undefined;
  /** Duplicate this test */
  onDuplicateTest?: ((test: AdminTestItem) => void) | undefined;
  /** Called after any reassignment so the parent can refresh its list */
  onChanged?: (() => void | Promise<void>) | undefined;
  /** Bump this number to force a refresh (e.g. after the reassign window succeeds) */
  refreshSignal?: number | undefined;
}

function bucketOf(a: any, now: number): AttemptBucket {
  if (a.autoSubmitted || a.status === 'AUTO_SUBMITTED') return 'AUTO_SUBMITTED';
  if (a.status === 'IN_PROGRESS') {
    const exp = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
    return exp > now ? 'LIVE' : 'TIMED_OUT';
  }
  if (a.status === 'EXPIRED') return 'TIMED_OUT';
  return 'COMPLETED';
}

const BUCKET_META: Record<AttemptBucket, { label: string; tone: string }> = {
  LIVE: { label: 'Writing now', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  COMPLETED: { label: 'Completed', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  AUTO_SUBMITTED: { label: 'Auto-submitted', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
  TIMED_OUT: { label: 'Time expired', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
};

function fmtTime(v?: string | null) {
  if (!v) return '—';
  return new Date(v).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function minutesBetween(a?: string | null, b?: string | null) {
  if (!a) return null;
  const end = b ? new Date(b).getTime() : Date.now();
  return Math.max(0, Math.round((end - new Date(a).getTime()) / 60000));
}

export function TestDetailsFullPageView({
  test,
  onBack,
  onNotify,
  onOpenReassign,
  onEditTest,
  onDuplicateTest,
  onChanged,
  refreshSignal,
}: Props) {
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalStudents, setTotalStudents] = useState<number | null>(null);
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [activeTab, setActiveTab] = useState<PageTab>('ATTEMPTS');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [bulkMode, setBulkMode] = useState<TestReassignMode>('FRESH_RESET');
  const [bulkMinutes, setBulkMinutes] = useState(test.durationMinutes || 60);
  const [busy, setBusy] = useState<string | null>(null);
  const [inspectAttempt, setInspectAttempt] = useState<any | null>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const list = await adminApi.getTestAttempts(test.id);
        setAttempts(Array.isArray(list) ? list : []);
        setLastUpdated(new Date());
        setNow(Date.now());
      } catch (err: any) {
        if (!silent) onNotify(err?.message || 'Failed to load test activity', 'error');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [test.id, onNotify],
  );

  useEffect(() => {
    setFilter('ALL');
    setSearch('');
    setExpanded(null);
    setSelected(new Set());
    setInspectAttempt(null);
    setBulkMinutes(test.durationMinutes || 60);
    void load();
    adminApi
      .listUsers({ role: 'STUDENT', limit: 1, page: 1 })
      .then((r) => setTotalStudents(r?.pagination?.total ?? null))
      .catch(() => setTotalStudents(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test.id]);

  useEffect(() => {
    if (refreshSignal) void load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

  // Live monitor: refresh every 15s while open
  useEffect(() => {
    if (!autoRefresh) return;
    const h = setInterval(() => void load(true), 15000);
    const tick = setInterval(() => setNow(Date.now()), 1000 * 30);
    return () => {
      clearInterval(h);
      clearInterval(tick);
    };
  }, [autoRefresh, load]);

  const maxTabs = test.maxTabSwitches ?? 3;

  const enriched = useMemo(
    () =>
      attempts.map((a) => {
        const bucket = bucketOf(a, now);
        const tabs = a.tabSwitchCount ?? 0;
        const fs = a.fullscreenExitCount ?? a.fullscreenExits ?? 0;
        return {
          ...a,
          _bucket: bucket,
          _tabs: tabs,
          _fs: fs,
          _flagged: tabs > 0 || fs > 0 || bucket === 'AUTO_SUBMITTED',
          _atRisk: bucket === 'LIVE' && tabs >= Math.max(1, maxTabs - 1),
          _userId: a.user?.id || a.userId,
          _minsLeft:
            bucket === 'LIVE' && a.expiresAt
              ? Math.max(0, Math.round((new Date(a.expiresAt).getTime() - now) / 60000))
              : null,
        };
      }),
    [attempts, now, maxTabs],
  );

  const stats = useMemo(() => {
    const c = { LIVE: 0, COMPLETED: 0, AUTO_SUBMITTED: 0, TIMED_OUT: 0 } as Record<AttemptBucket, number>;
    let tabs = 0;
    let fs = 0;
    let flagged = 0;
    let atRisk = 0;
    let passed = 0;
    let scoreSum = 0;
    let finished = 0;
    let topScore = 0;
    let durSum = 0;
    let durN = 0;
    enriched.forEach((a) => {
      c[a._bucket as AttemptBucket] += 1;
      tabs += a._tabs;
      fs += a._fs;
      if (a._flagged) flagged += 1;
      if (a._atRisk) atRisk += 1;
      if (a._bucket !== 'LIVE') {
        finished += 1;
        scoreSum += a.percentage ?? 0;
        topScore = Math.max(topScore, a.score ?? 0);
        if (a.passed) passed += 1;
        const d = minutesBetween(a.startedAt, a.submittedAt);
        if (d !== null && a.submittedAt) {
          durSum += d;
          durN += 1;
        }
      }
    });

    // If attempts list hasn't returned rows yet (or DB returned empty while summary metrics exist on test),
    // fall back to the test summary counts so KPI cards never show 0 when the test row shows attempts!
    const fallbackTotal = test.totalAttempts || 0;
    const useSummaryFallback = enriched.length === 0 && fallbackTotal > 0;
    const liveCount = useSummaryFallback
      ? test.ongoingAttempts ??
        Math.max(0, fallbackTotal - (test.completedAttempts || 0) - (test.autoSubmittedCount || 0))
      : c.LIVE;
    const autoCount = useSummaryFallback ? test.autoSubmittedCount || 0 : c.AUTO_SUBMITTED;
    const completedCount = useSummaryFallback
      ? Math.max(0, (test.completedAttempts || 0) - autoCount)
      : c.COMPLETED;
    const totalStarted = useSummaryFallback ? fallbackTotal : enriched.length;

    return {
      LIVE: liveCount,
      COMPLETED: completedCount,
      AUTO_SUBMITTED: autoCount,
      TIMED_OUT: c.TIMED_OUT,
      total: totalStarted,
      tabs,
      fs,
      flagged: useSummaryFallback ? autoCount : flagged,
      atRisk,
      passRate: useSummaryFallback ? test.passRate || 0 : finished ? Math.round((passed / finished) * 100) : 0,
      avgPct: useSummaryFallback ? test.averageScore || 0 : finished ? Math.round(scoreSum / finished) : 0,
      topScore: useSummaryFallback ? test.averageScore || 0 : topScore,
      avgDuration: durN ? Math.round(durSum / durN) : null,
      notStarted: totalStudents !== null ? Math.max(0, totalStudents - totalStarted) : null,
    };
  }, [enriched, totalStudents, test]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter((a) => {
        if (filter === 'FLAGGED') return a._flagged;
        if (filter !== 'ALL') return a._bucket === filter;
        return true;
      })
      .filter((a) =>
        !q
          ? true
          : [a._userId, a.user?.email, a.user?.name, a.user?.username]
              .filter(Boolean)
              .some((v: string) => String(v).toLowerCase().includes(q)),
      )
      .sort((x, y) => {
        const order: Record<AttemptBucket, number> = {
          LIVE: 0,
          AUTO_SUBMITTED: 1,
          TIMED_OUT: 2,
          COMPLETED: 3,
        };
        return (
          order[x._bucket as AttemptBucket] - order[y._bucket as AttemptBucket] ||
          (y.score ?? 0) - (x.score ?? 0)
        );
      });
  }, [enriched, filter, search]);

  const reassignOne = async (a: any, mode: TestReassignMode) => {
    try {
      setBusy(a._userId);
      const res = await adminApi.reassignTestByStudent(test.id, {
        userId: a._userId,
        mode,
        extraMinutes: test.durationMinutes,
        notifyStudent: true,
      });
      onNotify(res.message);
      await load(true);
      await onChanged?.();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to reassign', 'error');
    } finally {
      setBusy(null);
    }
  };

  const reassignBulk = async () => {
    if (selected.size === 0) return;
    setBusy('BULK');
    let ok = 0;
    const failed: string[] = [];
    for (const userId of Array.from(selected)) {
      try {
        await adminApi.reassignTestByStudent(test.id, {
          userId,
          mode: bulkMode,
          extraMinutes: bulkMinutes,
          notifyStudent: true,
        });
        ok += 1;
      } catch {
        failed.push(userId);
      }
    }
    setBusy(null);
    setSelected(new Set(failed));
    onNotify(
      failed.length
        ? `Reassigned ${ok} student(s); ${failed.length} failed (kept selected).`
        : `Reassigned "${test.title}" to ${ok} student(s) — ${bulkMode === 'RESUME' ? 'unlocked with answers kept' : 'fresh retake'}, ${bulkMinutes} min.`,
      failed.length ? 'error' : 'success',
    );
    await load(true);
    await onChanged?.();
  };

  const reassignAllCompleted = async () => {
    const completedRows = enriched.filter((a) => a._bucket === 'COMPLETED');
    if (completedRows.length === 0) {
      onNotify('No completed attempts to reassign for this test.', 'error');
      return;
    }
    setBusy('COMPLETED_ALL');
    let ok = 0;
    const mins = bulkMinutes || test.durationMinutes || 60;
    for (const a of completedRows) {
      try {
        await adminApi.reassignTestByStudent(test.id, {
          userId: a._userId,
          mode: 'FRESH_RESET',
          extraMinutes: mins,
          notifyStudent: true,
        });
        ok += 1;
      } catch {
        /* continue */
      }
    }
    setBusy(null);
    onNotify(
      `Reassigned "${test.title}" as a fresh retake to ${ok} student(s) who had completed the test (${mins} min window).`,
    );
    await load(true);
    await onChanged?.();
  };

  const toggleSel = (userId: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(userId)) n.delete(userId);
      else n.add(userId);
      return n;
    });

  const selectBucket = (keys: FilterKey[]) =>
    setSelected(
      new Set(
        enriched
          .filter((a) => keys.includes(a._bucket) || (keys.includes('FLAGGED') && a._flagged))
          .map((a) => a._userId as string),
      ),
    );

  const exportCsv = () => {
    downloadCsv(
      `numu-${test.slug}-live-report.csv`,
      enriched.map((a) => ({
        userId: a._userId,
        name: a.user?.name || '',
        email: a.user?.email || '',
        state: BUCKET_META[a._bucket as AttemptBucket].label,
        score: a.score ?? 0,
        percentage: a.percentage ?? 0,
        passed: a.passed ? 'yes' : 'no',
        tabSwitches: a._tabs,
        fullscreenExits: a._fs,
        terminationReason: a.terminationReason || '',
        startedAt: a.startedAt || '',
        submittedAt: a.submittedAt || '',
      })),
    );
  };

  const windowState = (() => {
    const t = Date.now();
    if (test.startTime && new Date(test.startTime).getTime() > t)
      return { label: 'Scheduled', tone: 'bg-sky-500/20 text-sky-100 border-sky-400/30' };
    if (test.endTime && new Date(test.endTime).getTime() < t)
      return { label: 'Window Closed', tone: 'bg-amber-500/20 text-amber-100 border-amber-400/30' };
    return {
      label: test.status === 'PUBLISHED' ? 'Live / Open' : test.status,
      tone: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30',
    };
  })();

  const kpis: {
    key: FilterKey;
    label: string;
    value: number | string;
    sub: string;
    icon: any;
    tone: string;
  }[] = [
    {
      key: 'LIVE',
      label: 'Writing Now',
      value: stats.LIVE,
      sub: stats.atRisk ? `${stats.atRisk} near tab limit` : 'Active live attempts',
      icon: Radio,
      tone: 'text-sky-700 bg-sky-50 border-sky-200',
    },
    {
      key: 'COMPLETED',
      label: 'Completed',
      value: stats.COMPLETED,
      sub: `${stats.passRate}% pass • avg ${stats.avgPct}%`,
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      key: 'AUTO_SUBMITTED',
      label: 'Auto-Submitted',
      value: stats.AUTO_SUBMITTED,
      sub: 'Proctoring termination',
      icon: ShieldAlert,
      tone: 'text-rose-700 bg-rose-50 border-rose-200',
    },
    {
      key: 'TIMED_OUT',
      label: 'Time Expired',
      value: stats.TIMED_OUT,
      sub: 'Not submitted in time',
      icon: Clock,
      tone: 'text-amber-700 bg-amber-50 border-amber-200',
    },
    {
      key: 'ALL',
      label: 'Not Started',
      value: stats.notStarted ?? '—',
      sub: totalStudents !== null ? `of ${totalStudents} students` : 'Platform roster',
      icon: UserX,
      tone: 'text-slate-700 bg-slate-50 border-slate-200',
    },
  ];

  const questionsList = test.questions || [];
  const mcqsList = test.mcqQuestions || [];

  return (
    <div className="space-y-5">
      {/* ── Top Full-Page Navigation Bar ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Tests</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
                {test.weekNumber ? `Week ${test.weekNumber}: ` : ''}
                {test.title}
              </h2>
              <StatusBadge value={test.status} />
            </div>
            <p className="text-[11px] text-slate-500 font-mono truncate">
              /{test.slug} • {test.durationMinutes} mins • {test.totalMarks} marks ({test.passPercentage}% pass)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh 15s
          </label>
          <Button variant="secondary" size="sm" icon={RefreshCcw} loading={loading} onClick={() => void load()}>
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Play}
            onClick={() =>
              window.open(
                `http://localhost:3000/dashboard/tests?test=${test.slug || test.id}&mode=preview`,
                '_blank',
              )
            }
            className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
          >
            Test Run
          </Button>
          {onEditTest && (
            <Button variant="secondary" size="sm" icon={Edit3} onClick={() => onEditTest(test)}>
              Edit Test
            </Button>
          )}
          {onDuplicateTest && (
            <Button variant="secondary" size="sm" icon={Copy} onClick={() => onDuplicateTest(test)}>
              Duplicate
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={UserCheck}
            onClick={() => onOpenReassign(test.id, search.trim() || undefined)}
          >
            Reassign by ID / Email
          </Button>
        </div>
      </div>

      {/* ── Hero Assessment Banner ── */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#06331e] via-[#0b5c39] to-[#08482c] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${windowState.tone}`}>
              {windowState.label}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-100/90">
              <Calendar className="w-3.5 h-3.5" />
              {test.startTime ? fmtTime(test.startTime) : 'Immediate'} →{' '}
              {test.endTime ? fmtTime(test.endTime) : 'Open Window'}
            </span>
            {lastUpdated && (
              <span className="text-[11px] text-emerald-200/75">
                • Last synced {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
          {test.description && (
            <p className="text-xs text-emerald-100/85 max-w-3xl">{test.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {test.requireFullscreen && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-semibold border border-white/15">
                <Maximize2 className="w-3 h-3" /> Fullscreen Enforced
              </span>
            )}
            {(test.disableCopyPaste ?? true) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-semibold border border-white/15">
                <ClipboardX className="w-3 h-3" /> Copy-Paste Blocked
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-100 text-[11px] font-semibold border border-amber-300/30">
              <EyeOff className="w-3 h-3" /> Max {maxTabs} Tab Switches Allowed
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCcw}
            disabled={stats.COMPLETED === 0 && enriched.filter((a) => a._bucket === 'COMPLETED').length === 0}
            loading={busy === 'COMPLETED_ALL'}
            onClick={reassignAllCompleted}
            className="bg-white text-emerald-950 hover:bg-emerald-50 border-white font-extrabold"
          >
            Reassign Test to All Completed ({stats.COMPLETED})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={exportCsv}
            disabled={!enriched.length}
            className="bg-white/15 text-white hover:bg-white/25 border-white/25"
          >
            Export Report CSV
          </Button>
        </div>
      </div>

      {/* ── 5 Live KPI Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpis.map((k) => {
          const Icon = k.icon;
          const active = filter === k.key && k.label !== 'Not Started';
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => {
                setActiveTab('ATTEMPTS');
                if (k.label !== 'Not Started') {
                  setFilter(filter === k.key ? 'ALL' : k.key);
                }
              }}
              className={`text-left p-4 rounded-2xl border bg-white transition-all shadow-2xs cursor-pointer ${
                active
                  ? 'ring-2 ring-emerald-500 border-emerald-400'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  {k.label}
                </span>
                <span className={`w-8 h-8 rounded-xl border flex items-center justify-center ${k.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5">{k.value}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{k.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ── Progress Bar + Proctoring Summary ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2.5">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-700" />
              Attempt Progress Breakdown ({stats.total} started)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> Top {stats.topScore}/{test.totalMarks}
              {stats.avgDuration !== null ? ` • avg ${stats.avgDuration} min` : ''}
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
            {(['COMPLETED', 'LIVE', 'AUTO_SUBMITTED', 'TIMED_OUT'] as AttemptBucket[]).map((b) => {
              const pct = stats.total ? (stats[b] / stats.total) * 100 : 0;
              const color = {
                COMPLETED: 'bg-emerald-500',
                LIVE: 'bg-sky-500',
                AUTO_SUBMITTED: 'bg-rose-500',
                TIMED_OUT: 'bg-amber-400',
              }[b];
              return pct > 0 ? (
                <div
                  key={b}
                  className={color}
                  style={{ width: `${pct}%` }}
                  title={`${BUCKET_META[b].label}: ${stats[b]}`}
                />
              ) : null;
            })}
          </div>
          <div className="flex flex-wrap gap-4 mt-2.5 text-[11px] font-semibold text-slate-600">
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5" />
              Completed ({stats.COMPLETED})
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-500 mr-1.5" />
              Writing Now ({stats.LIVE})
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 mr-1.5" />
              Auto-Submitted ({stats.AUTO_SUBMITTED})
            </span>
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5" />
              Time Expired ({stats.TIMED_OUT})
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-2xs grid grid-cols-3 gap-2 text-center items-center">
          <div className="p-2 rounded-xl bg-rose-50/60 border border-rose-100">
            <div className="text-2xl font-black text-rose-600">{stats.tabs}</div>
            <div className="text-[11px] text-slate-600 font-bold">Tab Switches</div>
          </div>
          <div className="p-2 rounded-xl bg-amber-50/60 border border-amber-100">
            <div className="text-2xl font-black text-amber-600">{stats.fs}</div>
            <div className="text-[11px] text-slate-600 font-bold">Fullscreen Exits</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ATTEMPTS');
              setFilter(filter === 'FLAGGED' ? 'ALL' : 'FLAGGED');
            }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              filter === 'FLAGGED'
                ? 'bg-rose-100 border-rose-300 ring-2 ring-rose-300'
                : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
            }`}
          >
            <div className="text-2xl font-black text-slate-900">{stats.flagged}</div>
            <div className="text-[11px] text-slate-600 font-bold">Flagged Students</div>
          </button>
        </div>
      </div>

      {/* ── Page Section Tabs: Student Attempts vs Test Questions ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('ATTEMPTS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'ATTEMPTS'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Student Attempts &amp; Proctoring ({enriched.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('QUESTIONS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'QUESTIONS'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            Configured Questions &amp; Marks ({questionsList.length + mcqsList.length})
          </button>
        </div>

        {activeTab === 'ATTEMPTS' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'LIVE', 'COMPLETED', 'AUTO_SUBMITTED', 'TIMED_OUT', 'FLAGGED'] as FilterKey[]).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border cursor-pointer ${
                    filter === f
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f === 'ALL'
                    ? `All (${enriched.length})`
                    : f === 'FLAGGED'
                      ? `Flagged (${stats.flagged})`
                      : `${BUCKET_META[f].label} (${stats[f]})`}
                </button>
              ),
            )}
          </div>
        )}
      </div>

      {activeTab === 'QUESTIONS' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Test Question Paper ({questionsList.length} Coding • {mcqsList.length} MCQ)
              </h3>
              <p className="text-xs text-slate-500">
                Total Marks: {test.totalMarks} • Pass Threshold: {test.passPercentage}%
              </p>
            </div>
            {onEditTest && (
              <Button variant="secondary" size="sm" icon={Edit3} onClick={() => onEditTest(test)}>
                Arrange / Edit Questions
              </Button>
            )}
          </div>

          {questionsList.length === 0 && mcqsList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No questions configured for this test yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {questionsList.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-black flex items-center justify-center">
                      Q{q.orderIndex ?? idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{q.problem?.title || 'Coding Question'}</div>
                      <div className="text-[11px] font-mono text-slate-400">/{q.problem?.slug}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {q.problem?.difficulty && <StatusBadge value={q.problem.difficulty} />}
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-extrabold">
                      {q.marks} Marks
                    </span>
                  </div>
                </div>
              ))}
              {mcqsList.map((m, idx) => (
                <div
                  key={m.id || `mcq-${idx}`}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 font-black flex items-center justify-center">
                      M{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{m.prompt}</div>
                      <div className="text-[11px] text-slate-500">
                        {(m.options || []).length} options • Topic: {m.topic || 'General'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-extrabold">
                    {m.marks} Marks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* ── Reassign & Search Action Bar ── */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border border-amber-200/90 bg-amber-50/70 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-amber-950">Reassign Controls:</span>
              <Button
                variant="secondary"
                size="sm"
                icon={RotateCcw}
                disabled={enriched.filter((a) => a._bucket === 'COMPLETED').length === 0}
                loading={busy === 'COMPLETED_ALL'}
                onClick={reassignAllCompleted}
                title="Reassign a fresh retake of this test to all students who have already completed it"
                className="border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50"
              >
                Reassign Test to All Completed ({enriched.filter((a) => a._bucket === 'COMPLETED').length})
              </Button>
              <button
                type="button"
                className="underline font-semibold text-amber-900 cursor-pointer"
                onClick={() => selectBucket(['COMPLETED'])}
              >
                Select completed ({enriched.filter((a) => a._bucket === 'COMPLETED').length})
              </button>
              <button
                type="button"
                className="underline font-semibold text-amber-900 cursor-pointer"
                onClick={() => selectBucket(['AUTO_SUBMITTED', 'TIMED_OUT'])}
              >
                Select auto-submitted &amp; expired ({stats.AUTO_SUBMITTED + stats.TIMED_OUT})
              </button>
              {selected.size > 0 && (
                <button
                  type="button"
                  className="underline text-slate-600 cursor-pointer"
                  onClick={() => setSelected(new Set())}
                >
                  Clear ({selected.size})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by User ID, email or name…"
                  className="pl-8 w-56 bg-white"
                />
              </div>
              <select
                value={bulkMode}
                onChange={(e) => setBulkMode(e.target.value as TestReassignMode)}
                className="text-xs border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white font-semibold"
              >
                <option value="FRESH_RESET">Fresh retake</option>
                <option value="RESUME">Unlock &amp; resume (keep answers)</option>
              </select>
              <input
                type="number"
                min={5}
                max={600}
                value={bulkMinutes}
                onChange={(e) => setBulkMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))}
                className="w-16 text-xs border border-slate-200 rounded-xl px-2 py-1.5 bg-white font-semibold"
              />
              <span className="text-slate-600 font-semibold">min</span>
              <Button
                variant="primary"
                size="sm"
                icon={RotateCcw}
                disabled={selected.size === 0}
                loading={busy === 'BULK'}
                onClick={reassignBulk}
              >
                Reassign {selected.size || ''} Selected
              </Button>
            </div>
          </div>

          {/* ── Inline Code Inspector ── */}
          {inspectAttempt && (
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/70 pb-2.5">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900">
                    Submitted Code &amp; Answers —{' '}
                    {inspectAttempt.user?.name || inspectAttempt.user?.email} (ID: {inspectAttempt._userId})
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Score: <strong>{inspectAttempt.score ?? 0}/{test.totalMarks}</strong> (
                    {Math.round(inspectAttempt.percentage ?? 0)}%) • Tab Switches:{' '}
                    <strong>{inspectAttempt._tabs}/{maxTabs}</strong> • Fullscreen Exits:{' '}
                    <strong>{inspectAttempt._fs}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={RotateCcw}
                    loading={busy === inspectAttempt._userId}
                    onClick={() =>
                      reassignOne(
                        inspectAttempt,
                        inspectAttempt._bucket === 'COMPLETED' ? 'FRESH_RESET' : 'RESUME',
                      )
                    }
                  >
                    {inspectAttempt._bucket === 'COMPLETED' ? 'Reassign Test (Retake)' : 'Unlock & Reassign'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setInspectAttempt(null)}>
                    Close Code View
                  </Button>
                </div>
              </div>
              {(inspectAttempt.answers || []).length === 0 ? (
                <div className="text-xs text-slate-500">No code answers recorded for this attempt.</div>
              ) : (
                <div className="space-y-2.5">
                  {(inspectAttempt.answers || []).map((ans: any, i: number) => (
                    <div key={ans.id || i} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {ans.problem?.title || `Question ${i + 1}`} ({ans.language || 'python'})
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={ans.verdict || ans.status || 'DRAFT'} />
                          <span className="font-bold text-emerald-800">
                            {ans.marksAwarded ?? 0} pts ({ans.testsPassed ?? 0}/{ans.totalTests ?? 0} cases)
                          </span>
                        </div>
                      </div>
                      <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-60">
                        {ans.code || '// No code submitted'}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Full-Page Student Attempts & Proctoring Table ── */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/90 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider border-b border-slate-200/85">
                  <tr>
                    <th className="p-3 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={visible.length > 0 && visible.every((a) => selected.has(a._userId))}
                        onChange={(e) =>
                          setSelected((prev) => {
                            const n = new Set(prev);
                            visible.forEach((a) =>
                              e.target.checked ? n.add(a._userId) : n.delete(a._userId),
                            );
                            return n;
                          })
                        }
                      />
                    </th>
                    <th className="p-3 text-left">Student</th>
                    <th className="p-3 text-left">Attempt State</th>
                    <th className="p-3 text-left">Score</th>
                    <th className="p-3 text-left">Proctoring Details</th>
                    <th className="p-3 text-left">Timing</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && attempts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-400">
                        Loading student attempts and proctoring logs…
                      </td>
                    </tr>
                  ) : visible.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-500 space-y-2">
                        <Users className="w-6 h-6 mx-auto text-slate-300" />
                        <div className="font-bold text-slate-700">
                          {search.trim()
                            ? 'No student attempt matches this User ID / email.'
                            : 'No student attempts recorded in this filter yet.'}
                        </div>
                        <div>
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={UserCheck}
                            onClick={() => onOpenReassign(test.id, search.trim() || undefined)}
                          >
                            Search &amp; Reassign Student by ID / Email
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    visible.map((a) => {
                      const meta = BUCKET_META[a._bucket as AttemptBucket];
                      const isOpen = expanded === a.id;
                      const violations: any[] = Array.isArray(a.violations) ? a.violations : [];
                      return (
                        <React.Fragment key={a.id}>
                          <tr className={`${a._atRisk ? 'bg-rose-50/40' : ''} hover:bg-slate-50/80`}>
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={selected.has(a._userId)}
                                onChange={() => toggleSel(a._userId)}
                              />
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => setExpanded(isOpen ? null : a.id)}
                                className="flex items-start gap-2 text-left cursor-pointer"
                              >
                                {isOpen ? (
                                  <ChevronDown className="w-4 h-4 mt-0.5 text-slate-400" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 mt-0.5 text-slate-400" />
                                )}
                                <span>
                                  <span className="block font-bold text-slate-900">
                                    {a.user?.name || a.user?.username || 'Student'}
                                  </span>
                                  <span className="block text-[11px] text-slate-500">{a.user?.email}</span>
                                  <span className="block text-[10px] font-mono text-slate-400">
                                    ID: {a._userId}
                                  </span>
                                </span>
                              </button>
                            </td>
                            <td className="p-3">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${meta.tone}`}
                              >
                                {a._bucket === 'LIVE' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                                )}
                                {meta.label}
                              </span>
                              {a._atRisk && (
                                <div className="text-[10px] font-bold text-rose-600 mt-1 inline-flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> Near tab limit
                                </div>
                              )}
                            </td>
                            <td className="p-3">
                              {a._bucket === 'LIVE' ? (
                                <span className="text-sky-700 font-semibold">Writing…</span>
                              ) : (
                                <>
                                  <span className="font-extrabold text-slate-900">{a.score ?? 0}</span>
                                  <span className="text-slate-500">
                                    {' '}
                                    / {test.totalMarks} ({Math.round(a.percentage ?? 0)}%)
                                  </span>
                                  <div
                                    className={`text-[10px] font-bold ${
                                      a.passed ? 'text-emerald-700' : 'text-rose-600'
                                    }`}
                                  >
                                    {a.passed ? 'Passed' : 'Not passed'}
                                  </div>
                                </>
                              )}
                            </td>
                            <td className="p-3">
                              <div>
                                Tab Switches:{' '}
                                <strong className={a._tabs > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                                  {a._tabs}
                                </strong>
                                /{maxTabs}
                                {' • '}Fullscreen Exits:{' '}
                                <strong className={a._fs > 0 ? 'text-amber-600' : 'text-emerald-700'}>
                                  {a._fs}
                                </strong>
                              </div>
                              {a.terminationReason && (
                                <div
                                  className="text-[10px] text-rose-600 max-w-[260px] truncate mt-0.5"
                                  title={a.terminationReason}
                                >
                                  {a.terminationReason}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-[11px] text-slate-600">
                              <div>Started: {fmtTime(a.startedAt)}</div>
                              {a._bucket === 'LIVE' ? (
                                <div className="font-bold text-sky-700">{a._minsLeft} min remaining</div>
                              ) : (
                                <div>
                                  {a.submittedAt
                                    ? `Submitted: ${fmtTime(a.submittedAt)} (${minutesBetween(
                                        a.startedAt,
                                        a.submittedAt,
                                      )}m)`
                                    : `Expired: ${fmtTime(a.expiresAt)}`}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {(a.answers || []).length > 0 && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Code2}
                                    onClick={() => setInspectAttempt(a)}
                                    title="Inspect student's code & per-question verdicts"
                                  >
                                    Code
                                  </Button>
                                )}
                                {a._bucket !== 'LIVE' && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={RotateCcw}
                                    loading={busy === a._userId}
                                    onClick={() =>
                                      reassignOne(
                                        a,
                                        a._bucket === 'COMPLETED' ? 'FRESH_RESET' : 'RESUME',
                                      )
                                    }
                                    title={
                                      a._bucket === 'COMPLETED'
                                        ? 'Reassign a fresh retake of this test to this completed student'
                                        : 'Unlock and resume with answers kept, strikes reset'
                                    }
                                    className={
                                      a._bucket === 'COMPLETED'
                                        ? 'text-emerald-800 border-emerald-200 hover:bg-emerald-50'
                                        : 'text-amber-700 border-amber-200 hover:bg-amber-50'
                                    }
                                  >
                                    {a._bucket === 'COMPLETED' ? 'Reassign Test' : 'Unlock & Resume'}
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={UserCheck}
                                  onClick={() => onOpenReassign(test.id, a._userId)}
                                  title="More reassign options (mode, time, notification)"
                                >
                                  Options…
                                </Button>
                              </div>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr className="bg-slate-50/80">
                              <td />
                              <td colSpan={6} className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <div className="text-[11px] font-bold text-slate-700 mb-1.5">
                                      Proctoring Violation Timeline ({violations.length})
                                    </div>
                                    {violations.length === 0 ? (
                                      <div className="text-[11px] text-emerald-700">
                                        No proctoring violations recorded.
                                      </div>
                                    ) : (
                                      <ol className="space-y-1 max-h-40 overflow-y-auto">
                                        {violations.map((v, i) => (
                                          <li key={v.id || i} className="flex items-center gap-2 text-[11px]">
                                            <span
                                              className={`w-1.5 h-1.5 rounded-full ${
                                                v.type === 'TAB_SWITCH' ? 'bg-rose-500' : 'bg-amber-500'
                                              }`}
                                            />
                                            <span className="font-semibold text-slate-800">
                                              {String(v.type || '').replace(/_/g, ' ')}
                                            </span>
                                            <span className="text-slate-500">
                                              {v.occurredAt ? new Date(v.occurredAt).toLocaleTimeString() : ''}
                                            </span>
                                          </li>
                                        ))}
                                      </ol>
                                    )}
                                  </div>
                                  <div>
                                    <div className="text-[11px] font-bold text-slate-700 mb-1.5">
                                      Per-Question Progress
                                    </div>
                                    {(a.answers || []).length === 0 ? (
                                      <div className="text-[11px] text-slate-500">
                                        No coding answers recorded.
                                      </div>
                                    ) : (
                                      <ul className="space-y-1 max-h-40 overflow-y-auto">
                                        {(a.answers || []).map((ans: any, i: number) => (
                                          <li
                                            key={ans.id || i}
                                            className="flex items-center justify-between gap-2 text-[11px]"
                                          >
                                            <span className="truncate text-slate-800">
                                              {ans.problem?.title || `Question ${i + 1}`}
                                            </span>
                                            <span className="text-slate-500 shrink-0">
                                              {ans.isSubmitted
                                                ? `${ans.marksAwarded ?? 0} pts • ${ans.testsPassed ?? 0}/${
                                                    ans.totalTests ?? 0
                                                  }`
                                                : ans.status || 'draft'}
                                            </span>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
