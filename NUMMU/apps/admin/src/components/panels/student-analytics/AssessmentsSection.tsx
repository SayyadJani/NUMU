'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import type { StudentAnalyticsResponse } from '@/lib/api';
import { Button } from '@/components/ui/primitives';
import { formatAnalyticsDate } from './shared';

export function AssessmentsSection({
  analytics,
  onReassignAttempt,
}: {
  analytics: StudentAnalyticsResponse;
  onReassignAttempt?: ((testId: string, attemptId: string) => Promise<void>) | undefined;
}) {
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
  const ap = analytics.assessmentPerformance;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Assigned</div>
          <div className="text-xl font-black text-slate-900">
            {ap?.totalAssigned ?? ap?.totalAttempts ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-blue-700">Attended</div>
          <div className="text-xl font-black text-blue-950">
            {ap?.testsAttended ?? ap?.totalAttempts ?? 0} ({ap?.attendancePercentage ?? 100}%)
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-emerald-700">Completed</div>
          <div className="text-xl font-black text-emerald-950">
            {ap?.testsCompleted ?? ap?.completedAttempts ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-rose-700">Missed</div>
          <div className="text-xl font-black text-rose-950">{ap?.testsMissed ?? 0}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-amber-700">Incomplete</div>
          <div className="text-xl font-black text-amber-950">{ap?.testsIncomplete ?? 0}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-purple-700">Avg / High / Low</div>
          <div className="text-base font-black text-purple-950 mt-0.5">
            {ap?.averagePercentage ?? 0}% • {ap?.highestPercentage ?? 0}% •{' '}
            {ap?.lowestPercentage ?? 0}%
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2.5 px-3">Assessment Name</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Assigned / Deadline</th>
                <th className="py-2.5 px-3">Attendance Status</th>
                <th className="py-2.5 px-3 text-right">Marks</th>
                <th className="py-2.5 px-3 text-right">Percentage</th>
                <th className="py-2.5 px-3">Time Taken</th>
                <th className="py-2.5 px-3">Proctoring</th>
                <th className="py-2.5 px-3 text-right">Inspect / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(ap?.attempts || []).length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    No eligible assessments assigned to this student yet.
                  </td>
                </tr>
              ) : (
                (ap?.attempts || []).map((rec: any) => {
                  const attStatus = rec.attendanceStatus || rec.status;
                  const isExpanded = expandedAttemptId === rec.id;
                  return (
                    <React.Fragment key={rec.id}>
                      <tr className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {rec.testTitle || rec.test?.title || 'Assessment'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {rec.assessmentType || 'Weekly Assessment'}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-500">
                          {formatAnalyticsDate(rec.assignedDate || rec.startedAt)}
                          {rec.deadlineDate ? ` → ${formatAnalyticsDate(rec.deadlineDate)}` : ''}
                        </td>
                        <td className="py-2.5 px-3">
                          {attStatus === 'COMPLETED' || attStatus === 'SUBMITTED' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                              COMPLETED
                            </span>
                          ) : attStatus === 'MISSED' ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                              MISSED
                            </span>
                          ) : attStatus === 'TIMED_OUT' ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              INCOMPLETE / TIMED OUT
                            </span>
                          ) : attStatus === 'STARTED' || attStatus === 'IN_PROGRESS' ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                              IN PROGRESS
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                              {attStatus}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                          {rec.attemptId ? `${rec.score}/${rec.totalMarks}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          {rec.attemptId ? `${rec.percentage}%` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {rec.durationTakenMinutes ? `${rec.durationTakenMinutes} mins` : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          {rec.attemptId ? (
                            <div>
                              <span
                                className={
                                  rec.tabSwitchCount > 0
                                    ? 'font-bold text-rose-600'
                                    : 'text-emerald-700 font-semibold'
                                }
                              >
                                {rec.tabSwitchCount ?? 0} switches
                              </span>
                              {rec.autoSubmitted && (
                                <span className="ml-1 text-[10px] text-rose-600 font-bold">
                                  (Auto-Ended)
                                </span>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {rec.answers && rec.answers.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedAttemptId(isExpanded ? null : rec.id)}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <span>Answers ({rec.answers.length})</span>
                                {isExpanded ? (
                                  <ChevronDown className="w-3 h-3" />
                                ) : (
                                  <ChevronRight className="w-3 h-3" />
                                )}
                              </button>
                            )}
                            {rec.attemptId && onReassignAttempt && (
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={RotateCcw}
                                onClick={() => onReassignAttempt(rec.testId, rec.attemptId)}
                              >
                                Unlock
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && rec.answers && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={9} className="p-3">
                            <div className="text-[11px] font-bold text-slate-700 mb-2">
                              Per-Question Assessment Breakdown:
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {rec.answers.map((ans: any) => (
                                <div
                                  key={ans.problemId}
                                  className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                                >
                                  <div>
                                    <div className="font-bold text-slate-800">
                                      {ans.problemTitle}
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                      {ans.language?.toUpperCase()} • {ans.testsPassed}/
                                      {ans.totalTests} tests •{' '}
                                      {Math.round((ans.timeSpentSeconds || 0) / 60)}m
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-mono font-bold text-emerald-700">
                                      +{ans.marksAwarded} pts
                                    </div>
                                    <div className="text-[10px] font-semibold text-slate-500">
                                      {ans.verdict || ans.status}
                                    </div>
                                  </div>
                                </div>
                              ))}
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
  );
}
