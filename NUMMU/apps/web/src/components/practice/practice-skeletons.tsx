'use client';

import React from 'react';

// ─── Base Shimmer Atom ────────────────────────────────────────────────────────
function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-slate-200/70 dark:bg-slate-800/70 rounded-xl ${className}`}
    />
  );
}

// ─── 1. DSA Page Skeleton ────────────────────────────────────────────────────
export function DsaPageSkeleton() {
  return (
    <div className="p-5 space-y-6 animate-in fade-in duration-200">
      {/* ── Breadcrumb & Status Pill ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-3.5 w-3.5 rounded" />
          <Shimmer className="h-4 w-36" />
        </div>
        <Shimmer className="h-7 w-48 rounded-full" />
      </div>

      {/* ── Top Hero & Progress 12-Col Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Hero Card (6 cols) */}
        <div className="col-span-1 lg:col-span-6 rounded-3xl p-6 sm:p-7 bg-slate-900/90 dark:bg-slate-900 border border-slate-800 flex flex-col justify-between min-h-[220px]">
          <div className="space-y-3">
            <Shimmer className="h-4 w-28 bg-emerald-800/40" />
            <Shimmer className="h-7 w-72 bg-slate-700/60" />
            <Shimmer className="h-4 w-80 max-w-full bg-slate-800/70" />
          </div>
          <div className="flex items-center gap-3 pt-4">
            <Shimmer className="h-10 w-36 rounded-xl bg-emerald-600/40" />
            <Shimmer className="h-10 w-32 rounded-xl bg-slate-800/70" />
          </div>
        </div>

        {/* Center 2x2 Donut & Stats (3 cols) */}
        <div className="col-span-1 lg:col-span-3 grid grid-cols-2 grid-rows-2 gap-3">
          <div className="col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-4 w-12" />
            </div>
            <div className="flex items-center gap-4 my-2">
              <Shimmer className="w-16 h-16 rounded-full shrink-0" />
              <div className="space-y-2 flex-1">
                <Shimmer className="h-2.5 w-full" />
                <Shimmer className="h-2.5 w-4/5" />
                <Shimmer className="h-2.5 w-3/5" />
              </div>
            </div>
            <Shimmer className="h-2 w-full rounded-full" />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between shadow-xs">
            <Shimmer className="w-7 h-7 rounded-lg" />
            <div className="space-y-1">
              <Shimmer className="h-2.5 w-16" />
              <Shimmer className="h-3.5 w-24" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between shadow-xs">
            <Shimmer className="w-7 h-7 rounded-lg" />
            <div className="space-y-1">
              <Shimmer className="h-2.5 w-16" />
              <Shimmer className="h-3.5 w-24" />
            </div>
          </div>
        </div>

        {/* Right Daily Challenge Card (3 cols) */}
        <div className="col-span-1 lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Shimmer className="h-4 w-28" />
              <Shimmer className="h-5 w-14 rounded-full" />
            </div>
            <Shimmer className="h-5 w-44" />
            <div className="flex gap-2">
              <Shimmer className="h-4 w-16 rounded-md" />
              <Shimmer className="h-4 w-16 rounded-md" />
            </div>
          </div>
          <Shimmer className="h-10 w-full rounded-xl mt-4" />
        </div>
      </div>

      {/* ── Middle 3-Column Summary Cards ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recently Practiced (4 cols) */}
        <div className="col-span-1 lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-3 w-16" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/80">
                <div className="space-y-1.5 flex-1">
                  <Shimmer className="h-3.5 w-36" />
                  <Shimmer className="h-2.5 w-20" />
                </div>
                <Shimmer className="h-5 w-12 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Topics to Focus Next (4 cols) */}
        <div className="col-span-1 lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <Shimmer className="h-4 w-36" />
            <Shimmer className="h-3 w-20" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5 py-1.5">
                <div className="flex justify-between">
                  <Shimmer className="h-3.5 w-28" />
                  <Shimmer className="h-3 w-14" />
                </div>
                <Shimmer className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Proctored Assessment (4 cols) */}
        <div className="col-span-1 lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Shimmer className="h-4 w-36" />
              <Shimmer className="h-5 w-14 rounded-full" />
            </div>
            <Shimmer className="h-5 w-48" />
            <div className="space-y-2">
              <Shimmer className="h-3.5 w-40" />
              <Shimmer className="h-3.5 w-32" />
            </div>
          </div>
          <Shimmer className="h-10 w-full rounded-xl mt-4" />
        </div>
      </div>

      {/* ── Bottom DSA Curriculum Topics List ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Shimmer className="h-5 w-64" />
            <Shimmer className="h-3.5 w-96 max-w-full" />
          </div>
          <Shimmer className="h-8 w-28 rounded-xl" />
        </div>

        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4.5 flex items-center justify-between gap-4 shadow-xs"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Shimmer className="w-8 h-8 rounded-xl shrink-0" />
                <div className="space-y-1.5 min-w-0">
                  <Shimmer className="h-4 w-44" />
                  <Shimmer className="h-3 w-28" />
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <Shimmer className="h-2 w-28 rounded-full hidden sm:block" />
                <Shimmer className="h-6 w-20 rounded-full" />
                <Shimmer className="w-7 h-7 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 2. Development Page Skeleton ────────────────────────────────────────────
export function DevelopmentPageSkeleton() {
  return (
    <div className="p-5 space-y-6 animate-in fade-in duration-200">
      {/* ── Top Header & Action Buttons ── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="space-y-1.5">
          <Shimmer className="h-6 w-60" />
          <Shimmer className="h-3.5 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <Shimmer className="h-9 w-28 rounded-xl" />
          <Shimmer className="h-9 w-32 rounded-xl" />
        </div>
      </div>

      {/* ── 4 Quick Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-2"
          >
            <div className="flex items-center justify-between">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="w-6 h-6 rounded-lg" />
            </div>
            <Shimmer className="h-7 w-16" />
            <Shimmer className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* ── Tech Tracks Row ── */}
      <div className="space-y-3">
        <Shimmer className="h-4 w-36" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4.5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <Shimmer className="w-9 h-9 rounded-xl" />
                <Shimmer className="h-5 w-14 rounded-full" />
              </div>
              <div className="space-y-1">
                <Shimmer className="h-4 w-32" />
                <Shimmer className="h-3 w-44" />
              </div>
              <Shimmer className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* ── Filter Tabs & Search Bar ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Shimmer key={i} className="h-8 w-20 rounded-xl" />
          ))}
        </div>
        <Shimmer className="h-9 w-64 rounded-xl" />
      </div>

      {/* ── 2-Column Projects & Milestones Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Projects (8 cols) */}
        <div className="col-span-1 lg:col-span-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <Shimmer className="h-5 w-44" />
                    <Shimmer className="h-4 w-20 rounded-full" />
                  </div>
                  <Shimmer className="h-3.5 w-full max-w-md" />
                </div>
                <Shimmer className="w-8 h-8 rounded-lg" />
              </div>

              <div className="flex items-center gap-2">
                <Shimmer className="h-5 w-16 rounded-md" />
                <Shimmer className="h-5 w-16 rounded-md" />
                <Shimmer className="h-5 w-16 rounded-md" />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <Shimmer className="h-4 w-32" />
                <Shimmer className="h-8 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>

        {/* Milestones & Activity (4 cols) */}
        <div className="col-span-1 lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <Shimmer className="h-4 w-36" />
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 28 }).map((_, idx) => (
                <Shimmer key={idx} className="w-4 h-4 rounded-sm" />
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3.5">
            <Shimmer className="h-4 w-40" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 py-1.5">
                <Shimmer className="w-4 h-4 rounded" />
                <div className="space-y-1 flex-1">
                  <Shimmer className="h-3 w-40" />
                  <Shimmer className="h-2 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── 3. System Design Page Skeleton ──────────────────────────────────────────
export function SystemDesignPageSkeleton() {
  return (
    <div className="p-5 space-y-5 animate-in fade-in duration-200">
      {/* ── Breadcrumb & Status Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-3.5 w-3.5 rounded" />
          <Shimmer className="h-4 w-28" />
        </div>
        <div className="flex items-center gap-2.5">
          <Shimmer className="h-7 w-48 rounded-full" />
          <Shimmer className="h-7 w-28 rounded-xl" />
        </div>
      </div>

      {/* ── Row 1: Hero Banner (5 Cols) | Readiness Donut (3 Cols) | Blueprint Deck (4 Cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="col-span-1 lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between min-h-[230px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="space-y-3 max-w-[65%]">
            <Shimmer className="h-5 w-44 rounded-full" />
            <Shimmer className="h-6 w-full" />
            <Shimmer className="h-6 w-3/4" />
            <Shimmer className="h-3.5 w-full mt-2" />
            <Shimmer className="h-3.5 w-5/6" />
          </div>
          <div className="flex items-center gap-2.5 mt-4">
            <Shimmer className="h-9 w-32 rounded-xl" />
            <Shimmer className="h-9 w-36 rounded-xl" />
          </div>
        </div>

        <div className="col-span-1 lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <Shimmer className="h-3 w-28" />
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-4 my-2">
            <Shimmer className="w-20 h-20 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-full" />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <Shimmer className="h-3.5 w-28" />
            <Shimmer className="h-3.5 w-16" />
          </div>
        </div>

        <div className="col-span-1 lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <Shimmer className="h-5 w-40 rounded-full" />
            <Shimmer className="h-3.5 w-20" />
          </div>
          <div className="my-3 space-y-2">
            <Shimmer className="h-4 w-24 rounded-md" />
            <Shimmer className="h-5 w-full" />
            <Shimmer className="h-3.5 w-5/6" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <Shimmer className="h-8 w-32 rounded-xl" />
            <div className="flex items-center gap-1.5">
              <Shimmer className="h-8 w-14 rounded-xl" />
              <Shimmer className="h-8 w-24 rounded-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 2: 4 Architecture Pillar Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Shimmer className="w-10 h-10 rounded-xl" />
              <Shimmer className="h-5 w-20 rounded-full" />
            </div>
            <div className="space-y-1.5">
              <Shimmer className="h-4 w-36" />
              <Shimmer className="h-3 w-48" />
            </div>
            <div className="flex items-center gap-1.5">
              <Shimmer className="h-4 w-16 rounded-md" />
              <Shimmer className="h-4 w-14 rounded-md" />
              <Shimmer className="h-4 w-16 rounded-md" />
            </div>
            <Shimmer className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* ── System Design Module Accordions ── */}
      <div className="space-y-4">
        {/* Module 1 (Expanded Card Skeleton) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3.5">
              <Shimmer className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Shimmer className="h-5 w-24 rounded-full" />
                  <Shimmer className="h-4 w-56" />
                </div>
                <Shimmer className="h-3 w-32" />
              </div>
            </div>
            <Shimmer className="w-7 h-7 rounded-lg" />
          </div>

          <div className="p-5 divide-y divide-slate-100 dark:divide-slate-800/80 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Shimmer className="w-5 h-5 rounded-full shrink-0" />
                  <div className="space-y-1 min-w-0 flex-1">
                    <Shimmer className="h-3.5 w-64 max-w-full" />
                    <Shimmer className="h-2.5 w-20" />
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Shimmer className="h-5 w-14 rounded-full" />
                  <Shimmer className="h-8 w-24 rounded-xl hidden sm:block" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modules 2, 3, 4, 5 (Collapsed Card Skeletons) */}
        {[2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex items-center justify-between gap-4 shadow-xs"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Shimmer className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <Shimmer className="h-5 w-20 rounded-full" />
                  <Shimmer className="h-4 w-52" />
                </div>
                <Shimmer className="h-3 w-28" />
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Shimmer className="h-5 w-16 rounded-full" />
              <Shimmer className="w-7 h-7 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 4. Core CS Hub Page Skeleton ────────────────────────────────────────────
export function CoreCsPageSkeleton() {
  return (
    <div className="p-5 space-y-5 animate-in fade-in duration-200">
      {/* ── Breadcrumb & Status Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-3.5 w-3.5 rounded" />
          <Shimmer className="h-4 w-24" />
        </div>
        <div className="flex items-center gap-2.5">
          <Shimmer className="h-7 w-44 rounded-full" />
          <Shimmer className="h-7 w-28 rounded-xl" />
        </div>
      </div>

      {/* ── Row 1: Hero Banner (5 Cols) | Readiness Donut (3 Cols) | Flashcard Deck (4 Cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="col-span-1 lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between min-h-[230px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="space-y-3 max-w-[65%]">
            <Shimmer className="h-5 w-44 rounded-full" />
            <Shimmer className="h-6 w-full" />
            <Shimmer className="h-6 w-3/4" />
            <Shimmer className="h-3.5 w-full mt-2" />
            <Shimmer className="h-3.5 w-5/6" />
          </div>
          <div className="flex items-center gap-2.5 mt-4">
            <Shimmer className="h-9 w-32 rounded-xl" />
            <Shimmer className="h-9 w-36 rounded-xl" />
          </div>
        </div>

        <div className="col-span-1 lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <Shimmer className="h-3 w-28" />
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-4 my-2">
            <Shimmer className="w-20 h-20 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-full" />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <Shimmer className="h-3.5 w-28" />
            <Shimmer className="h-3.5 w-20" />
          </div>
        </div>

        <div className="col-span-1 lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <Shimmer className="h-5 w-40 rounded-full" />
            <Shimmer className="h-3.5 w-20" />
          </div>
          <div className="my-3 space-y-2">
            <Shimmer className="h-4 w-24 rounded-md" />
            <Shimmer className="h-5 w-full" />
            <Shimmer className="h-3.5 w-5/6" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <Shimmer className="h-8 w-32 rounded-xl" />
            <div className="flex items-center gap-1.5">
              <Shimmer className="h-8 w-14 rounded-xl" />
              <Shimmer className="h-8 w-24 rounded-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 2: 4 Core CS Subject Pillar Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Shimmer className="w-10 h-10 rounded-xl" />
              <Shimmer className="h-5 w-20 rounded-full" />
            </div>
            <div className="space-y-1.5">
              <Shimmer className="h-4 w-36" />
              <Shimmer className="h-3 w-48" />
            </div>
            <div className="flex items-center gap-1.5">
              <Shimmer className="h-4 w-16 rounded-md" />
              <Shimmer className="h-4 w-14 rounded-md" />
              <Shimmer className="h-4 w-16 rounded-md" />
            </div>
            <Shimmer className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* ── Core Subjects Accordions ── */}
      <div className="space-y-4">
        {/* Subject 1 (Expanded Skeleton) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3.5">
              <Shimmer className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Shimmer className="h-5 w-24 rounded-full" />
                  <Shimmer className="h-4 w-60" />
                </div>
                <Shimmer className="h-3 w-28" />
              </div>
            </div>
            <Shimmer className="w-7 h-7 rounded-lg" />
          </div>

          <div className="p-5 divide-y divide-slate-100 dark:divide-slate-800/80 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Shimmer className="w-5 h-5 rounded-full shrink-0" />
                  <div className="space-y-1 min-w-0 flex-1">
                    <Shimmer className="h-3.5 w-64 max-w-full" />
                    <Shimmer className="h-2.5 w-24" />
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Shimmer className="h-5 w-14 rounded-full" />
                  <Shimmer className="h-8 w-24 rounded-xl hidden sm:block" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subjects 2, 3, 4 (Collapsed Skeletons) */}
        {[2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex items-center justify-between gap-4 shadow-xs"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Shimmer className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <Shimmer className="h-5 w-24 rounded-full" />
                  <Shimmer className="h-4 w-52" />
                </div>
                <Shimmer className="h-3 w-28" />
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Shimmer className="h-5 w-16 rounded-full" />
              <Shimmer className="w-7 h-7 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
