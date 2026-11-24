'use client';

import React from 'react';
import type { StudentAnalyticsResponse } from '@/lib/api';
import { formatAnalyticsDate } from './shared';

export function OverviewSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const lp = analytics.learningProgress;
  const ap = analytics.assessmentPerformance;
  const sa = analytics.streaksAndActivity;
  const ts = analytics.topicSummary;

  return (
    <div className="space-y-5">
      {/* 8 Core Learning Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">
            Questions Attempted
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {lp?.uniqueProblemsAttempted ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {lp?.uniqueProblemsUnsolved ?? 0} currently unsolved
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-emerald-700">
            Questions Solved
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1">
            {lp?.uniqueProblemsSolved ?? 0}{' '}
            <span className="text-xs font-bold text-emerald-700">
              / {lp?.totalPublishedProblems ?? 0}
            </span>
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Solve Rate: {lp?.solveRatePercentage ?? 0}% of attempted
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-blue-700">
            Topics Completed
          </div>
          <div className="text-2xl font-black text-blue-950 mt-1">
            {ts?.completedTopics ?? 0}{' '}
            <span className="text-xs font-bold text-blue-700">
              / {ts?.totalTopics ?? analytics.topicBreakdown.length} DSA
            </span>
          </div>
          <div className="text-[11px] text-blue-700 mt-0.5">
            {ts?.allTracksCompletedTopics ?? 0}/{ts?.allTracksTotalTopics ?? 0} across all 4 tracks
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-amber-700">
            Topics In Progress
          </div>
          <div className="text-2xl font-black text-amber-950 mt-1">
            {ts?.inProgressTopics ?? 0}
          </div>
          <div className="text-[11px] text-amber-800 mt-0.5">
            {ts?.needsImprovementTopics ?? 0} need remediation
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-purple-700">
            Tests Attended
          </div>
          <div className="text-2xl font-black text-purple-950 mt-1">
            {ap?.testsAttended ?? ap?.totalAttempts ?? 0}{' '}
            <span className="text-xs font-bold text-purple-700">
              / {ap?.totalAssigned ?? ap?.totalAttempts ?? 0} assigned
            </span>
          </div>
          <div className="text-[11px] text-purple-700 mt-0.5">
            {ap?.testsCompleted ?? ap?.completedAttempts ?? 0} completed •{' '}
            {ap?.testsIncomplete ?? 0} incomplete
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-rose-700">
            Tests Missed
          </div>
          <div className="text-2xl font-black text-rose-950 mt-1">
            {ap?.testsMissed ?? 0}
          </div>
          <div className="text-[11px] text-rose-700 mt-0.5">
            Attendance Rate: {ap?.attendancePercentage ?? 100}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">
            Evaluated Submissions
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {lp?.totalSubmissions ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {lp?.acceptedSubmissions ?? 0} correct • {lp?.incorrectSubmissions ?? 0} failed
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-emerald-700">
            Average Accuracy
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1">
            {lp?.accuracyPercentage ?? lp?.submissionSuccessRate ?? 0}%
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Avg {lp?.averageAttemptsPerSolvedQuestion ?? 1} tries per solved Q
          </div>
        </div>
      </div>

      {/* Difficulty & Streak Overview Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Difficulty-Wise Question Mastery
          </h4>
          <div className="grid grid-cols-3 gap-3">
            {(['EASY', 'MEDIUM', 'HARD'] as const).map((diff) => {
              const d = lp?.difficultyBreakdown?.[diff];
              const tone =
                diff === 'EASY'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : diff === 'MEDIUM'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900';
              return (
                <div key={diff} className={`p-3.5 rounded-xl border ${tone}`}>
                  <div className="text-[10px] font-extrabold uppercase">{diff}</div>
                  <div className="text-xl font-black mt-0.5">
                    {d?.solved ?? 0} / {d?.attempted ?? 0}
                  </div>
                  <div className="text-[11px] opacity-80">
                    Catalog: {d?.available ?? '—'} • AC: {d?.accuracy ?? 0}%
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Solved 1st Try</span>
              <strong className="text-slate-800">{lp?.solvedOnFirstAttempt ?? 0}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Solved Multi-Try</span>
              <strong className="text-slate-800">{lp?.solvedAfterMultipleAttempts ?? 0}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Revisited Qs</span>
              <strong className="text-slate-800">{lp?.questionsRevisited ?? 0}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Avg Runtime</span>
              <strong className="text-slate-800">
                {lp?.averageRuntimeMs ? `${lp.averageRuntimeMs} ms` : '—'}
              </strong>
            </div>
          </div>
        </div>

        {/* Streak & Consistency Audit Card */}
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Streak &amp; Qualifying Activity Audit
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">Current Streak</div>
              <div className="text-lg font-black text-slate-900">
                {sa?.currentStreak ?? 0} days
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">Longest Streak</div>
              <div className="text-lg font-black text-slate-900">
                {sa?.longestStreak ?? 0} days
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">
                Active / Inactive Days
              </div>
              <div className="text-lg font-black text-slate-900">
                {sa?.totalActiveLearningDays ?? 0} / {sa?.totalInactiveDays ?? 0}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">First Learning Day</div>
              <div className="text-xs font-bold text-slate-800 mt-1">
                {formatAnalyticsDate(sa?.firstLearningActivityDate)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">Last Qualifying Day</div>
              <div className="text-xs font-bold text-slate-800 mt-1">
                {formatAnalyticsDate(sa?.lastQualifyingActivityDate)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] text-slate-400 font-semibold">Assessment Trend</div>
              <div className="text-xs font-bold text-emerald-800 mt-1">
                {ap?.performanceTrend ?? 'INSUFFICIENT_DATA'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
