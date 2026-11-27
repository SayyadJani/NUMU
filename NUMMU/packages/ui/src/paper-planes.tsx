'use client';

import React from 'react';

function PlaneSvg({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M3 23L45 5L31 43L22 28L3 23Z"
        fill="currentColor"
        fillOpacity="0.85"
        strokeLinejoin="round"
      />
      <path d="M22 28L45 5L26 38Z" fill="currentColor" />
      <path
        d="M22 28L45 5"
        stroke="white"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

const PLANES = [
  { anim: 'animate-fly-1', size: 30, color: 'text-emerald-400/80' },
  { anim: 'animate-fly-2', size: 22, color: 'text-teal-400/70' },
  { anim: 'animate-fly-3', size: 26, color: 'text-emerald-500/60' },
  { anim: 'animate-fly-4', size: 18, color: 'text-emerald-300/80' },
];

/**
 * Shared PaperPlanes Background Animation (`@numu/ui`)
 * ─────────────────────────────────────────────────────────────────────────────
 * Used across Student Auth (`/login`, `/register`) and Admin Auth (`AdminLoginView`).
 */
export function PaperPlanes() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden pointer-events-none z-[5] select-none"
      style={{ containerType: 'size' }}
    >
      {PLANES.map((p) => (
        <div
          key={p.anim}
          className={`absolute top-0 left-0 will-change-transform ${p.anim}`}
          style={{ width: p.size, height: p.size }}
        >
          <PlaneSvg className={`w-full h-full drop-shadow-sm ${p.color}`} />
        </div>
      ))}
    </div>
  );
}
