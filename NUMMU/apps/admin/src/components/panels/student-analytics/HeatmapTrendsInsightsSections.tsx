'use client';

import React, { useState, useMemo } from 'react';
import type { StudentAnalyticsResponse } from '@/lib/api';
import { formatAnalyticsDate } from './shared';

export function HeatmapSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const sa = analytics.streaksAndActivity;
  const [hoveredHeatmapDay, setHoveredHeatmapDay] = useState<{
    date: string;
    qualifyingActivities: number;
    questionsSolved: number;
    questionsAttempted: number;
    testsCompleted: number;
    totalLearningActions: number;
  } | null>(null);

  const monthBlocks = useMemo(() => {
    const dayMap = new Map<string, NonNullable<typeof sa>['dailyHeatmap'][number]>();
    sa?.dailyHeatmap?.forEach((d) => dayMap.set(d.date, d));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const blocks = [];
    for (let offset = 11; offset >= 0; offset--) {
      const firstDay = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const year = firstDay.getFullYear();
      const month = firstDay.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const leadingEmpty = firstDay.getDay();
      const numWeeks = Math.ceil((leadingEmpty + daysInMonth) / 7);

      const weeks = [];
      for (let w = 0; w < numWeeks; w++) {
        const weekDays = [];
        for (let dow = 0; dow < 7; dow++) {
          const dayNum = w * 7 + dow - leadingEmpty + 1;
          if (dayNum < 1 || dayNum > daysInMonth) {
            weekDays.push({
              date: '',
              isPadding: true,
              isFuture: false,
              level: 0 as const,
              qualifyingActivities: 0,
              questionsSolved: 0,
              questionsAttempted: 0,
              testsCompleted: 0,
              totalLearningActions: 0,
            });
          } else {
            const cellDate = new Date(year, month, dayNum);
            const dateStr = toKey(cellDate);
            const isFuture = cellDate > today;
            const rec = dayMap.get(dateStr);
            weekDays.push({
              date: dateStr,
              isPadding: false,
              isFuture,
              level: isFuture ? (0 as const) : (rec?.level ?? (0 as const)),
              qualifyingActivities: rec?.qualifyingActivities ?? 0,
              questionsSolved: rec?.questionsSolved ?? 0,
              questionsAttempted: rec?.questionsAttempted ?? 0,
              testsCompleted: rec?.testsCompleted ?? 0,
              totalLearningActions: rec?.totalLearningActions ?? 0,
            });
          }
        }
        weeks.push(weekDays);
      }

      blocks.push({
        key: `${year}-${String(month + 1).padStart(2, '0')}`,
        monthName: firstDay.toLocaleDateString('en-US', { month: 'short' }),
        weeks,
      });
    }
    return blocks;
  }, [sa?.dailyHeatmap]);

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-medium">
            {hoveredHeatmapDay ? (
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-slate-800 shadow-2xs">
                <strong>{formatAnalyticsDate(hoveredHeatmapDay.date)}:</strong>
                <span className="text-emerald-700 font-bold">
                  {hoveredHeatmapDay.qualifyingActivities} qualifying completions
                </span>
                <span>• {hoveredHeatmapDay.questionsSolved} Qs solved</span>
                <span>• {hoveredHeatmapDay.testsCompleted} tests completed</span>
                <span>• {hoveredHeatmapDay.totalLearningActions} total actions</span>
              </span>
            ) : (
              <span className="text-slate-500">
                Hover over any day square to inspect qualifying activities, solved questions, and completed assessments
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-200/80" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-200" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-400" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0b5c39]" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px] flex items-start gap-2 select-none">
            <div className="grid grid-rows-7 gap-[3px] pr-1 pt-0.5 shrink-0">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, idx) => (
                <div key={d} className="h-[11px] flex items-center text-[9px] font-mono text-slate-400">
                  {idx === 1 || idx === 3 || idx === 5 ? d : ''}
                </div>
              ))}
            </div>

            <div className="flex-1 flex items-start justify-between gap-2">
              {monthBlocks.map((block) => (
                <div key={block.key} className="flex flex-col items-center">
                  <div className="flex items-start gap-[3px] pt-0.5">
                    {block.weeks.map((week, wIdx) => (
                      <div key={`${block.key}-${wIdx}`} className="grid grid-rows-7 gap-[3px]">
                        {week.map((day, dIdx) => {
                          const cls = day.isPadding
                            ? 'invisible'
                            : day.isFuture
                              ? 'bg-slate-100 border border-dashed border-slate-200 opacity-50'
                              : day.level === 4
                                ? 'bg-[#0b5c39]'
                                : day.level === 3
                                  ? 'bg-emerald-600'
                                  : day.level === 2
                                    ? 'bg-emerald-400'
                                    : day.level === 1
                                      ? 'bg-emerald-200'
                                      : 'bg-slate-200/80';
                          return (
                            <div
                              key={`${block.key}-${wIdx}-${dIdx}`}
                              onMouseEnter={
                                day.isPadding || day.isFuture
                                  ? undefined
                                  : () => setHoveredHeatmapDay(day)
                              }
                              onMouseLeave={() => setHoveredHeatmapDay(null)}
                              className={`w-[11px] h-[11px] rounded-[2px] transition-transform hover:scale-125 ${cls}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <span className="mt-1.5 text-[10px] font-mono font-semibold text-slate-400">
                    {block.monthName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chronological Activity Event Log */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Centralized Student Activity Event Stream ({analytics.activityEvents?.length ?? 0})
          </span>
          <span className="text-[11px] text-slate-500">
            Qualifying completions highlighted in emerald
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {(analytics.activityEvents || []).length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No activity events recorded for this student yet.
            </div>
          ) : (
            (analytics.activityEvents || []).map((ev) => (
              <div
                key={ev.eventId}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      ev.isQualifying ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold shrink-0">
                    {ev.featureType}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{ev.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{ev.detail}</div>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {formatAnalyticsDate(ev.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function TrendsSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const sa = analytics.streaksAndActivity;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Weekly Progress Trend (Last 12 Weeks)
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2 px-3">Week</th>
                <th className="py-2 px-3 text-right">Solved</th>
                <th className="py-2 px-3 text-right">Submissions</th>
                <th className="py-2 px-3 text-right">Accuracy</th>
                <th className="py-2 px-3 text-right">Tests</th>
                <th className="py-2 px-3 text-right">Active Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(sa?.weeklyProgress || []).map((w) => (
                <tr key={w.weekLabel} className="hover:bg-slate-50/80">
                  <td className="py-2 px-3 font-medium text-slate-700">
                    <span className="font-bold text-slate-900">{w.weekLabel}</span>{' '}
                    <span className="text-[10px] text-slate-400">
                      ({w.startDate.slice(5)} → {w.endDate.slice(5)})
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                    {w.questionsSolved}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600">{w.submissions}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold">
                    {w.submissions > 0 ? `${w.accuracy}%` : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-purple-700 font-bold">
                    {w.testsCompleted}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                    {w.activeDays}/7
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Monthly Progress Trend (Last 12 Months)
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2 px-3">Month</th>
                <th className="py-2 px-3 text-right">Solved</th>
                <th className="py-2 px-3 text-right">Submissions</th>
                <th className="py-2 px-3 text-right">Accuracy</th>
                <th className="py-2 px-3 text-right">Tests</th>
                <th className="py-2 px-3 text-right">Active Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(sa?.monthlyProgress || []).map((m) => (
                <tr key={m.monthKey} className="hover:bg-slate-50/80">
                  <td className="py-2 px-3 font-bold text-slate-900">{m.monthLabel}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                    {m.questionsSolved}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600">{m.submissions}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold">
                    {m.submissions > 0 ? `${m.accuracy}%` : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-purple-700 font-bold">
                    {m.testsCompleted}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                    {m.activeDays}d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InsightsSection({ analytics }: { analytics: StudentAnalyticsResponse }) {
  const ins = analytics.insights;

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
          Data-Verified Diagnostic Insights &amp; Recommendations
        </h4>
        {(ins?.recommendations || []).length === 0 ? (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
            Student is on track with no missed assessments, inactivity flags, or failing topic alerts.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(ins?.recommendations || []).map((rec, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border text-xs ${
                  rec.severity === 'HIGH'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : rec.severity === 'MEDIUM'
                      ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                      : 'bg-blue-50/70 border-blue-200 text-blue-950'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold">{rec.title}</span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/80 font-bold">
                    {rec.severity}
                  </span>
                </div>
                <p className="text-[11px] opacity-90">{rec.reason}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Strongest Topics ({ins?.strongTopics.length ?? 0})
          </h4>
          {ins?.strongTopics.length === 0 ? (
            <p className="text-xs text-slate-400">No topics with &ge;70% accuracy yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {ins?.strongTopics.map((t) => (
                <span
                  key={t.slug}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold"
                >
                  {t.name} ({t.accuracy}%)
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
            Weakest Topics ({ins?.weakTopics.length ?? 0})
          </h4>
          {ins?.weakTopics.length === 0 ? (
            <p className="text-xs text-slate-400">No low-accuracy topics detected.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {ins?.weakTopics.map((t) => (
                <span
                  key={t.slug}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold"
                >
                  {t.name} ({t.accuracy}%)
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Topics With No Activity ({ins?.untouchedTopics?.length ?? 0})
          </h4>
          {(ins?.untouchedTopics || []).length === 0 ? (
            <p className="text-xs text-slate-400">Student has started every topic!</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(ins?.untouchedTopics || []).map((t) => (
                <span
                  key={t.slug}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold"
                >
                  {t.name} ({t.totalAvailable} Qs)
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
