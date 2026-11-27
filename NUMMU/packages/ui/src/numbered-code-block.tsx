'use client';

import React, { useState } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';

export interface NumberedCodeBlockProps {
  code: string;
  language?: string | undefined;
  badgeLabel?: string | undefined;
  title?: string | undefined;
  output?: string | undefined;
  variant?: 'mistake' | 'correct' | 'production' | undefined;
}

/**
 * Shared NumberedCodeBlock (`@numu/ui`)
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders code snippets with line numbers (`1`, `2`, ...) and a floating or
 * header language badge pill + 1-click Copy button across both Student Tutorial
 * Readers (`@numu/web`) and Admin Curriculum Studios (`@numu/admin`).
 */
export function NumberedCodeBlock({
  code,
  language = 'javascript',
  badgeLabel,
  title,
  output,
  variant = 'production',
}: NumberedCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const lines = React.useMemo(() => {
    const cleaned = (code || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
    return cleaned.length > 0 ? cleaned.split('\n') : [''];
  }, [code]);

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const pillText = (badgeLabel || language || 'CODE').toUpperCase();

  if (variant === 'mistake' || variant === 'correct') {
    const isMistake = variant === 'mistake';
    return (
      <div
        className={`relative rounded-xl p-4 sm:p-5 shadow-xs transition-all ${
          isMistake
            ? 'bg-[#5c1111] border border-rose-900/80'
            : 'bg-[#083322] border border-emerald-900/80'
        }`}
      >
        <div className="absolute -top-3 right-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-white/15 text-[10px] font-bold shadow-xs transition-colors cursor-pointer"
            title="Copy snippet"
          >
            {copied ? (
              <>
                <Check className="w-2.5 h-2.5 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-2.5 h-2.5 text-slate-300" />
                <span>Copy</span>
              </>
            )}
          </button>

          <span
            className={`px-3 py-0.5 rounded-full text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs ${
              isMistake ? 'bg-[#185adb]' : 'bg-[#0b5c39] ring-1 ring-emerald-400/40'
            }`}
          >
            {pillText}
          </span>
        </div>

        <div
          className={`rounded-lg overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed py-2.5 px-3 ${
            isMistake ? 'bg-[#25293a] text-slate-100' : 'bg-[#162032] text-emerald-50'
          }`}
        >
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr
                  key={idx}
                  className={
                    isMistake && idx === lines.length - 1 && lines.length > 1
                      ? 'bg-white/5'
                      : 'hover:bg-white/[0.03]'
                  }
                >
                  <td className="select-none pr-4 text-right text-slate-400/75 w-7 align-top font-normal">
                    {idx + 1}
                  </td>
                  <td className="whitespace-pre font-mono">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs bg-[#141c2b]">
      <div className="px-4 py-2.5 bg-[#0e1522] border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200 truncate">
            <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{title || 'Implementation Reference'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-0.5 rounded-full bg-[#185adb] text-white text-[10px] font-extrabold uppercase tracking-wider">
            {pillText}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-slate-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-4 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-emerald-100">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-white/[0.03]">
                <td className="select-none pr-4 text-right text-slate-500 w-7 align-top">
                  {idx + 1}
                </td>
                <td className="whitespace-pre">{line || ' '}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {output && (
        <div className="px-5 py-3 bg-[#0b101b] border-t border-slate-800/90 font-mono text-xs text-slate-300">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block mb-0.5">
            Execution Output / Verification:
          </span>
          {output}
        </div>
      )}
    </div>
  );
}
