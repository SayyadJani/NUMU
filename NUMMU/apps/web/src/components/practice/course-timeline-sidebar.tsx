'use client';

import React, { useState } from 'react';
import {
  Check,
  BookOpen,
  Edit3,
  Award,
  Search,
  Clock,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

export interface TimelineLessonItem {
  id: string;
  title: string;
  duration: string;
  difficulty?: string | undefined;
  completed: boolean;
  kind?: 'cheat_sheet' | 'practice' | 'blueprint' | 'quiz' | undefined;
}

export interface TimelineTopicGroup {
  id: string;
  name: string;
  items: TimelineLessonItem[];
}

interface CourseTimelineSidebarProps {
  trackTitle: string;
  completedCount: number;
  totalCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  groups: TimelineTopicGroup[];
  activeId: string;
  onSelect: (id: string) => void;
}

/**
 * CourseTimelineSidebar
 * ─────────────────────────────────────────────────────────────────────────────
 * Left progress-timeline sidebar matching the NxtWave CCBP learning player:
 *  - Deep navy background (`#121d2f`)
 *  - Continuous vertical timeline spine on the left passing through every chapter node
 *  - Solid green circle (`#22c55e`) with white check for completed items
 *  - Crisp white hollow circle (`border-2 border-white`) for active item
 *  - Subtle slate hollow circle for upcoming items
 *  - Chapter title + right-aligned outline icon (BookOpen for Cheat Sheet, Edit3 for Practice)
 *    + clock icon and duration below (`15 mins`)
 *  - Collapsible desktop toggle & mobile drawer toggle
 */
export function CourseTimelineSidebar({
  trackTitle,
  completedCount,
  totalCount,
  searchQuery,
  onSearchChange,
  groups,
  activeId,
  onSelect,
}: CourseTimelineSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (collapsed) {
    return (
      <aside className="hidden md:flex w-11 shrink-0 bg-[#121d2f] text-slate-200 border-r border-slate-800 flex-col items-center py-3 justify-between select-none">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Expand Course Timeline"
          className="w-8 h-8 rounded-lg bg-[#1c2d48] hover:bg-[#24395a] text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4 text-emerald-400" />
        </button>

        <div className="flex flex-col items-center gap-2">
          <div className="w-1.5 h-24 bg-slate-800 rounded-full overflow-hidden flex flex-col justify-end">
            <div
              className="w-full bg-emerald-400 rounded-full transition-all"
              style={{ height: `${pct}%` }}
            />
          </div>
          <span className="text-[10px] font-extrabold text-emerald-400">{pct}%</span>
        </div>

        <span className="text-[10px] font-bold text-slate-400">
          {completedCount}/{totalCount}
        </span>
      </aside>
    );
  }

  return (
    <aside className="hidden md:flex w-[275px] lg:w-[295px] shrink-0 bg-[#121d2f] text-slate-200 border-r border-slate-800/90 flex-col h-full overflow-hidden select-none">
      {/* Top Track Header & Compact Progress Bar */}
      <div className="px-3.5 py-3 border-b border-slate-800/80 space-y-2.5 bg-[#0f1828]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-white truncate" title={trackTitle}>
            {trackTitle}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-full">
              {completedCount}/{totalCount}
            </span>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse Timeline Sidebar"
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#22c55e] rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
            <span>Course Timeline</span>
            <span className="text-emerald-400 font-bold">{pct}% Completed</span>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter sessions..."
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#18263d] text-slate-100 placeholder-slate-400 border border-slate-700/70 rounded-lg focus:outline-none focus:border-emerald-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Continuous Vertical Progress Timeline */}
      <div className="flex-1 overflow-y-auto no-scrollbar py-2">
        {groups.map((group, groupIdx) => {
          if (group.items.length === 0) return null;
          const isLastGroup = groupIdx === groups.length - 1;
          return (
            <div key={group.id} className="mb-2">
              {groups.length > 1 && (
                <div className="px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400/80">
                  {group.name}
                </div>
              )}

              <div className="relative">
                {group.items.map((item, idx) => {
                  const isCurrent = item.id === activeId;
                  const isLastInGroup = idx === group.items.length - 1;
                  const showBottomLine = !(isLastGroup && isLastInGroup);
                  const KindIcon =
                    item.kind === 'practice'
                      ? Edit3
                      : item.kind === 'quiz'
                        ? Award
                        : item.kind === 'blueprint'
                          ? FileText
                          : BookOpen;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelect(item.id)}
                      className={`group relative w-full text-left pl-11 pr-3.5 py-3 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        isCurrent
                          ? 'bg-[#1b2a44] text-white'
                          : 'text-slate-300 hover:bg-[#162338] hover:text-white'
                      }`}
                    >
                      {/* Active Left Highlight Bar */}
                      {isCurrent && (
                        <span className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r" />
                      )}

                      {/* Top Segment of Continuous Vertical Spine */}
                      {!(groupIdx === 0 && idx === 0) && (
                        <span
                          className="absolute left-[22px] top-0 h-4 w-[1.5px] bg-slate-500/50"
                          aria-hidden="true"
                        />
                      )}

                      {/* Bottom Segment of Continuous Vertical Spine */}
                      {showBottomLine && (
                        <span
                          className="absolute left-[22px] top-7 bottom-0 w-[1.5px] bg-slate-500/50"
                          aria-hidden="true"
                        />
                      )}

                      {/* Left Timeline Node Circle (exact NxtWave CCBP style) */}
                      <span className="absolute left-[15px] top-3.5 z-10 flex items-center justify-center">
                        {item.completed ? (
                          <span
                            className={`w-[16px] h-[16px] rounded-full bg-[#22c55e] text-[#0c1624] flex items-center justify-center shadow-2xs ${
                              isCurrent ? 'ring-4 ring-emerald-400/30' : ''
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                          </span>
                        ) : isCurrent ? (
                          <span className="w-[16px] h-[16px] rounded-full border-[2.5px] border-white bg-[#1b2a44] shadow-2xs" />
                        ) : (
                          <span className="w-[15px] h-[15px] rounded-full border-[1.5px] border-slate-400/80 bg-[#121d2f] group-hover:border-slate-200 transition-colors" />
                        )}
                      </span>

                      {/* Chapter Title, Type Icon & Duration */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-[12.5px] leading-snug line-clamp-2 ${
                              isCurrent
                                ? 'font-bold text-white'
                                : item.completed
                                  ? 'font-medium text-[#7fa3c8] group-hover:text-slate-100'
                                  : 'font-medium text-[#8eaad0] group-hover:text-slate-100'
                            }`}
                          >
                            {item.title}
                          </span>
                          <KindIcon
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              isCurrent
                                ? 'text-white'
                                : 'text-[#7fa3c8] group-hover:text-slate-200'
                            }`}
                          />
                        </div>

                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400/90">
                          <Clock className="w-3 h-3 shrink-0 opacity-80" />
                          <span>{item.duration}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
