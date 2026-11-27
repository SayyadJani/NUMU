'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Eye,
  Flame,
  Layers,
  RotateCcw,
  Send,
  Server,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AdminBatchItem,
  AdminDashboardIntelligenceResponse,
} from '@/lib/api';
import type { AdminModuleTab } from '@/components/panels/OverviewPanel';
import {
  SectionCard,
  Modal,
  Button,
  FormField,
  Input,
  Textarea,
  StatusBadge,
} from '@/components/ui/primitives';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Delta Pill Helper (+14% vs prev period)
// ─────────────────────────────────────────────────────────────────────────────

export function DeltaBadge({
  value,
  suffix = '%',
  label = 'vs prev',
}: {
  value: number;
  suffix?: string;
  label?: string;
}) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
        isPositive
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : isNegative
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {isPositive ? (
        <TrendingUp className="w-2.5 h-2.5" />
      ) : isNegative ? (
        <TrendingDown className="w-2.5 h-2.5" />
      ) : null}
      <span>
        {isPositive ? `+${value}` : value}
        {suffix} {label}
      </span>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Interactive Time-Series Activity & Submissions Chart (7d / 30d / 90d)
// ─────────────────────────────────────────────────────────────────────────────

export function ActivityTrendChartCard({
  days,
  timeSeries,
}: {
  days: number;
  timeSeries: AdminDashboardIntelligenceResponse['timeSeries'];
}) {
  const [metric, setMetric] = useState<'submissions' | 'learners' | 'practice'>('submissions');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Downsample 90-day view into 30 3-day buckets so bars stay crisp and readable
  const displayPoints = React.useMemo(() => {
    if (timeSeries.length <= 32) return timeSeries;
    const step = Math.ceil(timeSeries.length / 30);
    const grouped: typeof timeSeries = [];
    for (let i = 0; i < timeSeries.length; i += step) {
      const slice = timeSeries.slice(i, i + step);
      if (slice.length === 0) continue;
      grouped.push({
        date: slice[slice.length - 1]!.date,
        label: `${slice[0]!.label}–${slice[slice.length - 1]!.label}`,
        activeLearners: Math.max(...slice.map((s) => s.activeLearners)),
        submissions: slice.reduce((a, b) => a + b.submissions, 0),
        accepted: slice.reduce((a, b) => a + b.accepted, 0),
        practiceCompletions: slice.reduce((a, b) => a + b.practiceCompletions, 0),
        testAttempts: slice.reduce((a, b) => a + b.testAttempts, 0),
      });
    }
    return grouped;
  }, [timeSeries]);

  const maxValue = Math.max(
    1,
    ...displayPoints.map((p) =>
      metric === 'submissions'
        ? p.submissions
        : metric === 'learners'
          ? p.activeLearners
          : p.practiceCompletions + p.testAttempts,
    ),
  );

  const totalSubmissions = timeSeries.reduce((a, b) => a + b.submissions, 0);
  const totalAccepted = timeSeries.reduce((a, b) => a + b.accepted, 0);
  const totalPractice = timeSeries.reduce((a, b) => a + b.practiceCompletions, 0);
  const peakLearners = Math.max(0, ...timeSeries.map((t) => t.activeLearners));

  const activePoint =
    hoveredIdx !== null && displayPoints[hoveredIdx]
      ? displayPoints[hoveredIdx]!
      : displayPoints[displayPoints.length - 1];

  return (
    <SectionCard
      title={`Platform Learning Velocity (${days}-Day Trend)`}
      subtitle="Hover any bar to inspect daily active students, code submissions, accepted verdicts, and completed Core CS / track modules"
      icon={Activity}
      actions={
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl">
          {(
            [
              { id: 'submissions', label: 'Submissions & AC' },
              { id: 'learners', label: 'Active Learners' },
              { id: 'practice', label: 'Track & Quiz Completions' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                metric === m.id
                  ? 'bg-white text-[#0b5c39] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Live Hovered / Latest Day Readout Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="font-extrabold text-slate-900">
              {activePoint ? activePoint.label : 'Selected Window'}
            </span>
            {activePoint && (
              <>
                <span className="text-slate-600">
                  Active Students:{' '}
                  <strong className="text-slate-900">{activePoint.activeLearners}</strong>
                </span>
                <span className="text-slate-600">
                  Submissions:{' '}
                  <strong className="text-slate-900">{activePoint.submissions}</strong>{' '}
                  <span className="text-emerald-700 font-bold">({activePoint.accepted} AC)</span>
                </span>
                <span className="text-slate-600">
                  Modules/Quizzes:{' '}
                  <strong className="text-[#0b5c39]">{activePoint.practiceCompletions}</strong>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span>
              {days}d Total: <strong className="text-slate-900">{totalSubmissions}</strong> subs (
              <strong className="text-emerald-700">{totalAccepted} AC</strong>)
            </span>
            <span>•</span>
            <span>
              Peak Daily Active: <strong className="text-slate-900">{peakLearners}</strong>
            </span>
            <span>•</span>
            <span>
              Track Completions: <strong className="text-slate-900">{totalPractice}</strong>
            </span>
          </div>
        </div>

        {/* Interactive Bar Chart */}
        <div className="h-48 flex items-end gap-1.5 pt-4 pb-1 px-1 border-b border-slate-100">
          {displayPoints.map((pt, idx) => {
            const primaryVal =
              metric === 'submissions'
                ? pt.submissions
                : metric === 'learners'
                  ? pt.activeLearners
                  : pt.practiceCompletions + pt.testAttempts;
            const secondaryVal =
              metric === 'submissions'
                ? pt.accepted
                : metric === 'practice'
                  ? pt.practiceCompletions
                  : 0;

            const heightPct = Math.max(6, Math.round((primaryVal / maxValue) * 100));
            const subHeightPct =
              primaryVal > 0 ? Math.min(100, Math.round((secondaryVal / primaryVal) * 100)) : 0;
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={pt.date + idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex-1 min-w-0 h-full flex flex-col justify-end items-center group cursor-pointer"
              >
                <div className="w-full h-full flex items-end justify-center">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[26px] rounded-t-lg transition-all duration-200 relative overflow-hidden ${
                      isHovered
                        ? 'bg-emerald-300 ring-2 ring-[#0b5c39]/30'
                        : metric === 'learners'
                          ? 'bg-sky-500/85'
                          : 'bg-emerald-200/90'
                    }`}
                  >
                    {secondaryVal > 0 && (
                      <div
                        style={{ height: `${subHeightPct}%` }}
                        className="absolute bottom-0 left-0 right-0 bg-[#0b5c39] transition-all"
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 px-1">
          <span>{displayPoints[0]?.label || ''}</span>
          <span>
            {displayPoints[Math.floor(displayPoints.length / 2)]?.label || ''}
          </span>
          <span>{displayPoints[displayPoints.length - 1]?.label || 'Today'}</span>
        </div>
      </div>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Cross-Track 4-Pillar Adoption Funnel + Bottleneck Questions
// ─────────────────────────────────────────────────────────────────────────────

export function CrossTrackAndBottlenecksSection({
  trackFunnel,
  bottleneckItems,
  onNavigate,
}: {
  trackFunnel: AdminDashboardIntelligenceResponse['trackFunnel'];
  bottleneckItems: AdminDashboardIntelligenceResponse['bottleneckItems'];
  onNavigate: (tab: AdminModuleTab) => void;
}) {
  const trackRouteMap: Record<string, AdminModuleTab> = {
    DSA: 'questions',
    CORE_CS: 'core-cs',
    SYSTEM_DESIGN: 'system-design',
    DEVELOPMENT: 'development',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* 4-Pillar Cross-Track Adoption & Completion Funnel */}
      <div className="lg:col-span-6">
        <SectionCard
          title="Cross-Track Adoption & Mastery Funnel"
          subtitle="Compare student adoption and syllabus completion across all 4 learning tracks"
          icon={Layers}
          className="h-full"
        >
          <div className="space-y-3.5">
            {trackFunnel.map((t) => (
              <div
                key={t.track}
                onClick={() => onNavigate(trackRouteMap[t.track] || 'questions')}
                className="p-3.5 rounded-2xl border border-slate-200/85 bg-slate-50/50 hover:bg-white hover:border-emerald-300 transition-all cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{t.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {t.activeStudents} active learners • {t.totalCompletions} completions across{' '}
                      {t.totalItems} items
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0b5c39] border border-emerald-200 text-[11px] font-extrabold">
                      {t.studentAdoptionPct}% Adopted
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-0.5">
                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                      <span>Student Adoption</span>
                      <span className="text-slate-800 font-bold">{t.studentAdoptionPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0b5c39]"
                        style={{ width: `${t.studentAdoptionPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                      <span>Avg Syllabus Completion</span>
                      <span className="text-slate-800 font-bold">{t.avgCompletionPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${t.avgCompletionPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Bottleneck / Lowest Pass-Rate Questions */}
      <div className="lg:col-span-6">
        <SectionCard
          title="Curriculum Bottlenecks (Hardest Questions)"
          subtitle="Questions & chapters with the highest failure rates where students need trainer review"
          icon={AlertTriangle}
          className="h-full"
        >
          {bottleneckItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No high-failure bottleneck questions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bottleneckItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    onNavigate(item.track === 'CORE_CS' ? 'core-cs' : 'questions')
                  }
                  className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-rose-50/30 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-extrabold">
                        {item.track.replace('_', ' ')}
                      </span>
                      <StatusBadge value={item.difficulty} showDot={false} />
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {item.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {item.attempts} attempts •{' '}
                      <strong className="text-rose-600">{item.failures} failed</strong> (WA / TLE / Quiz retry)
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black border ${
                        item.passRate < 45
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {item.passRate}% Pass
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Batch Placement Readiness Benchmarks (Composite Index vs 75% Target)
// ─────────────────────────────────────────────────────────────────────────────

export function BatchPlacementReadinessSection({
  batchReadiness,
  batches,
  loadingBatchDetail,
  onInspectBatch,
  onOpenBatchesPage,
}: {
  batchReadiness: AdminDashboardIntelligenceResponse['batchReadiness'];
  batches: AdminBatchItem[];
  loadingBatchDetail: boolean;
  onInspectBatch: (batch: AdminBatchItem) => void;
  onOpenBatchesPage: () => void;
}) {
  return (
    <SectionCard
      title="Batch-Wise Progress & Placement Readiness Benchmarks"
      subtitle="Composite Placement Readiness (40% DSA Velocity + 35% Test Avg + 25% Track Participation) benchmarked against the 75% placement goal"
      icon={Award}
      actions={
        <Button size="sm" variant="secondary" onClick={onOpenBatchesPage}>
          Manage All Batches
        </Button>
      }
    >
      {batchReadiness.length === 0 && batches.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No active batches found for the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batchReadiness.map((br) => {
            const matchedBatch = batches.find((b) => b.id === br.batchId);
            return (
              <div
                key={br.batchId}
                className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-slate-50/40 hover:bg-white hover:border-emerald-300 transition-all space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-black text-slate-900">{br.batchName}</h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          br.status === 'READY'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : br.status === 'ON_TRACK'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {br.status === 'READY'
                          ? 'Placement Ready (≥75%)'
                          : `${br.gapToTarget}% to Benchmark`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {br.studentCount} Enrolled Students
                      {matchedBatch ? ` • ${matchedBatch.totalSubmissions} Total Submissions` : ''}
                    </div>
                  </div>

                  {matchedBatch && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Eye}
                      loading={loadingBatchDetail}
                      onClick={() => onInspectBatch(matchedBatch)}
                    >
                      Batch Progress
                    </Button>
                  )}
                </div>

                {/* Composite Placement Readiness Bar with 75% Benchmark Marker */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">
                      Placement Readiness Score
                    </span>
                    <span className="font-black text-[#0b5c39] tabular-nums">
                      {br.readinessScore}% / {br.targetBenchmark}% Target
                    </span>
                  </div>
                  <div className="relative w-full h-2.5 rounded-full bg-slate-200/90 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        br.readinessScore >= 75
                          ? 'bg-gradient-to-r from-[#0b5c39] to-emerald-500'
                          : br.readinessScore >= 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${br.readinessScore}%` }}
                    />
                    <div
                      title="75% Placement Target"
                      style={{ left: '75%' }}
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
                    />
                  </div>
                </div>

                {/* 3 Pillar Sub-Scores */}
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="p-2 rounded-xl bg-white border border-slate-200/80">
                    <div className="text-xs font-black text-slate-900 tabular-nums">
                      {br.dsaScore}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">DSA Velocity</div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-200/80">
                    <div className="text-xs font-black text-slate-900 tabular-nums">
                      {br.testAvgScore}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">Avg Test Score</div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-200/80">
                    <div className="text-xs font-black text-slate-900 tabular-nums">
                      {br.participationPct}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">Active Cohort</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Live Exam Proctoring Radar & Assessment Attendance Funnel + 1-Click Reassign
// ─────────────────────────────────────────────────────────────────────────────

export function ExamProctoringRadarSection({
  examRadar,
  reassigningId,
  onReassignAttempt,
  onOpenTestsPage,
}: {
  examRadar: AdminDashboardIntelligenceResponse['examRadar'];
  reassigningId: string | null;
  onReassignAttempt: (testId: string, attemptId: string, studentName: string) => void;
  onOpenTestsPage: () => void;
}) {
  const [selectedTestId, setSelectedTestId] = useState<string>('');

  useEffect(() => {
    if (!selectedTestId && examRadar.funnels[0]?.testId) {
      setSelectedTestId(examRadar.funnels[0].testId);
    }
  }, [examRadar.funnels, selectedTestId]);

  const activeFunnel =
    examRadar.funnels.find((f) => f.testId === selectedTestId) || examRadar.funnels[0] || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Assessment Attendance Conversion Funnel */}
      <div className="lg:col-span-6">
        <SectionCard
          title="Assessment Attendance & Pass Funnel"
          subtitle="Track Assigned → Started → Submitted → Passed conversion and absent students"
          icon={ClipboardCheck}
          className="h-full"
          actions={
            examRadar.funnels.length > 0 ? (
              <select
                value={activeFunnel?.testId || ''}
                onChange={(e) => setSelectedTestId(e.target.value)}
                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 max-w-[210px]"
              >
                {examRadar.funnels.map((f) => (
                  <option key={f.testId} value={f.testId}>
                    {f.title}
                  </option>
                ))}
              </select>
            ) : undefined
          }
        >
          {!activeFunnel ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No published assessments found.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <div className="flex items-center gap-2">
                  {activeFunnel.isLiveNow && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      LIVE EXAM
                    </span>
                  )}
                  <span className="font-bold text-slate-900 truncate max-w-[240px]">
                    {activeFunnel.title}
                  </span>
                </div>
                <span className="font-extrabold text-[#0b5c39]">
                  Avg Score: {activeFunnel.avgScore}%
                </span>
              </div>

              {[
                {
                  stage: '1. Assigned Cohort',
                  count: activeFunnel.assignedCount,
                  pct: 100,
                  bar: 'bg-slate-600',
                },
                {
                  stage: '2. Started Exam',
                  count: activeFunnel.startedCount,
                  pct:
                    activeFunnel.assignedCount > 0
                      ? Math.round((activeFunnel.startedCount / activeFunnel.assignedCount) * 100)
                      : 0,
                  bar: 'bg-sky-500',
                },
                {
                  stage: '3. Submitted Paper',
                  count: activeFunnel.submittedCount,
                  pct:
                    activeFunnel.assignedCount > 0
                      ? Math.round((activeFunnel.submittedCount / activeFunnel.assignedCount) * 100)
                      : 0,
                  bar: 'bg-indigo-500',
                },
                {
                  stage: '4. Passed Threshold',
                  count: activeFunnel.passedCount,
                  pct:
                    activeFunnel.assignedCount > 0
                      ? Math.round((activeFunnel.passedCount / activeFunnel.assignedCount) * 100)
                      : 0,
                  bar: 'bg-[#0b5c39]',
                },
              ].map((step) => (
                <div key={step.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">{step.stage}</span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      {step.count} ({step.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${step.bar} transition-all duration-500`}
                      style={{ width: `${Math.min(100, step.pct)}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-rose-600 font-bold">
                  Absent / Missed: {activeFunnel.missedCount} student(s)
                </span>
                <span className="text-amber-700 font-bold">
                  Auto-Submitted (&gt;3 tabs): {activeFunnel.autoSubmittedCount}
                </span>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Live Proctoring Radar & 1-Click Reassign Queue */}
      <div className="lg:col-span-6">
        <SectionCard
          title="Live Proctoring Radar & Quick Reassign"
          subtitle={`${examRadar.ongoingLiveCount} student(s) currently in-progress • Grant +15m extra time on auto-submitted attempts`}
          icon={ShieldAlert}
          className="h-full"
          actions={
            <Button size="sm" variant="secondary" onClick={onOpenTestsPage}>
              Proctoring Console
            </Button>
          }
        >
          {examRadar.flaggedAttempts.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <div className="text-xs font-extrabold text-slate-800">
                No Active Violations or Flagged Attempts
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto pr-1">
              {examRadar.flaggedAttempts.map((att) => (
                <div
                  key={att.attemptId}
                  className="py-3 px-2 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 rounded-xl"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{att.studentName}</span>
                      {att.autoSubmitted ? (
                        <StatusBadge value="VIOLATION" label="Auto-Submitted" />
                      ) : (
                        <StatusBadge value={att.status} />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {att.testTitle} • Score: <strong>{att.percentage}%</strong> • Tab Switches:{' '}
                      <strong
                        className={
                          att.tabSwitchCount > 0 ? 'text-rose-600' : 'text-emerald-700'
                        }
                      >
                        {att.tabSwitchCount}/{att.maxTabSwitches}
                      </strong>
                    </div>
                  </div>

                  {att.autoSubmitted && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={RotateCcw}
                      loading={reassigningId === att.attemptId}
                      onClick={() =>
                        onReassignAttempt(att.testId, att.attemptId, att.studentName)
                      }
                    >
                      Reassign (+15m)
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. System & Judge0 Execution Queue + Language Health Strip
// ─────────────────────────────────────────────────────────────────────────────

export function SystemAndJudgeHealthStrip({
  systemHealth,
}: {
  systemHealth: AdminDashboardIntelligenceResponse['systemHealth'];
}) {
  return (
    <SectionCard
      title="Judge0 Execution Engine & Language Runtime Telemetry"
      subtitle="Live code runner queue depth, execution latency, compilation error rates, and language adoption"
      icon={Server}
      actions={
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-[#0b5c39]">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Engine Healthy ({systemHealth.avgRuntimeMs} ms avg)
        </span>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 grid grid-cols-4 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-sm font-black text-slate-900 tabular-nums">
              {systemHealth.queuedCount + systemHealth.processingCount}
            </div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">In Queue</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-sm font-black text-emerald-700 tabular-nums">
              {systemHealth.avgRuntimeMs} ms
            </div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Avg Runtime</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-sm font-black text-slate-900 tabular-nums">
              {systemHealth.p95RuntimeMs} ms
            </div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">P95 Latency</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-sm font-black text-amber-700 tabular-nums">
              {systemHealth.compileErrorRatePct}%
            </div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Compile Err</div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center gap-2.5">
          {systemHealth.languageBreakdown.length === 0 ? (
            <span className="text-xs text-slate-400">No language executions recorded yet.</span>
          ) : (
            systemHealth.languageBreakdown.map((lang) => (
              <div
                key={lang.language}
                className="flex-1 min-w-[140px] p-3 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-black uppercase text-slate-900 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#0b5c39]" />
                    <span>{lang.language}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {lang.submissions} runs • CE: {lang.compileErrorRate}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-extrabold text-emerald-700">{lang.acRate}% AC</div>
                  {lang.avgRuntimeMs !== null && (
                    <div className="text-[10px] text-slate-400">{lang.avgRuntimeMs} ms</div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Targeted Student Nudge / Intervention Composer Modal
// ─────────────────────────────────────────────────────────────────────────────

const NUDGE_PRESETS = [
  {
    label: 'Inactivity Check-In (>7d)',
    category: 'ASSIGNMENTS' as const,
    title: 'Keep Your NUMU Streak Alive — Quick Practice Check-In',
    message:
      'We noticed you have not submitted a coding problem or Core CS quiz this week. Solve 1 curated problem today to stay on track with your batch placement benchmark!',
    linkUrl: '/dashboard/dsa',
  },
  {
    label: 'Missed / Incomplete Test',
    category: 'TESTS' as const,
    title: 'Action Required: Complete Your Pending Weekly Assessment',
    message:
      'You have an incomplete or missed proctored assessment. Please open your Assessments tab and complete the paper before the cohort deadline.',
    linkUrl: '/dashboard/tests',
  },
  {
    label: 'Core CS & Topic Revision',
    category: 'SYSTEM' as const,
    title: 'Recommended Revision: Core CS & Weak Syllabus Topics',
    message:
      'Review your flagged syllabus chapters and complete the 5-question verification quiz to boost your cohort readiness score.',
    linkUrl: '/dashboard/core',
  },
];

export function StudentNudgeModal({
  open,
  recipients,
  sending,
  onClose,
  onSend,
}: {
  open: boolean;
  recipients: Array<{ id: string; name: string; email?: string }>;
  sending: boolean;
  onClose: () => void;
  onSend: (payload: {
    userIds: string[];
    title: string;
    message: string;
    linkUrl: string;
    category: 'ASSIGNMENTS' | 'TESTS' | 'SYSTEM';
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState(NUDGE_PRESETS[0]!.title);
  const [message, setMessage] = useState(NUDGE_PRESETS[0]!.message);
  const [category, setCategory] = useState<'ASSIGNMENTS' | 'TESTS' | 'SYSTEM'>('ASSIGNMENTS');
  const [linkUrl, setLinkUrl] = useState('/dashboard/dsa');

  useEffect(() => {
    if (!open) return;
    setTitle(NUDGE_PRESETS[0]!.title);
    setMessage(NUDGE_PRESETS[0]!.message);
    setCategory('ASSIGNMENTS');
    setLinkUrl('/dashboard/dsa');
  }, [open]);

  const applyPreset = (preset: (typeof NUDGE_PRESETS)[number]) => {
    setTitle(preset.title);
    setMessage(preset.message);
    setCategory(preset.category);
    setLinkUrl(preset.linkUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim() || recipients.length === 0) return;
    await onSend({
      userIds: recipients.map((r) => r.id),
      title: title.trim(),
      message: message.trim(),
      linkUrl: linkUrl.trim() || '/dashboard',
      category,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Send Targeted Nudge (${recipients.length} Student${recipients.length === 1 ? '' : 's'})`}
      subtitle="Delivers a direct in-app alert to the selected at-risk student(s) in their Student Dashboard notification bell"
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button icon={Send} loading={sending} onClick={handleSubmit as any}>
            Send Alert to {recipients.length} Student{recipients.length === 1 ? '' : 's'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
          <div className="font-extrabold text-emerald-950 flex items-center gap-1.5 mb-1">
            <BellRing className="w-3.5 h-3.5 text-[#0b5c39]" />
            <span>Recipients:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recipients.slice(0, 8).map((r) => (
              <span
                key={r.id}
                className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-[11px] font-semibold text-slate-800"
              >
                {r.name}
              </span>
            ))}
            {recipients.length > 8 && (
              <span className="text-[11px] font-bold text-emerald-800">
                +{recipients.length - 8} more
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick Intervention Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {NUDGE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <FormField label="Alert Title" required>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Reminder title..."
            required
          />
        </FormField>

        <FormField label="Intervention Message" required>
          <Textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write actionable guidance for the student..."
            required
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Alert Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              <option value="ASSIGNMENTS">Practice / Assignment</option>
              <option value="TESTS">Assessment / Exam</option>
              <option value="SYSTEM">General Guidance</option>
            </select>
          </FormField>
          <FormField label="Student Action Link">
            <Input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="/dashboard/dsa"
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}

export { Flame };
