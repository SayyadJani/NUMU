'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';

export interface EditableComparisonTableProps {
  headersText: string;
  rowsText: string;
  onRowsTextChange: (nextRowsText: string) => void;
  theme?: 'emerald' | 'blue' | undefined;
}

/**
 * Shared EditableComparisonTable (`@numu/ui`)
 * ─────────────────────────────────────────────────────────────────────────────
 * Interactive visual table grid editor used inside Admin Studios (`SystemDesignPanel`
 * and `DevelopmentPanel`) to edit pipe-delimited cheat-sheet & trade-off matrices
 * with a live student-facing preview.
 */
export function EditableComparisonTable({
  headersText,
  rowsText,
  onRowsTextChange,
  theme = 'emerald',
}: EditableComparisonTableProps) {
  const headers = headersText
    .split('|')
    .map((h) => h.trim())
    .filter(Boolean);

  const rows = rowsText
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((line) => line.split('|').map((c) => c.trim()));

  if (headers.length === 0) return null;

  const isBlue = theme === 'blue';

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className={`${isBlue ? 'bg-[#185adb]' : 'bg-[#0b5c39]'} text-white font-extrabold`}>
            {headers.map((h, hi) => (
              <th
                key={hi}
                className={`px-3 py-2.5 ${
                  isBlue
                    ? 'text-center border-r border-blue-500'
                    : 'text-left border-r border-emerald-800'
                } last:border-r-0`}
              >
                {h}
              </th>
            ))}
            <th className="w-10 px-2 py-2.5 text-center">Del</th>
          </tr>
        </thead>
        <tbody className={`divide-y divide-slate-200 ${isBlue ? 'bg-[#f4f8ff]' : 'bg-white'}`}>
          {rows.map((row, ri) => (
            <tr key={ri} className={isBlue ? 'hover:bg-blue-50/70' : 'hover:bg-slate-50/70'}>
              {headers.map((_, ci) => (
                <td key={ci} className="p-1.5 border-r border-slate-200/70">
                  <input
                    type="text"
                    value={row[ci] ?? ''}
                    onChange={(e) => {
                      const nextRows = rows.map((r, rIdx) => {
                        if (rIdx !== ri) return r;
                        const copy = [...r];
                        while (copy.length < headers.length) copy.push('');
                        copy[ci] = e.target.value;
                        return copy;
                      });
                      onRowsTextChange(nextRows.map((r) => r.join(' | ')).join('\n'));
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border border-transparent focus:bg-white focus:outline-none text-xs ${
                      isBlue
                        ? `hover:border-blue-200 focus:border-[#185adb] text-center ${
                            ci === 0 || ci === 2
                              ? 'font-mono font-semibold text-slate-800'
                              : 'text-slate-600'
                          }`
                        : `hover:border-slate-200 focus:border-[#0b5c39] ${
                            ci === 0
                              ? 'font-bold text-slate-900 bg-slate-50/70'
                              : 'text-slate-700'
                          }`
                    }`}
                  />
                </td>
              ))}
              <td className="p-1.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    const nextRows = rows.filter((_, rIdx) => rIdx !== ri);
                    onRowsTextChange(nextRows.map((r) => r.join(' | ')).join('\n'));
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete row"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
