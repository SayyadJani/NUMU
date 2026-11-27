'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Building2,
  Activity,
  ClipboardCheck,
  RotateCcw,
  ArrowRight,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Download,
  CheckCircle2,
  Flame,
  GraduationCap,
  BellRing,
  Filter,
} from 'lucide-react';
import {
  adminApi,
  downloadCsv,
  type AdminOverviewData,
  type AdminBatchItem,
  type TopicCurriculumItem,
  type AdminWideStudentAnalyticsResponse,
  type AdminDashboardIntelligenceResponse,
} from '@/lib/api';
import {
  SectionCard,
  DataTable,
  Modal,
  Button,
  StatusBadge,
} from '@/components/ui/primitives';
import {
  DeltaBadge,
  ActivityTrendChartCard,
  CrossTrackAndBottlenecksSection,
  BatchPlacementReadinessSection,
  ExamProctoringRadarSection,
  SystemAndJudgeHealthStrip,
  StudentNudgeModal,
} from './overview/DashboardIntelligenceWidgets';

export type AdminModuleTab =
  | 'overview'
  | 'dsa-hub'
  | 'questions'
  | 'topics'
  | 'development'
  | 'system-design'
  | 'core-cs'
  | 'tests'
  | 'notifications'
  | 'students'
  | 'batches'
  | 'submissions';

