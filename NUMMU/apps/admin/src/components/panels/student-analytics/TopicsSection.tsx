'use client';

import React, { useState, useMemo } from 'react';
import type { StudentAnalyticsResponse } from '@/lib/api';
import { formatAnalyticsDate } from './shared';

export function TopicsSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const [trackFilter, setTrackFilter] = useState<string>('ALL');
  const ts = analytics.topicSummary;

  const allTopicRows = useMemo(() => {
    const list = ts?.allTracksBreakdown || analytics.topicBreakdown || [];
    if (trackFilter === 'ALL') return list;
    return list.filter((t: any) => (t.track || 'DSA') === trackFilter);
  }, [ts?.allTracksBreakdown, analytics.topicBreakdown, trackFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL', label: 'All Curriculum Tracks' },
            { id: 'DSA', label: 'DSA Topics' },
            { id: 'CORE_CS', label: 'Core CS Subjects & Topics' },
            { id: 'SYSTEM_DESIGN', label: 'System Design' },
            { id: 'DEVELOPMENT', label: 'Development Tracks' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setTrackFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                trackFilter === pill.id
                  ? 'bg-[#0b5c39] text-white border-[#0b5c39]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500">
          Completed: <strong>{ts?.allTracksCompletedTopics ?? 0}</strong> • In Progress:{' '}
          <strong>{ts?.allTracksInProgressTopics ?? 0}</strong>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2.5 px-3">Topic</th>
                <th className="py-2.5 px-3">Track</th>
                <th className="py-2.5 px-3 text-right">Available</th>
                <th className="py-2.5 px-3 text-right">Attempted</th>
                <th className="py-2.5 px-3 text-right">Solved</th>
                <th className="py-2.5 px-3 text-right">Remaining</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3">Progress</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allTopicRows.map((t: any) => {
                const pct = t.completionPercentage ?? 0;
                const st = t.status || (t.problemsSolved > 0 ? 'IN_PROGRESS' : 'NOT_STARTED');
                return (
                  <tr key={`${t.track || 'DSA'}-${t.slug}`} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t.name}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                        {t.track || 'DSA'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                      {t.totalAvailableQuestions ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800">
                      {t.problemsAttempted}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                      {t.problemsSolved}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                      {t.remainingQuestions ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                      {t.problemsAttempted > 0 ? `${t.accuracy}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 w-36">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              st === 'COMPLETED'
                                ? 'bg-emerald-600'
                                : st === 'NEEDS_IMPROVEMENT'
                                  ? 'bg-rose-500'
                                  : 'bg-blue-500'
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-bold text-slate-600 w-8 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {st === 'COMPLETED' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          Completed
                        </span>
                      ) : st === 'NEEDS_IMPROVEMENT' ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                          Needs Improvement
                        </span>
                      ) : st === 'IN_PROGRESS' ? (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                          In Progress
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                          Not Started
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {formatAnalyticsDate(t.completedAt || t.lastAttemptedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
