'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  RotateCcw,
  RefreshCcw,
  UserCheck,
  AlertTriangle,
  Copy,
  Clock,
  Bell,
  Loader2,
  UserX,
  CheckCircle2,
} from 'lucide-react';
import {
  adminApi,
  type AdminTestItem,
  type TestReassignMode,
  type TestStudentLookupItem,
} from '@/lib/api';
import { Modal, Button, FormField, Input, Select, Toggle } from '@/components/ui/primitives';

interface Props {
  open: boolean;
  onClose: () => void;
  tests: AdminTestItem[];
  initialTestId?: string | undefined;
  initialQuery?: string | undefined;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onReassigned?: ((testId: string) => void | Promise<void>) | undefined;
}

type AttemptInfo = NonNullable<TestStudentLookupItem['attempt']>;

function describeAttempt(a: AttemptInfo | null): { label: string; tone: string; hint: string } {
  if (!a) {
    return {
      label: 'Not started / missed window',
      tone: 'bg-slate-100 text-slate-700 border-slate-200',
      hint: 'A new attempt will be created for this student.',
    };
  }
  if (a.autoSubmitted) {
    return {
      label: `Auto-submitted • ${a.tabSwitchCount} tab switches`,
      tone: 'bg-rose-50 text-rose-700 border-rose-200',
      hint: a.terminationReason || 'Ended by proctoring (tab switch / fullscreen exit).',
    };
  }
  const expired =
    a.status === 'EXPIRED' ||
    (a.status === 'IN_PROGRESS' && a.expiresAt && new Date(a.expiresAt).getTime() < Date.now());
  if (expired) {
    return {
      label: 'Time expired',
      tone: 'bg-amber-50 text-amber-800 border-amber-200',
      hint: 'The timer ran out before the student submitted.',
    };
  }
  if (a.status === 'IN_PROGRESS') {
    return {
      label: 'In progress',
      tone: 'bg-sky-50 text-sky-700 border-sky-200',
      hint: 'Student currently has an active attempt. Reassigning extends their timer.',
    };
  }
  return {
    label: `Submitted • ${a.score} pts (${Math.round(a.percentage)}%)`,
    tone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    hint: 'Test already finalized.',
  };
}

