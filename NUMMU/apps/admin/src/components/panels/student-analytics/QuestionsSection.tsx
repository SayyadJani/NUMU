'use client';

import React from 'react';
import type { StudentAnalyticsResponse } from '@/lib/api';
import { StatusBadge } from '@/components/ui/primitives';
import { formatAnalyticsDate } from './shared';

export function QuestionsSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const lp = analytics.learningProgress;
  const ledger = analytics.questionLedger || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Unique Attempted</div>
          <div className="text-xl font-black text-slate-900">
            {lp?.uniqueProblemsAttempted ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-emerald-700">Unique Solved</div>
          <div className="text-xl font-black text-emerald-950">
            {lp?.uniqueProblemsSolved ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-rose-700">Unsolved</div>
          <div className="text-xl font-black text-rose-950">
            {lp?.uniqueProblemsUnsolved ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-blue-700">1st-Attempt Solves</div>
          <div className="text-xl font-black text-blue-950">
            {lp?.solvedOnFirstAttempt ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-amber-700">Multi-Attempt Solves</div>
          <div className="text-xl font-black text-amber-950">
            {lp?.solvedAfterMultipleAttempts ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-purple-700">Revisited Qs</div>
          <div className="text-xl font-black text-purple-950">
            {lp?.questionsRevisited ?? 0}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Per-Question Attempt &amp; Verdict Ledger ({ledger.length})
          </span>
          <span className="text-[11px] text-slate-500">
            Accuracy: <strong>{lp?.accuracyPercentage ?? 0}%</strong> • Solve Rate:{' '}
            <strong>{lp?.solveRatePercentage ?? 0}%</strong>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2.5 px-3">Question</th>
                <th className="py-2.5 px-3">Difficulty</th>
                <th className="py-2.5 px-3">Topics</th>
                <th className="py-2.5 px-3 text-right">Attempts</th>
                <th className="py-2.5 px-3 text-right">AC / Fail</th>
                <th className="py-2.5 px-3">Solve Classification</th>
                <th className="py-2.5 px-3">Best Runtime</th>
                <th className="py-2.5 px-3">Last Attempt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No evaluated question attempts recorded for this student yet.
                  </td>
                </tr>
              ) : (
                ledger.map((q) => (
                  <tr key={q.problemId} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {q.title}
                      {q.revisited && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[9px] font-bold">
                          Revisited
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge value={q.difficulty} />
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500">
                      {q.topics.map((t) => t.name).join(', ') || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                      {q.totalAttempts}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      <span className="text-emerald-700 font-bold">{q.correctAttempts}</span>
                      {' / '}
                      <span className="text-rose-600 font-bold">{q.incorrectAttempts}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      {q.status === 'SOLVED_FIRST_TRY' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          Solved on 1st Attempt
                        </span>
                      ) : q.status === 'SOLVED_MULTI_TRY' ? (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                          Solved ({q.attemptsBeforeFirstSolve} tries)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                          Unsolved ({q.lastVerdict})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {q.bestRuntimeMs !== null ? `${q.bestRuntimeMs} ms` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {formatAnalyticsDate(q.lastAttemptAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
