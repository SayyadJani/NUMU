import React from 'react';

const BADGE_STYLES: Record<string, { badge: string; dot: string }> = {
  EASY: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  BEGINNER: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  MEDIUM: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  INTERMEDIATE: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  HARD: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  ADVANCED: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  PUBLISHED: {
    badge: 'bg-emerald-50 text-[#0b5c39] border-emerald-200/90',
    dot: 'bg-emerald-600',
  },
  DRAFT: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  ARCHIVED: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
  SUBMITTED: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  COMPLETED: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  IN_PROGRESS: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/90',
    dot: 'bg-sky-500',
  },
  AUTO_SUBMITTED: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  EXPIRED: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
  AC: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  ACCEPTED: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  WA: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  WRONG_ANSWER: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  TLE: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  TIME_LIMIT_EXCEEDED: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  MLE: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  MEMORY_LIMIT_EXCEEDED: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  CE: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-600',
  },
  COMPILATION_ERROR: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-600',
  },
  RE: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  RUNTIME_ERROR: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  PENDING: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  PLATFORM_ADMIN: {
    badge: 'bg-emerald-50 text-[#0b5c39] border-emerald-200/90',
    dot: 'bg-[#0b5c39]',
  },
  COLLEGE_ADMIN: {
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200/90',
    dot: 'bg-indigo-500',
  },
  TRAINER: {
    badge: 'bg-teal-50 text-teal-800 border-teal-200/90',
    dot: 'bg-teal-500',
  },
  STUDENT: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  },
  ACTIVE: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  SUSPENDED: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  VIOLATION: {
    badge: 'bg-rose-100/90 text-rose-900 border-rose-300',
    dot: 'bg-rose-600',
  },
};

export function StatusBadge({
  value,
  label,
  className = '',
  showDot = true,
}: {
  value: string;
  label?: string | undefined;
  className?: string | undefined;
  showDot?: boolean | undefined;
}) {
  const key = (value || '').toUpperCase();
  const entry = BADGE_STYLES[key] || {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };
  const displayLabel = label ?? value?.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border tracking-tight whitespace-nowrap ${entry.badge} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${entry.dot}`} />}
      {displayLabel}
    </span>
  );
}

export interface ProgressBarProps {
  value: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | undefined;
  color?: 'emerald' | 'blue' | 'amber' | 'rose' | 'gradient' | undefined;
  showLabel?: boolean | undefined;
  className?: string | undefined;
}

export function ProgressBar({
  value,
  size = 'sm',
  color = 'emerald',
  showLabel = false,
  className = '',
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const sizeStyles = {
    xs: 'h-1',
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };
  const colorStyles = {
    emerald: 'bg-emerald-500',
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    gradient: 'bg-gradient-to-r from-emerald-500 to-teal-400',
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between items-center text-xs font-semibold text-slate-600 mb-1.5">
          <span>Progress</span>
          <span className="font-mono">{clamped}%</span>
        </div>
      )}
      <div className={`w-full bg-slate-100 rounded-full overflow-hidden ${sizeStyles[size]}`}>
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorStyles[color]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
