'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Flame,
  TrendingUp,
  Code2,
  ClipboardCheck,
  BookOpen,
  Activity,
  Sparkles,
  RotateCcw,
  Download,
} from 'lucide-react';
import {
  downloadCsv,
  type StudentAnalyticsResponse,
} from '@/lib/api';
import { Button } from '@/components/ui/primitives';
import { CharacterAvatar } from '@/components/ui/brand';
import { type ProfileSectionTab, formatAnalyticsDate } from './student-analytics/shared';
import { OverviewSection } from './student-analytics/OverviewSection';
import { QuestionsSection } from './student-analytics/QuestionsSection';
import { TopicsSection } from './student-analytics/TopicsSection';
import { AssessmentsSection } from './student-analytics/AssessmentsSection';
import {
  HeatmapSection,
  TrendsSection,
  InsightsSection,
} from './student-analytics/HeatmapTrendsInsightsSections';

interface StudentAnalyticsProfileViewProps {
  onBack: () => void;
  onRefresh?: (() => void) | undefined;
  loading: boolean;
  inspectDetail: any | null;
  analytics: StudentAnalyticsResponse | null;
  onReassignAttempt?: ((testId: string, attemptId: string) => Promise<void>) | undefined;
}

export function StudentAnalyticsProfileView({
  onBack,
  onRefresh,
  loading,
  inspectDetail,
  analytics,
  onReassignAttempt,
}: StudentAnalyticsProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileSectionTab>('overview');

  const stu = analytics?.student;
  const lp = analytics?.learningProgress;
  const ap = analytics?.assessmentPerformance;
  const sa = analytics?.streaksAndActivity;
  const ts = analytics?.topicSummary;
  const ins = analytics?.insights;

  const handleExportStudentReportCsv = () => {
    if (!analytics) return;
    downloadCsv(
      `student-360-report-${stu?.username || stu?.id || 'student'}.csv`,
      (analytics.topicBreakdown || []).map((t) => ({
        studentName: stu?.name || '',
        studentEmail: stu?.email || '',
        topic: t.name,
        totalAvailable: t.totalAvailableQuestions ?? 0,
        attempted: t.problemsAttempted,
        solved: t.problemsSolved,
        remaining: t.remainingQuestions ?? 0,
        accuracyPercent: t.accuracy,
        completionPercent: t.completionPercentage ?? 0,
        status: t.status || 'IN_PROGRESS',
      })),
    );
  };

  const navTabs = [
    { id: 'overview', label: 'A & B. Overview & KPIs', icon: Activity },
    {
      id: 'questions',
      label: `C. Question Tracking (${lp?.uniqueProblemsSolved ?? 0}/${lp?.uniqueProblemsAttempted ?? 0})`,
      icon: Code2,
    },
    {
      id: 'topics',
      label: `D. Topic Completion (${ts?.allTracksCompletedTopics ?? 0}/${ts?.allTracksTotalTopics ?? analytics?.topicBreakdown.length ?? 0})`,
      icon: BookOpen,
    },
    {
      id: 'assessments',
      label: `E. Tests & Attendance (${ap?.testsAttended ?? ap?.totalAttempts ?? 0}/${ap?.totalAssigned ?? ap?.totalAttempts ?? 0})`,
      icon: ClipboardCheck,
    },
    {
      id: 'heatmap',
      label: `F. Heatmap & Activity (${sa?.totalActiveLearningDays ?? 0}d)`,
      icon: Flame,
    },
    { id: 'trends', label: 'G1. Weekly & Monthly Trends', icon: TrendingUp },
    {
      id: 'insights',
      label: `G2. Insights & Alerts (${ins?.recommendations?.length ?? 0})`,
      icon: Sparkles,
    },
  ] as const;

  return (
    <div className="space-y-5">
      {/* ── Top Full-Page Navigation & Actions ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Students</span>
          </button>

          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
              Student 360° Analytics Profile:{' '}
              {stu?.name || inspectDetail?.name || inspectDetail?.email || ''}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {stu?.email || inspectDetail?.email || ''} •{' '}
              {stu?.profile?.college || inspectDetail?.profile?.college || 'College not specified'}
              {stu?.batches?.length
                ? ` • Batches: ${stu.batches.map((b) => b.name).join(', ')}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onRefresh && (
            <Button variant="secondary" size="sm" icon={RotateCcw} onClick={onRefresh}>
              Refresh
            </Button>
          )}
          {analytics && (
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleExportStudentReportCsv}
            >
              Export Topic Progress CSV
            </Button>
          )}
        </div>
      </div>

      {loading || !analytics ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 py-20 text-center space-y-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin mx-auto" />
          <div className="text-xs font-bold text-slate-500">
            Aggregating verified question progress, topic mastery, assessment attendance, and lifetime streaks...
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* ── Identity Hero Banner ── */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[#06331e] via-[#0b5c39] to-[#08482c] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <CharacterAvatar seed={stu?.name || stu?.email || 'student'} size={52} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-black text-white">{stu?.name || 'Student'}</h3>
                  {stu?.username && (
                    <span className="text-xs text-emerald-200 font-mono">@{stu.username}</span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      stu?.isActive
                        ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30'
                        : 'bg-rose-500/30 text-rose-200 border border-rose-400/40'
                    }`}
                  >
                    {stu?.isActive ? 'Active Account' : 'Suspended'}
                  </span>
                </div>
                <div className="text-xs text-emerald-100/85 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Registered: {formatAnalyticsDate(stu?.createdAt || inspectDetail?.createdAt)}
                  </span>
                  <span>•</span>
                  <span>
                    Last Active:{' '}
                    {stu?.lastActiveAt
                      ? `${formatAnalyticsDate(stu.lastActiveAt)}${
                          stu.daysSinceLastActive ? ` (${stu.daysSinceLastActive}d ago)` : ' (Today)'
                        }`
                      : 'Never active'}
                  </span>
                  <span>•</span>
                  <span>Total XP: {stu?.totalXp ?? 0} XP</span>
                  <span>•</span>
                  <span>Timezone: {sa?.timezone || 'Asia/Kolkata (UTC+05:30)'}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5 shrink-0">
              <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-200">
                  Overall Progress
                </div>
                <div className="text-lg font-black text-white">
                  {stu?.overallLearningProgressPercentage ?? lp?.completionPercentage ?? 0}%
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-200">
                  Current Streak
                </div>
                <div className="text-lg font-black text-[#cff07c]">{sa?.currentStreak ?? 0}d</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-200">
                  Longest Streak
                </div>
                <div className="text-lg font-black text-white">{sa?.longestStreak ?? 0}d</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-200">Active Days</div>
                <div className="text-lg font-black text-white">
                  {sa?.totalActiveLearningDays ?? 0}
                </div>
              </div>
            </div>
          </div>

          {/* ── 7-Section Navigation Tabs ── */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex flex-wrap items-center gap-1.5">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0b5c39] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'overview' && <OverviewSection analytics={analytics} />}
          {activeTab === 'questions' && <QuestionsSection analytics={analytics} />}
          {activeTab === 'topics' && <TopicsSection analytics={analytics} />}
          {activeTab === 'assessments' && (
            <AssessmentsSection analytics={analytics} onReassignAttempt={onReassignAttempt} />
          )}
          {activeTab === 'heatmap' && <HeatmapSection analytics={analytics} />}
          {activeTab === 'trends' && <TrendsSection analytics={analytics} />}
          {activeTab === 'insights' && <InsightsSection analytics={analytics} />}
        </div>
      )}
    </div>
  );
}
