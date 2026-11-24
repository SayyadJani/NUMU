'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LeaderboardRow } from './leaderboard-row';
import type { LeaderboardEntry } from '@/data/leaderboard-data';
import {
  Compass,
  SearchX,
  Award,
  FilterX,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  onSelectUser?: ((user: LeaderboardEntry) => void) | undefined;
  onJumpToMe?: (() => void) | undefined;
  onResetFilters?: (() => void) | undefined;
  currentUserRank?: number;
  initialPageSize?: number;
}

export function LeaderboardTable({
  entries,
  onSelectUser,
  onJumpToMe,
  onResetFilters,
  currentUserRank,
  initialPageSize = 10,
}: LeaderboardTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Reset to page 1 whenever entries change (e.g. search query or division filter)
  useEffect(() => {
    setCurrentPage(1);
  }, [entries]);

  const totalEntries = entries.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);

  const paginatedEntries = useMemo(() => {
    return entries.slice(startIndex, endIndex);
  }, [entries, startIndex, endIndex]);

  // Handle page change and scroll smoothly to table top
  const handlePageChange = (page: number) => {
    const targetPage = Math.min(Math.max(1, page), totalPages);
    setCurrentPage(targetPage);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Locate current user in standings and automatically switch to their page
  const handleLocateMe = () => {
    if (currentUserRank) {
      const userIdx = entries.findIndex(
        (u) => u.rank === currentUserRank || u.isCurrentUser
      );
      if (userIdx !== -1) {
        const targetPage = Math.floor(userIdx / pageSize) + 1;
        setCurrentPage(targetPage);
      }
    }
    onJumpToMe?.();
  };

  // Generate numbered pagination items with ellipsis
  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) {
        pages.push('...');
      }
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (safeCurrentPage < totalPages - 2) {
        pages.push('...');
      }
      pages.push(totalPages);
    }
    return pages;
  }, [totalPages, safeCurrentPage]);

  if (entries.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center flex flex-col items-center justify-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3.5 border border-slate-200">
          <SearchX className="w-7 h-7 text-slate-400" />
        </div>
        <h4 className="text-base font-black text-slate-900 mb-1">No competitors found</h4>
        <p className="text-xs text-slate-500 max-w-sm leading-relaxed mb-5">
          We couldn&apos;t find any rankers matching your active search or division filter.
        </p>
        {onResetFilters && (
          <button
            onClick={onResetFilters}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#0b5c39] to-[#08482c] hover:from-[#094d30] hover:to-[#073c24] text-white text-xs font-black rounded-xl transition-all shadow-md shadow-emerald-950/20 cursor-pointer"
          >
            <FilterX className="w-4 h-4" />
            <span>Reset Search &amp; Filters</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={tableContainerRef}
      className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden"
    >
      {/* ─── Table Top Control Bar ─── */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-gradient-to-r from-slate-50/50 via-white to-slate-50/30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-700 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-sm font-black text-slate-900 tracking-tight">
              Circuit Standings
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600">
            {totalEntries} Qualified Coders
          </span>
          <span className="hidden sm:inline-block text-[11px] font-semibold text-slate-400">
            Page {safeCurrentPage} of {totalPages}
          </span>
        </div>

        {onJumpToMe && (
          <button
            type="button"
            onClick={handleLocateMe}
            className="text-xs font-black text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5 cursor-pointer bg-emerald-50 border border-emerald-200/90 px-3 py-1.5 rounded-xl transition-all shadow-2xs hover:bg-emerald-100 active:scale-95"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-600" />
            <span>Locate My Rank (#{currentUserRank || 1})</span>
          </button>
        )}
      </div>

      {/* ─── High Density Rankings Table ─── */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
              <th className="py-3 px-4">Rank &amp; Delta</th>
              <th className="py-3 px-4">Competitor Dossier</th>
              <th className="py-3 px-4">Institution &amp; Stack</th>
              <th className="py-3 px-4">Algorithmic Spectrum</th>
              <th className="py-3 px-4">Arena Rating</th>
              <th className="py-3 px-4 text-right">XP &amp; Streak</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedEntries.map((user) => (
              <LeaderboardRow key={user.id} user={user} onSelect={onSelectUser} />
            ))}
          </tbody>
        </table>
      </div>

      {/* ─── Professional Pagination Bar ─── */}
      <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between flex-wrap gap-4">
        {/* Left: Range Counter & Page Size Selector */}
        <div className="flex items-center gap-4 flex-wrap">
          <p className="text-xs text-slate-500">
            Showing{' '}
            <span className="font-bold text-slate-900">
              {totalEntries === 0 ? 0 : startIndex + 1}
            </span>{' '}
            to{' '}
            <span className="font-bold text-slate-900">{endIndex}</span> of{' '}
            <span className="font-bold text-slate-900">{totalEntries}</span> competitors
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="text-[11px] font-semibold text-slate-400">Per page:</span>
            <div className="inline-flex rounded-xl bg-slate-200/60 p-0.5 border border-slate-200">
              {[10, 20, 50].map((sizeOption) => (
                <button
                  key={sizeOption}
                  type="button"
                  onClick={() => {
                    setPageSize(sizeOption);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    pageSize === sizeOption
                      ? 'bg-white text-emerald-800 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {sizeOption}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Page Navigation Controls */}
        <div className="flex items-center gap-1.5">
          {/* First Page */}
          <button
            type="button"
            onClick={() => handlePageChange(1)}
            disabled={safeCurrentPage === 1}
            title="First page"
            aria-label="First page"
            className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* Previous Page */}
          <button
            type="button"
            onClick={() => handlePageChange(safeCurrentPage - 1)}
            disabled={safeCurrentPage === 1}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {/* Numbered Page Buttons */}
          <div className="flex items-center gap-1">
            {pageNumbers.map((page, index) => {
              if (page === '...') {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    className="px-2 py-1 text-slate-400 font-bold text-xs select-none"
                  >
                    ...
                  </span>
                );
              }

              const pageNum = Number(page);
              const isActive = pageNum === safeCurrentPage;

              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => handlePageChange(pageNum)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-w-8 h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#0b5c39] to-[#08482c] text-white shadow-md shadow-emerald-950/20 font-black'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          {/* Next Page */}
          <button
            type="button"
            onClick={() => handlePageChange(safeCurrentPage + 1)}
            disabled={safeCurrentPage === totalPages}
            aria-label="Next page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Last Page */}
          <button
            type="button"
            onClick={() => handlePageChange(totalPages)}
            disabled={safeCurrentPage === totalPages}
            title="Last page"
            aria-label="Last page"
            className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