export function OverviewPanel({
  onNavigate,
  onNotify,
}: {
  onNavigate: (tab: AdminModuleTab) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  // Global Dashboard Scope Filters (7d/30d/90d + Batch + Grad Year)
  const [daysWindow, setDaysWindow] = useState<7 | 30 | 90>(30);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [selectedGradYear, setSelectedGradYear] = useState<string>('');

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [batches, setBatches] = useState<AdminBatchItem[]>([]);
  const [studentWide, setStudentWide] = useState<AdminWideStudentAnalyticsResponse | null>(null);
  const [topicStats, setTopicStats] = useState<TopicCurriculumItem[]>([]);
  const [intelligence, setIntelligence] =
    useState<AdminDashboardIntelligenceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Student Focus Toggle: Top Performers vs Needs Attention
  const [studentTab, setStudentTab] = useState<'top' | 'attention'>('top');

  // Inline Batch Deep-Dive Modal
  const [selectedBatchDetail, setSelectedBatchDetail] = useState<any | null>(null);
  const [loadingBatchDetail, setLoadingBatchDetail] = useState(false);

  // 1-Click Proctoring Reassign Loading State
  const [reassigningId, setReassigningId] = useState<string | null>(null);

  // Targeted Nudge Modal State
  const [nudgeRecipients, setNudgeRecipients] = useState<
    Array<{ id: string; name: string; email?: string }>
  >([]);
  const [nudgeModalOpen, setNudgeModalOpen] = useState(false);
  const [sendingNudge, setSendingNudge] = useState(false);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const startDateIso = new Date(
        Date.now() - daysWindow * 86_400_000,
      ).toISOString();

      const [ovRes, batchRes, wideRes, topRes, intelRes] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listBatches().catch(() => [] as AdminBatchItem[]),
        adminApi
          .getAdminWideStudentsAnalytics({
            limit: 25,
            sortBy: 'solved',
            sortOrder: 'desc',
            batchId: selectedBatchId || undefined,
            startDate: startDateIso,
          })
          .catch(() => null),
        adminApi.getTopicsCurriculum().catch(() => [] as TopicCurriculumItem[]),
        adminApi
          .getDashboardIntelligence({
            days: daysWindow,
            batchId: selectedBatchId || undefined,
            gradYear: selectedGradYear ? Number(selectedGradYear) : undefined,
          })
          .catch(() => null),
      ]);
      setOverview(ovRes);
      setBatches(Array.isArray(batchRes) ? batchRes : []);
      setStudentWide(wideRes);
      setTopicStats(Array.isArray(topRes) ? topRes : []);
      setIntelligence(intelRes);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load application analytics', 'error');
    } finally {
      setLoading(false);
    }
  }, [daysWindow, selectedBatchId, selectedGradYear, onNotify]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleInspectBatch = async (batch: AdminBatchItem) => {
    try {
      setLoadingBatchDetail(true);
      const detail = await adminApi.getBatchAnalytics(batch.id);
      setSelectedBatchDetail(detail);
    } catch (err: any) {
      onNotify(err.message || 'Unable to load batch breakdown', 'error');
    } finally {
      setLoadingBatchDetail(false);
    }
  };

  const handleReassignAttempt = async (
    testId: string,
    attemptId: string,
    studentName: string,
  ) => {
    try {
      setReassigningId(attemptId);
      const res = await adminApi.reassignTestAttempt(testId, attemptId, {
        extraMinutes: 15,
      });
      onNotify(
        res.message || `Reassigned test attempt for ${studentName} (+15 mins granted)`,
      );
      await loadAnalytics();
    } catch (err: any) {
      onNotify(err.message || 'Failed to reassign attempt', 'error');
    } finally {
      setReassigningId(null);
    }
  };

  const handleSendStudentNudge = async (payload: {
    userIds: string[];
    title: string;
    message: string;
    linkUrl: string;
    category: 'ASSIGNMENTS' | 'TESTS' | 'SYSTEM';
  }) => {
    try {
      setSendingNudge(true);
      const res = await adminApi.nudgeStudents(payload);
      onNotify(`Delivered targeted alert to ${res.sentCount} student(s)!`);
      setNudgeModalOpen(false);
    } catch (err: any) {
      onNotify(err.message || 'Failed to send student nudge', 'error');
    } finally {
      setSendingNudge(false);
    }
  };

  // Filter student items locally by gradYear as well if selected
  const filteredStudentItems = useMemo(() => {
    const raw = studentWide?.items || [];
    return raw.filter((s) => {
      if (selectedBatchId && !(s.batches || []).some((b) => b.id === selectedBatchId)) {
        return false;
      }
      if (selectedGradYear && String(s.gradYear || '') !== selectedGradYear) {
        return false;
      }
      return true;
    });
  }, [studentWide, selectedBatchId, selectedGradYear]);

  const stats = overview?.stats;
  const totalStudents =
    selectedBatchId || selectedGradYear
      ? filteredStudentItems.length
      : studentWide?.summary?.totalStudents || stats?.totalStudents || 0;

  const activeStudents7d =
    selectedBatchId || selectedGradYear
      ? filteredStudentItems.filter((s) => s.activityStatus === 'ACTIVE').length
      : (studentWide?.summary?.activeStudentsLast7Days ?? stats?.activeStudents ?? 0);

  const inactiveStudents7d =
    selectedBatchId || selectedGradYear
      ? filteredStudentItems.filter((s) => s.activityStatus === 'INACTIVE_7D').length
      : (studentWide?.summary?.inactiveStudentsOver7Days ?? stats?.inactiveStudents ?? 0);

  const neverActive =
    selectedBatchId || selectedGradYear
      ? filteredStudentItems.filter((s) => s.activityStatus === 'NEVER_ACTIVE').length
      : (studentWide?.summary?.neverActiveStudents ?? 0);

  const activeRetentionPct =
    totalStudents > 0 ? Math.round((activeStudents7d / totalStudents) * 100) : 0;
  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (activeRetentionPct / 100) * circumference;

  const visibleBatches = useMemo(
    () =>
      selectedBatchId
        ? batches.filter((b) => b.id === selectedBatchId)
        : batches,
    [batches, selectedBatchId],
  );

  const avgBatchParticipation = useMemo(() => {
    if (visibleBatches.length === 0) return 0;
    const sum = visibleBatches.reduce((acc, b) => acc + (b.participationRate || 0), 0);
    return Math.round(sum / visibleBatches.length);
  }, [visibleBatches]);

  const totalBatchEnrolled = useMemo(
    () => visibleBatches.reduce((acc, b) => acc + (b.studentCount || 0), 0),
    [visibleBatches],
  );

  // Deduplicated Attention List
  const attentionStudents = useMemo(() => {
    const map = new Map<string, { student: any; reasons: string[] }>();

    filteredStudentItems.forEach((s) => {
      if (
        s.activityStatus !== 'ACTIVE' ||
        s.decliningPerformance ||
        s.testsIncomplete > 0 ||
        s.testsMissed > 0
      ) {
        const reasons: string[] = [];
        if (s.activityStatus === 'INACTIVE_7D') reasons.push('Inactive > 7d');
        if (s.activityStatus === 'NEVER_ACTIVE') reasons.push('Never Active');
        if (s.testsMissed > 0) reasons.push(`Missed ${s.testsMissed} Test(s)`);
        if (s.testsIncomplete > 0) reasons.push('Incomplete Test');
        if (s.decliningPerformance) reasons.push('Declining Score');
        map.set(s.studentId, { student: s, reasons });
      }
    });

    if (!selectedBatchId && !selectedGradYear && studentWide?.attentionAlerts) {
      const addFromAlert = (arr: any[] | undefined, label: string) => {
        (arr || []).forEach((s) => {
          const id = s.studentId || s.userId || s.id;
          if (!id) return;
          const existing = map.get(id) || { student: s, reasons: [] };
          if (!existing.reasons.includes(label)) existing.reasons.push(label);
          map.set(id, existing);
        });
      };
      addFromAlert(studentWide.attentionAlerts.lowActivityStudents, 'Inactive > 7d');
      addFromAlert(studentWide.attentionAlerts.studentsMissingAssessments, 'Missed Test');
      addFromAlert(studentWide.attentionAlerts.studentsWithIncompleteTests, 'Incomplete Test');
      addFromAlert(studentWide.attentionAlerts.studentsWithDecliningPerformance, 'Declining Score');
    }

    return Array.from(map.values());
  }, [filteredStudentItems, selectedBatchId, selectedGradYear, studentWide]);

  const topStudents = useMemo(() => {
    return [...filteredStudentItems]
      .sort((a, b) => (b.questionsSolved ?? 0) - (a.questionsSolved ?? 0))
      .slice(0, 8);
  }, [filteredStudentItems]);

  const openNudgeForAllAtRisk = () => {
    const list = attentionStudents
      .map(({ student }) => ({
        id: student.studentId || student.userId || student.id,
        name: student.name || student.username || student.email,
        email: student.email,
      }))
      .filter((r) => Boolean(r.id));
    if (list.length === 0) {
      onNotify('No at-risk students currently flagged', 'error');
      return;
    }
    setNudgeRecipients(list);
    setNudgeModalOpen(true);
  };

  const openNudgeForSingleStudent = (s: any) => {
    const id = s.studentId || s.userId || s.id;
    if (!id) return;
    setNudgeRecipients([
      { id, name: s.name || s.username || s.email, email: s.email },
    ]);
    setNudgeModalOpen(true);
  };

  const handleExportFullIntelligenceCsv = () => {
    const readiness = intelligence?.batchReadiness || [];
    if (readiness.length === 0 && batches.length === 0) {
      onNotify('No cohort records available to export', 'error');
      return;
    }
    downloadCsv(
      `numu-platform-intelligence-${daysWindow}d.csv`,
      [
        'Batch Name',
        'Students',
        'Placement Readiness (%)',
        'DSA Velocity (%)',
        'Avg Test Score (%)',
        'Active Participation (%)',
        'Gap to 75% Benchmark',
        'Status',
      ],
      readiness.map((r) => [
        r.batchName,
        r.studentCount,
        r.readinessScore,
        r.dsaScore,
        r.testAvgScore,
        r.participationPct,
        r.gapToTarget,
        r.status,
      ]),
    );
    onNotify(`Exported ${daysWindow}-day cohort intelligence CSV`);
  };

  const availableGradYears = intelligence?.filtersApplied?.availableGradYears || [
    2026, 2027, 2028,
  ];
  const deltas = intelligence?.deltas;

  return (
    <div className="space-y-6">
      {/* ══ 0. Sticky Global Filter Bar (7d/30d/90d + Batch + Grad Year) ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 px-2">
            <Filter className="w-3.5 h-3.5 text-[#0b5c39]" />
            <span>Analytics Scope:</span>
          </span>

          {/* Time Window Selector */}
          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-xl">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDaysWindow(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  daysWindow === d
                    ? 'bg-[#0b5c39] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>

          {/* Batch Filter */}
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#0b5c39]"
          >
            <option value="">All Batches ({batches.length})</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.studentCount})
              </option>
            ))}
          </select>

          {/* Graduation Year Filter */}
          <select
            value={selectedGradYear}
            onChange={(e) => setSelectedGradYear(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#0b5c39]"
          >
            <option value="">All Grad Years</option>
            {availableGradYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                Class of {yr}
              </option>
            ))}
          </select>

          {(selectedBatchId || selectedGradYear || daysWindow !== 30) && (
            <button
              type="button"
              onClick={() => {
                setSelectedBatchId('');
                setSelectedGradYear('');
                setDaysWindow(30);
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 underline cursor-pointer px-1"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            onClick={handleExportFullIntelligenceCsv}
          >
            Export Readiness CSV
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={RotateCcw}
            loading={loading}
            onClick={loadAnalytics}
          >
            Sync Live
          </Button>
        </div>
      </div>

      {/* ══ 1. Executive Analytics Banner + 7-Day Student Retention Ring ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06331e] via-[#0b5c39] to-[#08482c] text-white shadow-xs p-6 sm:p-7 flex flex-col justify-between min-h-[205px]">
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-[80px]"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_left,rgba(0,0,0,0.8),transparent)]"
            aria-hidden
          />

          <div className="relative z-10 space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200 backdrop-blur-xs">
              <BarChart3 className="w-3 h-3 text-[#cff07c]" />
              Live Application &amp; Cohort Intelligence ({daysWindow}-Day Window)
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Students, Batches &amp; Placement Readiness Command
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Monitor daily learner velocity, cross-track mastery (DSA, Core CS, System Design, Dev), cohort placement benchmarks, live exam attendance funnels, and trigger 1-click interventions.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 pt-5">
            <Button
              className="bg-[#cff07c] hover:bg-[#bde864] text-slate-900 border-none font-extrabold shadow-sm"
              icon={Users}
              onClick={() => onNavigate('students')}
            >
              Student 360° Directory
            </Button>
            <button
              type="button"
              onClick={() => onNavigate('batches')}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all cursor-pointer backdrop-blur-xs inline-flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Batches ({visibleBatches.length})</span>
            </button>
            {attentionStudents.length > 0 && (
              <button
                type="button"
                onClick={openNudgeForAllAtRisk}
                className="px-3.5 py-2 rounded-xl bg-rose-500/90 hover:bg-rose-500 border border-rose-300/30 text-xs font-extrabold text-white transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Nudge {attentionStudents.length} At-Risk Student(s)</span>
              </button>
            )}
          </div>
        </div>

        {/* Student Activity & Retention Breakdown Card */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/85 shadow-2xs p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Student Activity Health
              </span>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">
                7-Day Engagement &amp; Retention
              </h3>
            </div>
            <StatusBadge
              value={attentionStudents.length > 0 ? 'DRAFT' : 'PUBLISHED'}
              label={
                attentionStudents.length > 0
                  ? `${attentionStudents.length} At-Risk`
                  : 'All Healthy'
              }
            />
          </div>

          <div className="flex items-center gap-5 my-3">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="8"
                />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#0b5c39"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-base font-black text-slate-900 leading-none">
                  {activeRetentionPct}%
                </span>
                <span className="text-[9px] font-bold uppercase text-slate-400 mt-0.5">
                  Active
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Active (Last 7d)</span>
                <span className="font-extrabold text-emerald-700">{activeStudents7d}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Inactive (&gt;7d)</span>
                <span className="font-extrabold text-amber-600">{inactiveStudents7d}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Never Active</span>
                <span className="font-extrabold text-slate-700">{neverActive}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Cohort Enrolled</span>
                <span className="font-extrabold text-slate-900">{totalBatchEnrolled}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              Avg Cohort Active: <strong className="text-slate-800">{avgBatchParticipation}%</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="font-bold text-[#0b5c39] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Inspect Students <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* ══ 2. Core Application KPIs with Period-over-Period Delta Badges ══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Learners',
            value: deltas?.activeLearnersCurrent ?? activeStudents7d,
            sub: `Of ${totalStudents} enrolled students`,
            delta: deltas?.activeLearnersDeltaPct ?? 0,
            suffix: '%',
            icon: Users,
            tab: 'students' as AdminModuleTab,
          },
          {
            label: `${daysWindow}d Submissions`,
            value: deltas?.submissionsCurrent ?? stats?.totalSubmissions ?? 0,
            sub: `${stats?.acceptedSubmissions ?? 0} total accepted solutions`,
            delta: deltas?.submissionsDeltaPct ?? 0,
            suffix: '%',
            icon: Activity,
            tab: 'submissions' as AdminModuleTab,
          },
          {
            label: 'Solve Accuracy (AC Rate)',
            value: `${deltas?.acRateCurrent ?? stats?.submissionPassRate ?? 0}%`,
            sub: 'Judge0 accepted verdict ratio',
            delta: deltas?.acRateDeltaPts ?? 0,
            suffix: ' pts',
            icon: TrendingUp,
            tab: 'submissions' as AdminModuleTab,
          },
          {
            label: 'Avg Assessment Score',
            value: `${deltas?.testAvgCurrent || stats?.averageAssessmentScore || 0}%`,
            sub: `${stats?.completedAttempts ?? 0} completed • ${stats?.autoSubmittedAttempts ?? 0} auto-ended`,
            delta: deltas?.testAvgDeltaPts ?? 0,
            suffix: ' pts',
            icon: ClipboardCheck,
            tab: 'tests' as AdminModuleTab,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              onClick={() => onNavigate(kpi.tab)}
              className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-2xs hover:border-emerald-300 hover:shadow-sm transition-all cursor-pointer space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0b5c39] border border-emerald-200/80 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-black text-slate-900 tabular-nums">
                  {kpi.value}
                </span>
                <DeltaBadge
                  value={kpi.delta}
                  suffix={kpi.suffix}
                  label={`vs prev ${daysWindow}d`}
                />
              </div>
              <div className="text-[11px] text-slate-500 font-medium truncate">
                {kpi.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* ══ 3. Interactive Time-Series Activity & Submissions Chart ══ */}
      {intelligence && (
        <ActivityTrendChartCard
          days={daysWindow}
          timeSeries={intelligence.timeSeries}
        />
      )}

      {/* ══ 4. Batch-Wise Progress & Placement Readiness Benchmarks (75% Target) ══ */}
      <BatchPlacementReadinessSection
        batchReadiness={intelligence?.batchReadiness || []}
        batches={visibleBatches}
        loadingBatchDetail={loadingBatchDetail}
        onInspectBatch={handleInspectBatch}
        onOpenBatchesPage={() => onNavigate('batches')}
      />

      {/* ══ 5. Cross-Track 4-Pillar Completion Funnel + Bottleneck Questions ══ */}
      {intelligence && (
        <CrossTrackAndBottlenecksSection
          trackFunnel={intelligence.trackFunnel}
          bottleneckItems={intelligence.bottleneckItems}
          onNavigate={onNavigate}
        />
      )}

      {/* ══ 6. Live Exam Proctoring Radar & Assessment Attendance Funnel ══ */}
      {intelligence && (
        <ExamProctoringRadarSection
          examRadar={intelligence.examRadar}
          reassigningId={reassigningId}
          onReassignAttempt={handleReassignAttempt}
          onOpenTestsPage={() => onNavigate('tests')}
        />
      )}

      {/* ══ 7. Topic Mastery + Student Leaderboard & 1-Click Nudge Queue ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <SectionCard
            title="DSA Domain Mastery & Accuracy"
            subtitle="Submission volume, Easy/Medium/Hard balance, and solve accuracy per syllabus topic"
            icon={BarChart3}
          >
            {topicStats.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No topic analytics recorded yet.
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                {topicStats.map((topic) => {
                  const acc = Math.min(100, Math.max(0, topic.accuracyRate || 0));
                  const barColor =
                    acc >= 70
                      ? 'bg-emerald-500'
                      : acc >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                  return (
                    <div
                      key={topic.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-slate-900">
                            {topic.name}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {topic.publishedCount} published •{' '}
                            <span className="text-emerald-700 font-semibold">
                              E:{topic.difficultyDistribution?.EASY ?? 0}
                            </span>{' '}
                            •{' '}
                            <span className="text-amber-700 font-semibold">
                              M:{topic.difficultyDistribution?.MEDIUM ?? 0}
                            </span>{' '}
                            •{' '}
                            <span className="text-rose-700 font-semibold">
                              H:{topic.difficultyDistribution?.HARD ?? 0}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-black text-slate-900 tabular-nums">
                            {acc}% Accuracy
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            {topic.acceptedSubmissions}/{topic.totalSubmissions} AC
                          </div>
                        </div>
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                          style={{ width: `${acc}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Student Leaderboard & Actionable Intervention Queue */}
        <div className="lg:col-span-6">
          <SectionCard
            title="Student Leaderboard & Actionable Intervention Queue"
            subtitle="Top performers and flagged at-risk students with 1-click in-app nudge alerts"
            icon={GraduationCap}
            actions={
              <div className="flex items-center gap-1.5 flex-wrap">
                {studentTab === 'attention' && attentionStudents.length > 0 && (
                  <Button
                    size="sm"
                    variant="danger"
                    icon={BellRing}
                    onClick={openNudgeForAllAtRisk}
                  >
                    Nudge All ({attentionStudents.length})
                  </Button>
                )}
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setStudentTab('top')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      studentTab === 'top'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Top ({topStudents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentTab('attention')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      studentTab === 'attention'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    At-Risk ({attentionStudents.length})
                  </button>
                </div>
              </div>
            }
          >
            {studentTab === 'top' ? (
              topStudents.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No student performance records match the current filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
                  {topStudents.map((stu, idx) => (
                    <div
                      key={stu.studentId}
                      onClick={() => onNavigate('students')}
                      className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-emerald-50/40 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-[#0b5c39] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {stu.name || stu.username || stu.email}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {stu.batches?.[0]?.name || stu.college || stu.email}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 text-xs">
                        <div className="text-right">
                          <div className="font-extrabold text-slate-900 tabular-nums">
                            {stu.questionsSolved} Solved
                          </div>
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            {stu.accuracy}% AC
                            {stu.avgTestScore !== null ? ` • ${stu.avgTestScore}% Test` : ''}
                          </div>
                        </div>
                        {stu.currentStreak > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                            <Flame className="w-3 h-3 text-amber-500" />
                            {stu.currentStreak}d
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : attentionStudents.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <div className="text-xs font-extrabold text-slate-800">
                  Zero At-Risk Students Detected
                </div>
                <p className="text-[11px] text-slate-500">
                  All enrolled students in this filter scope are active and on track.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
                {attentionStudents.map(({ student: s, reasons }, idx) => (
                  <div
                    key={s.studentId || s.userId || idx}
                    className="py-3 px-2 flex items-start justify-between gap-3 hover:bg-rose-50/40 rounded-xl transition-colors"
                  >
                    <div
                      onClick={() => onNavigate('students')}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">{s.name || s.username || s.email}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                        {s.batches?.[0]?.name || s.email}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {reasons.map((r, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
                      icon={BellRing}
                      onClick={() => openNudgeForSingleStudent(s)}
                    >
                      Send Nudge
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {/* ══ 8. Judge0 Execution Queue & Language Runtime Telemetry ══ */}
      {intelligence && (
        <SystemAndJudgeHealthStrip systemHealth={intelligence.systemHealth} />
      )}

      {/* ══ 9. Recent Assessment Attempts & Code Submissions ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-emerald-700" />
              Recent Proctored Test Attempts
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tests')}
              className="text-xs font-bold text-[#0b5c39] hover:underline cursor-pointer"
            >
              All Assessments →
            </button>
          </div>
          <DataTable
            loading={loading}
            rows={(overview?.recentAttempts || []).slice(0, 5)}
            rowKey={(a: any) => a.id}
            emptyMessage="No test attempts recorded yet."
            columns={[
              {
                key: 'student',
                header: 'Student',
                render: (a: any) => (
                  <div>
                    <div className="font-bold text-slate-900">
                      {a.user?.name || a.user?.email}
                    </div>
                    <div className="text-[11px] text-slate-400">{a.test?.title}</div>
                  </div>
                ),
              },
              {
                key: 'score',
                header: 'Score',
                render: (a: any) => (
                  <span className="font-bold text-slate-800">
                    {a.score}/{a.test?.totalMarks ?? 100} ({a.percentage}%)
                  </span>
                ),
              },
              {
                key: 'switches',
                header: 'Proctoring',
                render: (a: any) => (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={
                        a.tabSwitchCount > 0
                          ? 'font-bold text-rose-600'
                          : 'text-emerald-700 font-semibold'
                      }
                    >
                      {a.tabSwitchCount ?? 0}/{a.test?.maxTabSwitches ?? 3} tabs
                    </span>
                    {a.autoSubmitted && <StatusBadge value="VIOLATION" label="Auto-Ended" />}
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (a: any) => <StatusBadge value={a.status} />,
              },
            ]}
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-700" />
              Recent Student Submissions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="text-xs font-bold text-[#0b5c39] hover:underline cursor-pointer"
            >
              Submission Log →
            </button>
          </div>
          <DataTable
            loading={loading}
            rows={(overview?.recentSubmissions || []).slice(0, 5)}
            rowKey={(s: any) => s.id}
            emptyMessage="No code submissions yet."
            columns={[
              {
                key: 'student',
                header: 'Student',
                render: (s: any) => (
                  <div>
                    <div className="font-bold text-slate-900">
                      {s.user?.name || s.user?.email}
                    </div>
                    <div className="text-[11px] text-slate-400">{s.problem?.title}</div>
                  </div>
                ),
              },
              {
                key: 'lang',
                header: 'Lang',
                render: (s: any) => (
                  <span className="font-mono uppercase text-[11px]">{s.language}</span>
                ),
              },
              {
                key: 'verdict',
                header: 'Verdict',
                render: (s: any) => <StatusBadge value={s.verdict} />,
              },
              {
                key: 'tests',
                header: 'Tests',
                render: (s: any) => (
                  <span className="font-mono text-slate-600">
                    {s.testsPassed}/{s.totalTests}
                  </span>
                ),
              },
            ]}
          />
        </div>
      </div>

      {/* ══ Modal A: Inline Batch Progress Deep-Dive ══ */}
      <Modal
        open={Boolean(selectedBatchDetail)}
        onClose={() => setSelectedBatchDetail(null)}
        title={`Batch Progress Breakdown: ${selectedBatchDetail?.batch?.name || ''}`}
        subtitle={
          selectedBatchDetail?.batch?.description ||
          'Cohort participation, assessment average, topic accuracy, and student leaderboard'
        }
        maxWidth="max-w-4xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedBatchDetail(null)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setSelectedBatchDetail(null);
                onNavigate('batches');
              }}
            >
              Manage Roster in Batches
            </Button>
          </>
        }
      >
        {selectedBatchDetail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Total Students
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {selectedBatchDetail.summary?.totalStudents ?? 0}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[10px] font-bold uppercase text-emerald-700">
                  Active Students
                </div>
                <div className="text-xl font-black text-emerald-950 mt-1">
                  {selectedBatchDetail.summary?.activeStudents ?? 0}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200">
                <div className="text-[10px] font-bold uppercase text-sky-700">
                  Avg Test Score
                </div>
                <div className="text-xl font-black text-sky-950 mt-1">
                  {selectedBatchDetail.summary?.batchAvgTestScore ??
                    selectedBatchDetail.summary?.averageAssessmentScore ??
                    0}
                  %
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200">
                <div className="text-[10px] font-bold uppercase text-rose-700">
                  Needs Attention
                </div>
                <div className="text-xl font-black text-rose-950 mt-1">
                  {selectedBatchDetail.summary?.studentsNeedingAttentionCount ??
                    selectedBatchDetail.summary?.studentsRequiringAttentionCount ??
                    0}
                </div>
              </div>
            </div>

            {Array.isArray(selectedBatchDetail.topicPerformance) &&
              selectedBatchDetail.topicPerformance.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Cohort Topic Accuracy
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedBatchDetail.topicPerformance.map((tp: any) => (
                      <div
                        key={tp.slug || tp.name}
                        className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">{tp.name}</span>
                          <span className="font-extrabold text-[#0b5c39]">{tp.accuracy}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.min(100, tp.accuracy || 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Student Progress in This Batch
              </div>
              <DataTable
                rows={
                  selectedBatchDetail.studentComparisons ||
                  selectedBatchDetail.leaderboard ||
                  []
                }
                rowKey={(r: any) => r.userId || r.email}
                emptyMessage="No student activity recorded in this batch yet."
                columns={[
                  {
                    key: 'name',
                    header: 'Student',
                    render: (r: any) => (
                      <div>
                        <div className="font-bold text-slate-900">{r.name}</div>
                        <div className="text-[11px] text-slate-400">{r.email}</div>
                      </div>
                    ),
                  },
                  {
                    key: 'solved',
                    header: 'Solved',
                    render: (r: any) => (
                      <span className="font-extrabold text-slate-800">
                        {r.problemsSolved ?? 0}
                      </span>
                    ),
                  },
                  {
                    key: 'acc',
                    header: 'Accuracy',
                    render: (r: any) => <span>{r.submissionAccuracy ?? 0}%</span>,
                  },
                  {
                    key: 'test',
                    header: 'Avg Test',
                    render: (r: any) => (
                      <span>
                        {r.avgTestPercentage !== null && r.avgTestPercentage !== undefined
                          ? `${r.avgTestPercentage}%`
                          : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'flag',
                    header: 'Health',
                    render: (r: any) =>
                      r.needsAttention || r.requiresAttention ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            value="VIOLATION"
                            label={r.attentionReasons?.[0] || 'Needs Attention'}
                          />
                          <button
                            type="button"
                            onClick={() => openNudgeForSingleStudent(r)}
                            className="text-[11px] font-bold text-[#0b5c39] hover:underline cursor-pointer"
                          >
                            Nudge
                          </button>
                        </div>
                      ) : (
                        <StatusBadge value="PUBLISHED" label="On Track" />
                      ),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* ══ Modal B: Targeted Student Intervention / Nudge Composer ══ */}
      <StudentNudgeModal
        open={nudgeModalOpen}
        recipients={nudgeRecipients}
        sending={sendingNudge}
        onClose={() => setNudgeModalOpen(false)}
        onSend={handleSendStudentNudge}
      />
    </div>
  );
}