export function ReassignStudentTestModal({
  open,
  onClose,
  tests,
  initialTestId,
  initialQuery,
  onNotify,
  onReassigned,
}: Props) {
  const [testId, setTestId] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TestStudentLookupItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<TestStudentLookupItem | null>(null);
  const [mode, setMode] = useState<TestReassignMode>('RESUME');
  const [minutes, setMinutes] = useState(60);
  const [notify, setNotify] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const reqId = useRef(0);

  const test = useMemo(() => tests.find((t) => t.id === testId) || null, [tests, testId]);

  // Reset state whenever the modal opens
  useEffect(() => {
    if (!open) return;
    const firstId = initialTestId || tests[0]?.id || '';
    setTestId(firstId);
    setQuery(initialQuery || '');
    setResults([]);
    setSelected(null);
    setMode('RESUME');
    setNotify(true);
    setLastResult(null);
    setSearchError(null);
    setMinutes(tests.find((t) => t.id === firstId)?.durationMinutes || 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTestId, initialQuery]);

  useEffect(() => {
    if (test) setMinutes(test.durationMinutes || 60);
  }, [test]);

  // Debounced live search by User ID / email / username / name
  useEffect(() => {
    if (!open || !testId) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }
    const id = ++reqId.current;
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const res = await adminApi.lookupStudentForTest(testId, q);
        if (id !== reqId.current) return;
        setResults(res.students || []);
        setSearchError(null);
        setSelected((prev) => {
          if (prev) {
            const refreshed = res.students.find((s) => s.id === prev.id);
            if (refreshed) return refreshed;
          }
          // Auto-select exact User ID / email match
          const exact = res.students.find(
            (s) => s.id === q || s.email.toLowerCase() === q.toLowerCase(),
          );
          return exact || (res.students.length === 1 ? res.students[0]! : null);
        });
      } catch (err: any) {
        if (id !== reqId.current) return;
        setResults([]);
        setSearchError(err?.message || 'Student lookup failed');
      } finally {
        if (id === reqId.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(handle);
  }, [query, testId, open]);

  // If the student never started, "resume" makes no sense — it's always a fresh attempt
  const effectiveMode: TestReassignMode = selected && !selected.attempt ? 'FRESH_RESET' : mode;

  const handleSubmit = async () => {
    if (!testId) {
      onNotify('Select a test first', 'error');
      return;
    }
    const raw = query.trim();
    if (!selected && !raw) {
      onNotify('Search a student by User ID or email', 'error');
      return;
    }
    try {
      setSubmitting(true);
      const res = await adminApi.reassignTestByStudent(testId, {
        ...(selected ? { userId: selected.id } : { identifier: raw }),
        extraMinutes: minutes,
        mode: effectiveMode,
        notifyStudent: notify,
      });
      onNotify(res.message || 'Test reassigned');
      setLastResult(res.message);
      // Refresh the student's status in the list
      try {
        const refreshed = await adminApi.lookupStudentForTest(testId, selected?.id || raw);
        setResults(refreshed.students || []);
        const match = refreshed.students.find((s) => s.id === res.student.id);
        if (match) setSelected(match);
      } catch {
        /* ignore */
      }
      await onReassigned?.(testId);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to reassign test', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const presets = [15, 30, 60, test?.durationMinutes || 90].filter(
    (v, i, arr) => arr.indexOf(v) === i,
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reassign Test to Student"
      subtitle="Search by User ID or email — unlock an accidentally ended attempt or give a fresh retake"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr] gap-3">
          <FormField label="Test" required>
            <Select
              value={testId}
              onChange={(e) => {
                setTestId(e.target.value);
                setSelected(null);
                setLastResult(null);
              }}
            >
              {tests.length === 0 && <option value="">No tests available</option>}
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.weekNumber ? `Week ${t.weekNumber}: ` : ''}
                  {t.title} ({t.status})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Student User ID or Email" hint="Also matches username or name" required>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                autoFocus
                value={query}
                placeholder="e.g. clx8k2…  or  student@college.edu"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLastResult(null);
                }}
                className="pl-8"
              />
              {searching && (
                <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>
          </FormField>
        </div>

        {/* Results */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 max-h-64 overflow-y-auto divide-y divide-slate-200/80">
          {query.trim().length < 2 ? (
            <div className="p-4 text-xs text-slate-500">Type at least 2 characters of the User ID or email to search.</div>
          ) : searchError ? (
            <div className="p-4 text-xs text-rose-600 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> {searchError}
            </div>
          ) : !searching && results.length === 0 ? (
            <div className="p-4 text-xs text-slate-500 flex items-center gap-2">
              <UserX className="w-4 h-4 text-slate-400" /> No student matches “{query.trim()}”. You can still try
              reassigning using this exact User ID / email.
            </div>
          ) : (
            results.map((s) => {
              const info = describeAttempt(s.attempt);
              const isSel = selected?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelected(s)}
                  className={`w-full text-left p-3 flex items-start gap-3 transition-colors ${
                    isSel ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-300' : 'hover:bg-white'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 ${
                      isSel ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{s.name || s.username || 'Student'}</span>
                      {s.role !== 'STUDENT' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {s.role}
                        </span>
                      )}
                      {!s.isActive && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">Inactive</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{s.email}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] font-mono text-slate-600 bg-white border border-slate-200 rounded px-1.5 py-0.5">
                        ID: {s.id}
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        title="Copy User ID"
                        onClick={(e) => {
                          e.stopPropagation();
                          void navigator.clipboard?.writeText(s.id);
                          onNotify('User ID copied');
                        }}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 max-w-[45%]">
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${info.tone}`}>
                      {info.label}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-1 line-clamp-2">{info.hint}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Mode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              {
                key: 'RESUME' as const,
                icon: RotateCcw,
                title: 'Unlock & Resume',
                desc: 'Keeps saved code & MCQ answers, resets tab-switch strikes to 0. Best for accidental tab change or early end.',
              },
              {
                key: 'FRESH_RESET' as const,
                icon: RefreshCcw,
                title: 'Fresh Retake',
                desc: 'Clears previous answers, score and violations. Student starts the same test from scratch.',
              },
            ]
          ).map((opt) => {
            const disabled = opt.key === 'RESUME' && !!selected && !selected.attempt;
            const active = effectiveMode === opt.key;
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={disabled}
                onClick={() => setMode(opt.key)}
                className={`text-left p-3 rounded-2xl border transition-all ${
                  active
                    ? 'border-emerald-400 bg-emerald-50 ring-1 ring-emerald-300'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                  {opt.title}
                  {opt.key === 'RESUME' && (
                    <span className="text-[9px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      Recommended
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {disabled ? 'Student has no attempt yet — a fresh attempt will be created.' : opt.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Time & notify */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          <FormField label="Time granted (minutes)" hint="Counted from now — works even after the test window has ended">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="number"
                  min={5}
                  max={600}
                  value={minutes}
                  onChange={(e) => setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))}
                  className="pl-8"
                />
              </div>
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMinutes(p)}
                  className={`text-[11px] font-bold px-2 py-1.5 rounded-lg border ${
                    minutes === p ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {p === test?.durationMinutes ? `Full ${p}m` : `${p}m`}
                </button>
              ))}
            </div>
          </FormField>
          <div className="pt-5">
            <Toggle
              checked={notify}
              onChange={setNotify}
              label="Notify student in-app"
              description="Sends a notification with a direct link to the test"
            />
          </div>
        </div>

        {lastResult && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{lastResult}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            {notify && <Bell className="w-3 h-3" />}
            {selected
              ? `Reassigning to ${selected.name || selected.email}`
              : query.trim()
                ? `Will match exact ID / email “${query.trim()}”`
                : 'No student selected'}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              Close
            </Button>
            <Button
              type="button"
              variant="primary"
              icon={UserCheck}
              loading={submitting}
              disabled={!testId || (!selected && query.trim().length < 2)}
              onClick={handleSubmit}
            >
              {effectiveMode === 'RESUME' ? 'Unlock & Reassign' : 'Reassign Fresh Attempt'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
