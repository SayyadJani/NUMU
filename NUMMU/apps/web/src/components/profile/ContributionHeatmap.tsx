'use client';

import React, { useState, useMemo } from 'react';
import { Flame, Calendar, Clock, ChevronRight, Sparkles, CheckCircle2 } from 'lucide-react';
import type { ActivityData, HeatmapDay } from '@/types/profile';

interface ContributionHeatmapProps {
  activity: ActivityData;
  title?: string;
  subtitle?: string;
  showTimelineLink?: boolean;
  onTimelineClick?: () => void;
  className?: string;
}

interface MonthBlockDay {
  date: string;
  count: number;
  level: HeatmapDay['level'];
  solvedCount?: number;
  isFuture: boolean;
  isToday: boolean;
  isPadding: boolean;
  dayOfWeek: number;
}

interface MonthBlock {
  key: string;
  monthName: string;
  year: number;
  numWeeks: number;
  weeks: MonthBlockDay[][];
  totalContributions: number;
}

export function ContributionHeatmap({
  activity,
  title = 'Learning Activity & Heatmap',
  subtitle,
  showTimelineLink = false,
  onTimelineClick,
  className = '',
}: ContributionHeatmapProps) {
  const [viewMode, setViewMode] = useState<'rolling' | 'year'>('rolling');
  const [hoveredCell, setHoveredCell] = useState<{
    date: string;
    count: number;
    solvedCount?: number;
    isFuture?: boolean;
  } | null>(null);

  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // Build 12 clean month-separated blocks (LeetCode / Codolio style)
  // Row 0 = Sun, Row 1 = Mon, ..., Row 6 = Sat so day-of-week rows align across all 12 months.
  const { monthBlocks, calculatedActiveDays } = useMemo(() => {
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toKey(today);

    // 1. Index incoming data by YYYY-MM-DD date key
    const dayMap = new Map<string, HeatmapDay>();
    activity.heatmapDays?.forEach((row) =>
      row?.forEach((day) => {
        if (day?.date) dayMap.set(day.date, day);
      })
    );

    if (dayMap.size === 0 && activity.heatmapRows?.length) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 52; c++) {
          if (!activity.heatmapRows[r]?.[c]) continue;
          const d = new Date(today);
          d.setDate(d.getDate() - ((51 - c) * 7 + (6 - r)));
          const k = toKey(d);
          dayMap.set(k, { date: k, count: 1, level: 2 });
        }
      }
    }

    // 2. Determine the 12 months to render
    // - 'rolling': 11 months ago up through current month (12 distinct months, zero duplicate month labels)
    // - 'year': Jan through Dec of currentYear
    const targetMonths: { year: number; month: number }[] = [];
    if (viewMode === 'year') {
      for (let m = 0; m < 12; m++) {
        targetMonths.push({ year: today.getFullYear(), month: m });
      }
    } else {
      for (let offset = 11; offset >= 0; offset--) {
        const d = new Date(today.getFullYear(), today.getMonth() - offset, 1);
        targetMonths.push({ year: d.getFullYear(), month: d.getMonth() });
      }
    }

    let activeCount = 0;
    const blocks: MonthBlock[] = targetMonths.map(({ year, month }) => {
      const firstDay = new Date(year, month, 1);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const leadingEmpty = firstDay.getDay(); // 0 (Sun) .. 6 (Sat)
      const totalSlots = leadingEmpty + daysInMonth;
      const numWeeks = Math.ceil(totalSlots / 7);

      const weeks: MonthBlockDay[][] = [];
      let monthContributions = 0;

      for (let w = 0; w < numWeeks; w++) {
        const weekDays: MonthBlockDay[] = [];
        for (let dow = 0; dow < 7; dow++) {
          const slotIndex = w * 7 + dow;
          const dayNum = slotIndex - leadingEmpty + 1;

          if (dayNum < 1 || dayNum > daysInMonth) {
            weekDays.push({
              date: '',
              count: 0,
              level: 0,
              isFuture: false,
              isToday: false,
              isPadding: true,
              dayOfWeek: dow,
            });
          } else {
            const cellDate = new Date(year, month, dayNum);
            cellDate.setHours(0, 0, 0, 0);
            const dateKey = toKey(cellDate);
            const isFuture = cellDate > today;
            const isToday = dateKey === todayKey;
            const existing = dayMap.get(dateKey);
            const count = isFuture ? 0 : existing?.count ?? 0;
            const level: HeatmapDay['level'] = isFuture ? 0 : existing?.level ?? 0;

            if (count > 0 && !isFuture) {
              activeCount++;
              monthContributions += count;
            }

            weekDays.push({
              date: dateKey,
              count,
              level,
              ...(existing?.solvedCount !== undefined ? { solvedCount: existing.solvedCount } : {}),
              isFuture,
              isToday,
              isPadding: false,
              dayOfWeek: dow,
            });
          }
        }
        weeks.push(weekDays);
      }

      return {
        key: `${year}-${String(month + 1).padStart(2, '0')}`,
        monthName: firstDay.toLocaleDateString('en-US', { month: 'short' }),
        year,
        numWeeks,
        weeks,
        totalContributions: monthContributions,
      };
    });

    return {
      monthBlocks: blocks,
      calculatedActiveDays: activity.activeDaysCount || activeCount,
    };
  }, [activity.heatmapDays, activity.heatmapRows, activity.activeDaysCount, viewMode]);

  const getCellColor = (day: MonthBlockDay) => {
    if (day.isPadding) {
      return 'invisible pointer-events-none';
    }
    if (day.isFuture) {
      return 'bg-slate-100/50 dark:bg-emerald-950/20 border border-dashed border-slate-200/60 dark:border-emerald-900/30 opacity-50';
    }
    const todayRing = day.isToday ? 'ring-1 ring-emerald-600 dark:ring-emerald-400 ring-offset-1 dark:ring-offset-[#082218]' : '';

    if (day.count === 0 || day.level === 0) {
      return `bg-slate-200/75 dark:bg-emerald-950/50 border border-slate-300/50 dark:border-emerald-900/40 hover:bg-slate-300/80 dark:hover:bg-emerald-900/60 hover:scale-110 ${todayRing}`;
    }
    if (day.level === 1) {
      return `bg-emerald-200 dark:bg-emerald-800/70 border border-emerald-300/80 dark:border-emerald-700 hover:bg-emerald-300 hover:scale-110 ${todayRing}`;
    }
    if (day.level === 2) {
      return `bg-emerald-400 dark:bg-emerald-600 border border-emerald-500/80 dark:border-emerald-500 hover:bg-emerald-500 hover:scale-110 ${todayRing}`;
    }
    if (day.level === 3) {
      return `bg-emerald-600 dark:bg-emerald-500 border border-emerald-700/80 dark:border-emerald-400 hover:bg-emerald-700 hover:scale-110 ${todayRing}`;
    }
    return `bg-[#0b5c39] dark:bg-emerald-400 border border-[#08482c] dark:border-emerald-300 hover:bg-[#073d25] hover:scale-110 ${todayRing}`;
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]!, 10), parseInt(parts[1]!, 10) - 1, parseInt(parts[2]!, 10));
        return d.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const defaultSubtitle = `${activity.contributions} total contributions in the last 12 months`;

  return (
    <div
      className={`bg-white dark:bg-[#0b2b1e] rounded-3xl border border-slate-200/90 dark:border-emerald-900/40 p-5 sm:p-6 shadow-sm transition-colors ${className}`}
    >
      {/* ── Top Header Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              {calculatedActiveDays} Active {calculatedActiveDays === 1 ? 'Day' : 'Days'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle || defaultSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Range Switcher: Past 12 Months vs Current Year */}
          <div className="inline-flex items-center bg-slate-100 dark:bg-[#082218] p-0.5 rounded-xl border border-slate-200/70 dark:border-emerald-900/40 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('rolling')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'rolling'
                  ? 'bg-white dark:bg-[#0b5c39] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Past 12 Months
            </button>
            <button
              type="button"
              onClick={() => setViewMode('year')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === 'year'
                  ? 'bg-white dark:bg-[#0b5c39] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {currentYear}
            </button>
          </div>

          {showTimelineLink && onTimelineClick && (
            <button
              type="button"
              onClick={onTimelineClick}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60 border border-emerald-200/70 dark:border-emerald-800/50 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
            >
              <span>Activity History &amp; Timeline</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Framed Heatmap Stage ── */}
      <div className="rounded-2xl bg-slate-50/75 dark:bg-[#082218]/80 border border-slate-200/75 dark:border-emerald-900/40 p-3.5 sm:p-4">
        {/* Top Bar inside Stage: Hover Detail Pill + Color Scale Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-h-[24px]">
          <div className="text-[11px] font-medium flex items-center">
            {hoveredCell ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-950 dark:text-emerald-200 bg-white dark:bg-[#0b2b1e] border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-lg shadow-2xs">
                <span
                  className={`w-2 h-2 rounded-full ${
                    hoveredCell.count > 0 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                />
                {hoveredCell.isFuture ? (
                  <span>
                    Upcoming date: <strong>{formatDisplayDate(hoveredCell.date)}</strong>
                  </span>
                ) : (
                  <span>
                    <strong>{hoveredCell.count}</strong>{' '}
                    {hoveredCell.count === 1 ? 'contribution' : 'contributions'}
                    {hoveredCell.solvedCount ? ` (${hoveredCell.solvedCount} solved)` : ''} on{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {formatDisplayDate(hoveredCell.date)}
                    </span>
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Hover over any day square to inspect daily coding &amp; learning activity</span>
              </span>
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 font-medium select-none ml-auto">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-200/75 dark:bg-emerald-950/50 border border-slate-300/50 dark:border-emerald-900/40" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-200 dark:bg-emerald-800/70 border border-emerald-300/80 dark:border-emerald-700" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-400 dark:bg-emerald-600 border border-emerald-500/80 dark:border-emerald-500" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-500 border border-emerald-700/80 dark:border-emerald-400" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0b5c39] dark:bg-emerald-400 border border-[#08482c] dark:border-emerald-300" />
            <span>More</span>
          </div>
        </div>

        {/* 12 Month-Separated Blocks Grid */}
        <div className="overflow-x-auto no-scrollbar pb-0.5">
          <div className="min-w-[680px] flex items-start gap-2 select-none">
            {/* Day-of-Week Labels Column (Sun..Sat, showing Mon/Wed/Fri) */}
            <div className="grid grid-rows-7 gap-[3px] pr-1 pt-0.5 shrink-0">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayLabel, idx) => (
                <div
                  key={dayLabel}
                  className="h-[10px] sm:h-[11px] flex items-center text-[9px] font-mono text-slate-400 dark:text-slate-500 leading-none"
                >
                  {idx === 1 || idx === 3 || idx === 5 ? dayLabel : ''}
                </div>
              ))}
            </div>

            {/* 12 Month Columns */}
            <div className="flex-1 flex items-start justify-between gap-2 sm:gap-2.5">
              {monthBlocks.map((block) => (
                <div key={block.key} className="flex flex-col items-center">
                  {/* Week Columns inside this Month */}
                  <div className="flex items-start gap-[3px] pt-0.5">
                    {block.weeks.map((week, wIdx) => (
                      <div key={`${block.key}-w-${wIdx}`} className="grid grid-rows-7 gap-[3px]">
                        {week.map((day, dIdx) => (
                          <div
                            key={`${block.key}-${wIdx}-${dIdx}`}
                            onMouseEnter={
                              day.isPadding
                                ? undefined
                                : () =>
                                    setHoveredCell({
                                      date: day.date,
                                      count: day.count,
                                      ...(day.solvedCount !== undefined
                                        ? { solvedCount: day.solvedCount }
                                        : {}),
                                      isFuture: day.isFuture,
                                    })
                            }
                            onMouseLeave={() => setHoveredCell(null)}
                            className={`w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-[2.5px] transition-all duration-100 ${getCellColor(
                              day
                            )}`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Centered Month Label underneath its Month Block */}
                  <span className="mt-2 text-[10px] font-semibold text-slate-400 dark:text-slate-500 font-mono tracking-tight">
                    {block.monthName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer: Structured Streak & Activity Badges ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50/80 dark:bg-[#082218] border border-slate-200/70 dark:border-emerald-900/40">
          <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200/70 dark:border-orange-800/40 flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Current Streak
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              {activity.currentStreak} {activity.currentStreak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50/80 dark:bg-[#082218] border border-slate-200/70 dark:border-emerald-900/40">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/40 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Longest Streak
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              {activity.longestStreak} {activity.longestStreak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50/80 dark:bg-[#082218] border border-slate-200/70 dark:border-emerald-900/40">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Total Learning Hours
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              {activity.totalLearningHours} hrs
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
