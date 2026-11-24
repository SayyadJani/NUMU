'use client';

import React from 'react';
import { Button } from '@/components/ui/primitives';

export function SystemAuditTab({
  auditReport,
  loadingAudit,
  onRefresh,
}: {
  auditReport: any | null;
  loadingAudit: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Phase 1 System Audit &amp; Source-of-Truth Verification Matrix
          </h3>
          <p className="text-[11px] text-slate-500">
            Zero historical records deleted • Verified against live PostgreSQL tables
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onRefresh} loading={loadingAudit}>
          Re-Verify Live DB
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/70 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
              <th className="py-2.5 px-3">Area</th>
              <th className="py-2.5 px-3">Existing Implementation Inspected</th>
              <th className="py-2.5 px-3">Problem Identified</th>
              <th className="py-2.5 px-3">Required Fix Applied</th>
              <th className="py-2.5 px-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(auditReport?.report || []).map((row: any) => (
              <tr key={row.area} className="hover:bg-slate-50/80 align-top">
                <td className="py-3 px-3 font-extrabold text-slate-900 whitespace-nowrap">
                  {row.area}
                </td>
                <td className="py-3 px-3 text-slate-600 leading-relaxed">
                  {row.existingImplementation}
                </td>
                <td className="py-3 px-3 text-rose-800 leading-relaxed">
                  {row.problemIdentified}
                </td>
                <td className="py-3 px-3 text-emerald-900 font-medium leading-relaxed">
                  {row.requiredFixApplied}
                </td>
                <td className="py-3 px-3">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
