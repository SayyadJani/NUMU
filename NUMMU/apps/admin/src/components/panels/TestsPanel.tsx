'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Users,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  ShieldCheck,
  EyeOff,
  Maximize2,
  RotateCcw,
  Code2,
  Search,
  AlertTriangle,
  Copy,
  Download,
  ClipboardX,
  Play,
  Calendar,
  ExternalLink,
  Calculator,
  Sparkles,
  ListChecks,
  UserCheck,
} from 'lucide-react';
import { ReassignStudentTestModal } from './tests/ReassignStudentTestModal';
import { TestDetailsFullPageView } from './tests/TestDetailsFullPageView';
import {
  adminApi,
  downloadCsv,
  type AdminTestItem,
  type ProblemItem,
  type ContentStatus,
  type McqQuestionItem,
} from '@/lib/api';
import {
  PageHeader,
  StatCard,
  FilterBar,
  DataTable,
  Modal,
  ConfirmModal,
  Button,
  FormField,
  Input,
  Select,
  Textarea,
  Toggle,
  StatusBadge,
  type ColumnDef,
} from '@/components/ui/primitives';

interface ArrangedQuestion {
  problemId: string;
  slug: string;
  title: string;
  difficulty: string;
  marks: number;
}

interface TestFormState {
  id?: string;
  title: string;
  slug: string;
  weekNumber: string;
  durationMinutes: number;
  passPercentage: number;
  totalMarks: number;
  status: ContentStatus;
  mode: 'LIVE' | 'TRAINER_PREVIEW';
  scheduleEnabled: boolean;
  startTime: string;
  endTime: string;
  maxTabSwitches: number;
  requireFullscreen: boolean;
  disableCopyPaste: boolean;
  description: string;
  instructions: string;
  testType: 'CODING' | 'MCQ' | 'HYBRID';
  questions: ArrangedQuestion[];
  mcqQuestions: McqQuestionItem[];
}

const emptyTestForm = (): TestFormState => ({
  title: '',
  slug: '',
  weekNumber: '1',
  durationMinutes: 90,
  passPercentage: 60,
  totalMarks: 100,
  status: 'PUBLISHED',
  mode: 'LIVE',
  scheduleEnabled: false,
  startTime: '',
  endTime: '',
  maxTabSwitches: 3,
  requireFullscreen: true,
  disableCopyPaste: true,
  description: 'End-to-end proctored weekly DSA coding assessment.',
  instructions:
    '1. Full-screen mode is mandatory throughout the assessment.\n2. Switching tabs more than 3 times will automatically terminate and submit your test.\n3. Both sample and hidden test cases determine your final score.',
  testType: 'CODING',
  questions: [],
  mcqQuestions: [],
});

export function TestsPanel({ onNotify }: { onNotify: (msg: string, type?: 'success' | 'error') => void }) {
  const [tests, setTests] = useState<AdminTestItem[]>([]);
  const [allProblems, setAllProblems] = useState<ProblemItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Test Composer & Format Arranger Modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [form, setForm] = useState<TestFormState>(() => emptyTestForm());
  const [defaultQuestionMarks, setDefaultQuestionMarks] = useState<number>(20);
  const [bankSearch, setBankSearch] = useState('');
  const [pickerSource, setPickerSource] = useState<'practice' | 'test'>('practice');
  const [saving, setSaving] = useState(false);

  // Attempts & Proctoring Inspector Modal
  const [attemptsTest, setAttemptsTest] = useState<AdminTestItem | null>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [selectedAttemptAnswers, setSelectedAttemptAnswers] = useState<any | null>(null);

  // Reassign Modal State
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<any | null>(null);
  const [reassignMinutes, setReassignMinutes] = useState<number>(90);
  const [reassigning, setReassigning] = useState(false);

  // Reassign by User ID / email
  const [studentReassignOpen, setStudentReassignOpen] = useState(false);
  const [studentReassignTestId, setStudentReassignTestId] = useState<string | undefined>(undefined);
  const [studentReassignQuery, setStudentReassignQuery] = useState<string | undefined>(undefined);
  const [attemptSearch, setAttemptSearch] = useState('');
  const [detailsTest, setDetailsTest] = useState<AdminTestItem | null>(null);
  const [detailsRefresh, setDetailsRefresh] = useState(0);

  const openStudentReassign = (testId?: string | undefined, query?: string | undefined) => {
    setStudentReassignTestId(testId);
    setStudentReassignQuery(query);
    setStudentReassignOpen(true);
  };

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminTestItem | null>(null);

  const loadTests = useCallback(async () => {
    try {
      setLoading(true);
      const list = await adminApi.listTests();
      const arr = Array.isArray(list) ? list : [];
      setTests(arr);
      setDetailsTest((prev) => (prev ? arr.find((t) => t.id === prev.id) || prev : null));
    } catch (err: any) {
      onNotify(err.message || 'Failed to load tests', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  const loadProblemBank = useCallback(async () => {
    try {
      const res = await adminApi.listProblems({ page: 1, limit: 100 });
      setAllProblems(res.items || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadTests();
    void loadProblemBank();
  }, [loadTests, loadProblemBank]);

  const openCreateModal = () => {
    setForm(emptyTestForm());
    setDefaultQuestionMarks(20);
    setBankSearch('');
    setComposerOpen(true);
  };

  const openEditModal = (t: AdminTestItem) => {
    const toLocalDatetime = (iso?: string | null) => {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const hasSchedule = Boolean(t.startTime || t.endTime);

    setForm({
      id: t.id,
      title: t.title,
      slug: t.slug,
      weekNumber: t.weekNumber ? String(t.weekNumber) : '',
      durationMinutes: t.durationMinutes || 90,
      passPercentage: t.passPercentage || 60,
      totalMarks: t.totalMarks || 100,
      status: t.status,
      mode: 'LIVE',
      scheduleEnabled: hasSchedule,
      startTime: toLocalDatetime(t.startTime),
      endTime: toLocalDatetime(t.endTime),
      maxTabSwitches: t.maxTabSwitches ?? 3,
      requireFullscreen: t.requireFullscreen ?? true,
      disableCopyPaste: t.disableCopyPaste ?? true,
      description: t.description || '',
      instructions: t.instructions || '',
      testType: (t.testType as 'CODING' | 'MCQ' | 'HYBRID') || (t.mcqQuestions?.length ? (t.questions?.length ? 'HYBRID' : 'MCQ') : 'CODING'),
      questions: (t.questions || []).map((q) => ({
        problemId: q.problem.id,
        slug: q.problem.slug,
        title: q.problem.title,
        difficulty: q.problem.difficulty,
        marks: q.marks,
      })),
      mcqQuestions: Array.isArray(t.mcqQuestions) ? t.mcqQuestions.map((m) => ({
        id: m.id,
        prompt: m.prompt,
        options: Array.isArray(m.options) && m.options.length >= 2 ? [...m.options] : ['', '', '', ''],
        correctIndex: typeof m.correctIndex === 'number' ? m.correctIndex : 0,
        marks: typeof m.marks === 'number' ? m.marks : 5,
        explanation: m.explanation || '',
        topic: m.topic || '',
      })) : [],
    });
    setDefaultQuestionMarks(20);
    setBankSearch('');
    setComposerOpen(true);
  };

  const addQuestionToTest = (prob: ProblemItem) => {
    if (form.questions.some((q) => q.problemId === prob.id)) return;
    setForm((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          problemId: prob.id,
          slug: prob.slug,
          title: prob.title,
          difficulty: prob.difficulty,
          marks: defaultQuestionMarks,
        },
      ],
    }));
  };

  const applyDefaultMarksToAll = () => {
    if (form.questions.length === 0) {
      onNotify('Add questions to the paper first to apply default marks', 'error');
      return;
    }
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => ({ ...q, marks: defaultQuestionMarks })),
    }));
    onNotify(`Applied default ${defaultQuestionMarks} marks to all ${form.questions.length} questions`);
  };

  const distributeTotalMarksEvenly = () => {
    if (form.questions.length === 0) {
      onNotify('Add questions to the paper first to distribute marks', 'error');
      return;
    }
    const count = form.questions.length;
    const target = form.totalMarks || 100;
    const base = Math.floor(target / count);
    const remainder = target % count;

    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, idx) => ({
        ...q,
        marks: idx === count - 1 ? base + remainder : base,
      })),
    }));
    onNotify(`Distributed ${target} total marks evenly across ${count} questions`);
  };

  const removeQuestionFromTest = (problemId: string) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.problemId !== problemId),
    }));
  };

  const addMcqQuestion = () => {
    const newId = `mcq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setForm((prev) => ({
      ...prev,
      mcqQuestions: [
        ...prev.mcqQuestions,
        {
          id: newId,
          prompt: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          marks: 5,
          explanation: '',
          topic: '',
        },
      ],
    }));
  };

  const updateMcqQuestion = (idx: number, patch: Partial<McqQuestionItem>) => {
    setForm((prev) => ({
      ...prev,
      mcqQuestions: prev.mcqQuestions.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const updateMcqOption = (qIdx: number, optIdx: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      mcqQuestions: prev.mcqQuestions.map((m, i) => {
        if (i !== qIdx) return m;
        const nextOpts = [...m.options];
        nextOpts[optIdx] = value;
        return { ...m, options: nextOpts };
      }),
    }));
  };

  const removeMcqQuestion = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      mcqQuestions: prev.mcqQuestions.filter((_, i) => i !== idx),
    }));
  };

  const moveQuestion = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= form.questions.length) return;
    const next = [...form.questions];
    const temp = next[idx]!;
    next[idx] = next[targetIdx]!;
    next[targetIdx] = temp;
    setForm({ ...form, questions: next });
  };

  const codingMarks = form.testType === 'MCQ'
    ? 0
    : form.questions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
  const mcqMarks = form.testType === 'CODING'
    ? 0
    : form.mcqQuestions.reduce((acc, m) => acc + (Number(m.marks) || 0), 0);
  const totalArrangedMarks = codingMarks + mcqMarks;

  const handleSaveTest = async () => {
    if (!form.title.trim()) {
      onNotify('Test title is required', 'error');
      return;
    }
    const activeCoding = form.testType === 'MCQ' ? [] : form.questions;
    const activeMcqs = form.testType === 'CODING' ? [] : form.mcqQuestions;

    if (activeCoding.length === 0 && activeMcqs.length === 0) {
      onNotify('Assign at least one coding question or MCQ to the test paper', 'error');
      return;
    }

    for (let i = 0; i < activeMcqs.length; i++) {
      const m = activeMcqs[i];
      if (!m) continue;
      if (!m.prompt.trim()) {
        onNotify(`MCQ #${i + 1} is missing a question prompt`, 'error');
        return;
      }
      if (m.options.some((o) => !o.trim())) {
        onNotify(`MCQ #${i + 1} must have all options filled in`, 'error');
        return;
      }
    }

    const effectiveTestType: 'CODING' | 'MCQ' | 'HYBRID' =
      activeCoding.length > 0 && activeMcqs.length > 0
        ? 'HYBRID'
        : activeMcqs.length > 0
          ? 'MCQ'
          : 'CODING';

    const payload = {
      title: form.title.trim(),
      ...(form.slug.trim() && { slug: form.slug.trim() }),
      ...(form.weekNumber && { weekNumber: Number(form.weekNumber) }),
      durationMinutes: Number(form.durationMinutes) || 90,
      passPercentage: Number(form.passPercentage) || 60,
      totalMarks: form.totalMarks || Math.max(1, totalArrangedMarks),
      status: form.status,
      testType: effectiveTestType,
      startTime: form.scheduleEnabled && form.startTime ? new Date(form.startTime).toISOString() : null,
      endTime: form.scheduleEnabled && form.endTime ? new Date(form.endTime).toISOString() : null,
      maxTabSwitches: Number(form.maxTabSwitches) || 3,
      requireFullscreen: form.requireFullscreen,
      disableCopyPaste: form.disableCopyPaste,
      description: form.description.trim() || undefined,
      instructions: form.instructions.trim() || undefined,
      questions: activeCoding.map((q, idx) => ({
        problemIdOrSlug: q.problemId,
        marks: Number(q.marks) || 20,
        orderIndex: idx + 1,
      })),
      mcqQuestions: activeMcqs.map((m, idx) => ({
        id: m.id || `mcq-${idx + 1}`,
        prompt: m.prompt.trim(),
        options: m.options.map((o) => o.trim()),
        correctIndex: Number(m.correctIndex) || 0,
        marks: Number(m.marks) || 5,
        explanation: m.explanation?.trim() || undefined,
        topic: m.topic?.trim() || undefined,
      })),
    };

    try {
      setSaving(true);
      if (form.id) {
        await adminApi.updateTest(form.id, payload);
        onNotify(`Test "${form.title}" format & settings updated`);
      } else {
        await adminApi.createTest(payload);
        onNotify(`Test "${form.title}" created & arranged`);
      }
      setComposerOpen(false);
      await loadTests();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save test', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateTest = async (test: AdminTestItem) => {
    try {
      await adminApi.duplicateTest(test.id);
      onNotify(`Duplicated "${test.title}" as a new DRAFT test`);
      await loadTests();
    } catch (err: any) {
      onNotify(err.message || 'Failed to duplicate test', 'error');
    }
  };

  const handleExportTestsCsv = () => {
    downloadCsv(
      'numu-assessments.csv',
      filteredTests.map((t) => ({
        id: t.id,
        title: t.title,
        slug: t.slug,
        weekNumber: t.weekNumber ?? '',
        status: t.status,
        questionsCount: t.questions?.length ?? 0,
        totalMarks: t.totalMarks,
        durationMinutes: t.durationMinutes,
        passPercentage: `${t.passPercentage}%`,
        requireFullscreen: t.requireFullscreen,
        disableCopyPaste: t.disableCopyPaste ?? true,
        maxTabSwitches: t.maxTabSwitches ?? 3,
        totalAttempts: t.totalAttempts,
        completedAttempts: t.completedAttempts,
        passRate: `${t.passRate}%`,
        autoSubmittedCount: t.autoSubmittedCount,
      })),
    );
  };

  const handleExportAttemptsCsv = () => {
    if (!attemptsTest) return;
    downloadCsv(
      `numu-${attemptsTest.slug}-attempts.csv`,
      attempts.map((a) => ({
        attemptId: a.id,
        studentName: a.user?.name || '',
        studentEmail: a.user?.email || '',
        status: a.status,
        score: a.score,
        totalMarks: attemptsTest.totalMarks,
        percentage: `${a.percentage}%`,
        isPassed: a.isPassed,
        tabSwitchCount: a.tabSwitchCount ?? 0,
        autoSubmitted: a.autoSubmitted ?? false,
        terminationReason: a.terminationReason || '',
        startedAt: a.startedAt || '',
        submittedAt: a.submittedAt || '',
      })),
    );
  };

  const openAttemptsInspector = async (test: AdminTestItem) => {
    setAttemptsTest(test);
    setSelectedAttemptAnswers(null);
    setAttemptSearch('');
    try {
      setLoadingAttempts(true);
      const list = await adminApi.getTestAttempts(test.id);
      setAttempts(Array.isArray(list) ? list : []);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load student attempts', 'error');
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleResetAttempt = async (attemptId: string) => {
    if (!attemptsTest) return;
    try {
      await adminApi.resetTestAttempt(attemptsTest.id, attemptId);
      onNotify('Student attempt reset — student can now retake the test');
      const list = await adminApi.getTestAttempts(attemptsTest.id);
      setAttempts(Array.isArray(list) ? list : []);
      await loadTests();
    } catch (err: any) {
      onNotify(err.message || 'Failed to reset attempt', 'error');
    }
  };

  const openReassignDialog = (attempt: any) => {
    setReassignTarget(attempt);
    setReassignMinutes(attemptsTest?.durationMinutes || 90);
    setReassignModalOpen(true);
  };

  const handleConfirmReassign = async () => {
    if (!attemptsTest || !reassignTarget) return;
    try {
      setReassigning(true);
      const res = await adminApi.reassignTestAttempt(attemptsTest.id, reassignTarget.id, {
        extraMinutes: reassignMinutes,
      });
      onNotify(res.message || 'Test successfully reassigned');
      setReassignModalOpen(false);
      setReassignTarget(null);
      const list = await adminApi.getTestAttempts(attemptsTest.id);
      setAttempts(Array.isArray(list) ? list : []);
      await loadTests();
    } catch (err: any) {
      onNotify(err.message || 'Failed to reassign test', 'error');
    } finally {
      setReassigning(false);
    }
  };

  const handleConfirmDeleteTest = async () => {
    if (!deleteTarget) return;
    try {
      setSaving(true);
      await adminApi.deleteTest(deleteTarget.id);
      onNotify(`Test "${deleteTarget.title}" deleted`);
      setDeleteTarget(null);
      await loadTests();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete test', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredTests = tests.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q);
    }
    return true;
  });

  const matchingProblems = allProblems.filter((p) => {
    if (!bankSearch.trim()) return true;
    const q = bankSearch.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.testTag || '').toLowerCase().includes(q)
    );
  });
  const practiceBankProblems = matchingProblems.filter((p) => !p.isTestOnly);
  const testUploadedProblems = matchingProblems.filter((p) => Boolean(p.isTestOnly));
  const availableProblems = pickerSource === 'test' ? testUploadedProblems : practiceBankProblems;

  const columns: ColumnDef<AdminTestItem>[] = [
    {
      key: 'title',
      header: 'Assessment',
      render: (row) => (
        <div className="max-w-[270px]">
          <button
            type="button"
            onClick={() => setDetailsTest(row)}
            className="font-extrabold text-slate-900 hover:text-[#0b5c39] hover:underline text-left leading-snug cursor-pointer"
            title="Click to open full-page live test monitor, proctoring details & reassign"
          >
            {row.weekNumber ? (
              <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-emerald-50 text-[#0b5c39] border border-emerald-200 text-[10px] font-black uppercase align-middle">
                W{row.weekNumber}
              </span>
            ) : null}
            <span className="align-middle">{row.title}</span>
          </button>
          <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">/{row.slug}</div>
          {(row.startTime || row.endTime) && (
            <div className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50/80 px-2 py-0.5 rounded-md border border-emerald-200/80">
              <Calendar className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                {row.startTime
                  ? new Date(row.startTime).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Immediate'}
                {' → '}
                {row.endTime
                  ? new Date(row.endTime).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Open'}
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Format & Proctoring',
      render: (row) => (
        <div className="space-y-1.5">
          <div>
            <div className="font-bold text-slate-800">
              {row.totalQuestions || row.questions?.length || 0} Questions • {row.totalMarks} Marks
            </div>
            <div className="text-[11px] text-slate-500">
              {row.durationMinutes} mins • {row.passPercentage}% pass mark
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {row.requireFullscreen && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                <Maximize2 className="w-2.5 h-2.5" />
                Fullscreen
              </span>
            )}
            {(row.disableCopyPaste ?? true) && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-bold">
                <ClipboardX className="w-2.5 h-2.5" />
                No Copy
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
              <EyeOff className="w-2.5 h-2.5" />
              Max {row.maxTabSwitches ?? 3} Tabs
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'attempts',
      header: 'Live Student Progress',
      render: (row) => {
        const ongoing =
          row.ongoingAttempts ??
          Math.max(0, (row.totalAttempts || 0) - (row.completedAttempts || 0) - (row.autoSubmittedCount || 0));
        return (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                  ongoing > 0
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${ongoing > 0 ? 'bg-sky-500 animate-pulse' : 'bg-slate-400'}`} />
                {ongoing} Writing Now
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                {row.completedAttempts} Completed ({row.passRate}% Pass)
              </span>
            </div>
            {row.autoSubmittedCount > 0 ? (
              <div className="text-[11px] font-bold text-rose-600">
                {row.autoSubmittedCount} Auto-submitted (Tab violation)
              </div>
            ) : (
              <div className="text-[11px] text-slate-400">
                {row.totalAttempts} total attempt{row.totalAttempts === 1 ? '' : 's'} • Avg score {row.averageScore || 0} pts
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge value={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
          <Button
            variant="primary"
            size="sm"
            icon={Users}
            onClick={() => setDetailsTest(row)}
            title="Open full-page live monitor, proctoring details, and student reassignment"
          >
            Open ({row.totalAttempts})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={UserCheck}
            onClick={() => openStudentReassign(row.id)}
            title="Reassign this test to a student by User ID or email"
            className="text-amber-700 hover:bg-amber-50 border-amber-200"
          >
            Reassign
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Edit3}
            onClick={() => openEditModal(row)}
            title="Arrange or edit test format & questions"
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={Play}
            onClick={() =>
              window.open(`http://localhost:3000/dashboard/tests?test=${row.slug || row.id}&mode=preview`, '_blank')
            }
            title="Trainer Sandbox Test Run: Preview this assessment live in student app"
            className="text-emerald-700 hover:bg-emerald-50"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={Copy}
            onClick={() => handleDuplicateTest(row)}
            title="Duplicate test format & questions"
            className="text-slate-600 hover:bg-slate-100"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteTarget(row)}
            title="Delete test"
            className="text-rose-600 hover:bg-rose-50"
          />
        </div>
      ),
    },
  ];

  const publishedTestsCount = tests.filter((t) => t.status === 'PUBLISHED').length;
  const totalAttemptsSum = tests.reduce((acc, t) => acc + (t.totalAttempts || 0), 0);
  const autoSubmitsSum = tests.reduce((acc, t) => acc + (t.autoSubmittedCount || 0), 0);
  const avgPassRate =
    tests.length > 0
      ? Math.round(tests.reduce((acc, t) => acc + (t.passRate || 0), 0) / tests.length)
      : 0;

  return (
    <div className="space-y-5">
      {detailsTest ? (
        <TestDetailsFullPageView
          test={detailsTest}
          onBack={() => setDetailsTest(null)}
          onNotify={onNotify}
          onOpenReassign={(testId, query) => openStudentReassign(testId, query)}
          onEditTest={(t) => openEditModal(t)}
          onDuplicateTest={(t) => void handleDuplicateTest(t)}
          onChanged={loadTests}
          refreshSignal={detailsRefresh}
        />
      ) : (
        <>
          <PageHeader
            badge="Proctored Exam Engine"
            icon={ShieldCheck}
            title="Tests & Assessment Format Composer"
            subtitle="Click any test row to open its full-page live attempt monitor, proctoring timeline, and 1-click student reassignment"
            actions={
              <>
                <Button variant="secondary" icon={UserCheck} onClick={() => openStudentReassign()}>
                  Reassign to Student
                </Button>
                <Button variant="secondary" icon={Download} onClick={handleExportTestsCsv}>
                  Export CSV
                </Button>
                <Button icon={Plus} onClick={openCreateModal}>
                  Create &amp; Arrange Test
                </Button>
              </>
            }
          />

          {/* Proctoring & Assessment KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Published Assessments"
              value={`${publishedTestsCount} / ${tests.length}`}
              sublabel="Active weekly DSA tests"
              icon={ShieldCheck}
              tone="emerald"
            />
            <StatCard
              label="Student Attempts"
              value={totalAttemptsSum}
              sublabel="Proctored exam sessions"
              icon={Users}
              tone="blue"
            />
            <StatCard
              label="Average Pass Rate"
              value={`${avgPassRate}%`}
              sublabel="Across published papers"
              icon={CheckCircle2}
              tone="purple"
            />
            <StatCard
              label="Auto-Submit Violations"
              value={autoSubmitsSum}
              sublabel="Reassignable in 1 click"
              icon={AlertTriangle}
              tone="rose"
            />
          </div>

          <FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search tests by title or slug..."
            onRefresh={loadTests}
          >
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
            >
              <option value="">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
          </FilterBar>

          <DataTable
            columns={columns}
            rows={filteredTests}
            rowKey={(r) => r.id}
            loading={loading}
            onRowClick={(row) => setDetailsTest(row)}
            emptyMessage="No tests created yet. Click 'Create & Arrange Test' to build one."
          />
        </>
      )}

      {/* ── Create / Arrange Test Format Modal ── */}
      <Modal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title={form.id ? `Arrange & Edit Test: ${form.title}` : 'Create & Arrange New Assessment'}
        subtitle="Select questions from the Problem Bank, reorder them, assign marks, and configure proctoring thresholds"
        maxWidth="max-w-5xl"
        footer={
          <>
            <div className="mr-auto text-xs text-slate-600">
              Selected: <strong>{form.questions.length} Questions</strong> • Arranged:{' '}
              <strong className="text-emerald-700">{totalArrangedMarks} pts</strong> • Target:{' '}
              <strong className="text-slate-900">{form.totalMarks} pts</strong>
            </div>
            {form.id && (
              <Button
                variant="secondary"
                icon={UserCheck}
                onClick={() => openStudentReassign(form.id)}
                title="Reassign this same test to a student by User ID or email"
                className="text-amber-700 border-amber-200 hover:bg-amber-50"
              >
                Reassign to Student
              </Button>
            )}
            <Button variant="secondary" onClick={() => setComposerOpen(false)}>
              Cancel
            </Button>
            <Button icon={CheckCircle2} loading={saving} onClick={handleSaveTest}>
              {form.id ? 'Save Test Format' : 'Create & Publish Test'}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Top Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <FormField label="Test Title" required className="sm:col-span-2">
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Weekly DSA Test - 13"
              />
            </FormField>

            <FormField label="Slug" hint="Auto if empty">
              <Input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="weekly-dsa-13"
              />
            </FormField>

            <FormField label="Status">
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })}
              >
                <option value="PUBLISHED">PUBLISHED (Live)</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Week #">
              <Input
                type="number"
                min={1}
                value={form.weekNumber}
                onChange={(e) => setForm({ ...form, weekNumber: e.target.value })}
              />
            </FormField>

            <FormField label="Duration (Minutes)" required>
              <Input
                type="number"
                min={5}
                max={360}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
              />
            </FormField>

            <FormField label="Pass Percentage (%)" required>
              <Input
                type="number"
                min={1}
                max={100}
                value={form.passPercentage}
                onChange={(e) => setForm({ ...form, passPercentage: Number(e.target.value) })}
              />
            </FormField>

            <FormField label="Max Tab Switches" hint="> limit auto-submits">
              <Input
                type="number"
                min={1}
                max={20}
                value={form.maxTabSwitches}
                onChange={(e) => setForm({ ...form, maxTabSwitches: Number(e.target.value) })}
              />
            </FormField>
          </div>

          {/* Proctoring Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Toggle
              checked={form.requireFullscreen}
              onChange={(val) => setForm({ ...form, requireFullscreen: val })}
              label="Enforce Full-Screen Mode & Proctoring Lock"
              description={`Mandatory full-screen mode. > ${form.maxTabSwitches} tab switches auto-submits.`}
            />
            <Toggle
              checked={form.disableCopyPaste}
              onChange={(val) => setForm({ ...form, disableCopyPaste: val })}
              label="Disable Copy & Paste in Test"
              description="Prevents copying problem text and pasting external code into the editor."
            />
          </div>

          {/* Assessment Mode & Live Scheduling */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-800">Assessment Execution Mode</span>
                <p className="text-[11px] text-slate-500">Choose between live student examination or trainer preview/testing sandbox</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mode: 'LIVE' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    form.mode === 'LIVE'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Live Student Mode
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, mode: 'TRAINER_PREVIEW' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    form.mode === 'TRAINER_PREVIEW'
                      ? 'bg-purple-700 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Trainer Sandbox / Test Mode
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/80">
              <Toggle
                checked={form.scheduleEnabled}
                onChange={(val) => setForm({ ...form, scheduleEnabled: val })}
                label="Schedule Live Availability Window (Date & Time)"
                description="When enabled, students can only attempt within this window. Otherwise live immediately upon publishing."
              />

              {form.scheduleEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-200/80">
                  <FormField label="Start Date & Time (Live From)" required>
                    <input
                      type="datetime-local"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </FormField>

                  <FormField label="End Date & Time (Live Until)" required>
                    <input
                      type="datetime-local"
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </FormField>
                </div>
              )}
            </div>
          </div>

          {/* Test Format Selector (Coding / Hybrid / MCQ) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-800">Test Paper Format</span>
              <p className="text-[11px] text-slate-500">
                Choose Coding only, MCQ only, or a Hybrid assessment combining both sections
              </p>
            </div>
            <div className="flex items-center gap-2">
              {([
                { value: 'CODING', label: 'Coding Only' },
                { value: 'HYBRID', label: 'Hybrid (Coding + MCQ)' },
                { value: 'MCQ', label: 'MCQ Only' },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, testType: opt.value })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    form.testType === opt.value
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Marking Toolbar (Default Marking & Overall Target) */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">Default Question Marks:</span>
              <Input
                type="number"
                min={1}
                value={defaultQuestionMarks}
                onChange={(e) => setDefaultQuestionMarks(Number(e.target.value))}
                className="w-16 py-1 px-2 text-center font-bold"
              />
              <Button size="sm" variant="secondary" onClick={applyDefaultMarksToAll}>
                Apply to All
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">Target Total Marks:</span>
              <Input
                type="number"
                min={1}
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })}
                className="w-20 py-1 px-2 text-center font-bold"
              />
              <Button size="sm" variant="secondary" icon={Calculator} onClick={distributeTotalMarksEvenly}>
                Distribute Evenly
              </Button>
            </div>

            <div>
              {totalArrangedMarks === form.totalMarks ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Exact Match: {totalArrangedMarks} / {form.totalMarks} pts
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Sum: {totalArrangedMarks} pts • Target: {form.totalMarks} pts ({form.totalMarks - totalArrangedMarks > 0 ? `${form.totalMarks - totalArrangedMarks} pts remaining` : `${totalArrangedMarks - form.totalMarks} pts surplus`})
                </span>
              )}
            </div>
          </div>

          {/* Interactive Dual-Pane Question Format Arranger */}
          {form.testType !== 'MCQ' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            {/* Left Pane: Question Bank Picker (Separate Practice Bank & Test-Uploaded Sections) */}
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 flex flex-col h-96">
              <div className="flex items-center gap-1.5 mb-2.5">
                <button
                  type="button"
                  onClick={() => setPickerSource('practice')}
                  className={`flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                    pickerSource === 'practice'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Available Practice ({practiceBankProblems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerSource('test')}
                  className={`flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                    pickerSource === 'test'
                      ? 'bg-purple-700 text-white border-purple-700 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Test Uploads ({testUploadedProblems.length})
                </button>
              </div>

              <div className="relative mb-2.5">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search by title, slug, week, or test name..."
                  className="pl-8 py-1.5"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {availableProblems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    {pickerSource === 'test'
                      ? 'No test-uploaded questions match your search. Upload via "Upload Test Question" in DSA Problem Bank.'
                      : 'No practice bank questions match your search.'}
                  </div>
                ) : (
                  availableProblems.map((prob) => {
                    const isAdded = form.questions.some((q) => q.problemId === prob.id);
                    return (
                      <div
                        key={prob.id}
                        className="p-2.5 rounded-xl bg-white border border-slate-200/90 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 truncate">{prob.title}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <StatusBadge value={prob.difficulty} />
                            {prob.testTag && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                                {prob.testTag}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 font-mono">
                              /{prob.slug} • {prob.testCasesCount ?? 0} cases
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={isAdded ? 'secondary' : 'primary'}
                          disabled={isAdded}
                          onClick={() => addQuestionToTest(prob)}
                        >
                          {isAdded ? 'Added' : '+ Add'}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Pane: Arranged Test Paper Order & Marks */}
            <div className="border border-emerald-200 rounded-2xl p-4 bg-emerald-50/20 flex flex-col h-80">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold text-slate-900">
                  Arranged Test Paper ({form.questions.length} Questions • {totalArrangedMarks} Marks)
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {form.questions.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 px-6">
                    Click &ldquo;+ Add&rdquo; on questions from the left bank to arrange the test format.
                  </div>
                ) : (
                  form.questions.map((q, idx) => (
                    <div
                      key={q.problemId}
                      className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-emerald-700 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                          Q{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{q.title}</div>
                          <StatusBadge value={q.difficulty} />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={1}
                            value={q.marks}
                            onChange={(e) => {
                              const next = [...form.questions];
                              next[idx] = { ...q, marks: Number(e.target.value) };
                              setForm({ ...form, questions: next });
                            }}
                            className="w-16 py-1 px-2 text-center font-bold"
                          />
                          <span className="text-[10px] text-slate-500">pts</span>
                        </div>

                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveQuestion(idx, -1)}
                          className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.questions.length - 1}
                          onClick={() => moveQuestion(idx, 1)}
                          className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeQuestionFromTest(q.problemId)}
                          className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          )}

          {/* MCQ Questions Builder (Hybrid / MCQ Only) */}
          {form.testType !== 'CODING' && (
            <div className="border border-indigo-200 rounded-2xl p-4 bg-indigo-50/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-indigo-700" />
                  <span className="text-xs font-extrabold text-slate-900">
                    MCQ Section ({form.mcqQuestions.length} Questions • {mcqMarks} Marks)
                  </span>
                </div>
                <Button type="button" size="sm" variant="primary" icon={Plus} onClick={addMcqQuestion}>
                  Add MCQ Question
                </Button>
              </div>

              {form.mcqQuestions.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-indigo-200 bg-white/70 text-xs text-slate-500">
                  No MCQ questions added yet. Click &quot;Add MCQ Question&quot; to author multiple-choice questions for this test.
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {form.mcqQuestions.map((mcq, qIdx) => (
                    <div
                      key={mcq.id || qIdx}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-indigo-700">
                          MCQ #{qIdx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <Input
                            value={mcq.topic || ''}
                            onChange={(e) => updateMcqQuestion(qIdx, { topic: e.target.value })}
                            placeholder="Topic (optional)"
                            className="w-36 py-1 px-2 text-xs"
                          />
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] font-bold text-slate-500">Marks:</span>
                            <Input
                              type="number"
                              min={1}
                              value={mcq.marks}
                              onChange={(e) => updateMcqQuestion(qIdx, { marks: Number(e.target.value) || 1 })}
                              className="w-16 py-1 px-2 text-center font-bold text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeMcqQuestion(qIdx)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Remove MCQ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <Textarea
                        rows={2}
                        value={mcq.prompt}
                        onChange={(e) => updateMcqQuestion(qIdx, { prompt: e.target.value })}
                        placeholder="Enter MCQ question prompt..."
                        className="text-xs"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {mcq.options.map((opt, oIdx) => {
                          const isCorrect = mcq.correctIndex === oIdx;
                          const letter = String.fromCharCode(65 + oIdx);
                          return (
                            <div
                              key={oIdx}
                              className={`flex items-center gap-2 p-1.5 rounded-xl border transition-colors ${
                                isCorrect
                                  ? 'border-emerald-400 bg-emerald-50/70'
                                  : 'border-slate-200 bg-slate-50/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => updateMcqQuestion(qIdx, { correctIndex: oIdx })}
                                className={`w-6 h-6 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                }`}
                                title={`Mark Option ${letter} as correct`}
                              >
                                {letter}
                              </button>
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => updateMcqOption(qIdx, oIdx, e.target.value)}
                                placeholder={`Option ${letter}`}
                                className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>

                      <Input
                        value={mcq.explanation || ''}
                        onChange={(e) => updateMcqQuestion(qIdx, { explanation: e.target.value })}
                        placeholder="Explanation shown after submission (optional)..."
                        className="text-xs py-1.5"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Short Description">
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </FormField>
            <FormField label="Candidate Instructions">
              <Textarea
                rows={2}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              />
            </FormField>
          </div>
        </div>
      </Modal>

      {/* ── Student Attempts & Proctoring Inspector Modal ── */}
      <Modal
        open={Boolean(attemptsTest)}
        onClose={() => setAttemptsTest(null)}
        title={`Student Attempts & Proctoring Log: ${attemptsTest?.title || ''}`}
        subtitle={`Max Allowed Tab Switches: ${attemptsTest?.maxTabSwitches ?? 3} • Fullscreen Required: ${
          attemptsTest?.requireFullscreen ? 'Yes' : 'No'
        }`}
        maxWidth="max-w-5xl"
      >
        {selectedAttemptAnswers ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Submitted Code Breakdown — {selectedAttemptAnswers.user?.name || selectedAttemptAnswers.user?.email}
                </h4>
                <p className="text-xs text-slate-500">
                  Score: {selectedAttemptAnswers.score}/{attemptsTest?.totalMarks} ({selectedAttemptAnswers.percentage}%) • Tab Switches:{' '}
                  {selectedAttemptAnswers.tabSwitchCount ?? 0}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setSelectedAttemptAnswers(null)}>
                Back to Attempts List
              </Button>
            </div>

            <div className="space-y-3">
              {(selectedAttemptAnswers.answers || []).map((ans: any, i: number) => (
                <div key={ans.id || i} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-slate-900">
                      {ans.problem?.title || `Question ${i + 1}`} ({ans.language})
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={ans.verdict || ans.status} />
                      <span className="font-bold text-emerald-800">
                        {ans.marksAwarded} pts ({ans.testsPassed}/{ans.totalTests} cases)
                      </span>
                    </div>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-56">
                    {ans.code || '// No code submitted'}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">
                Total Recorded Attempts: {attempts.length}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={attemptSearch}
                    onChange={(e) => setAttemptSearch(e.target.value)}
                    placeholder="Filter by User ID, email or name…"
                    className="pl-8 w-64"
                  />
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={UserCheck}
                  onClick={() => openStudentReassign(attemptsTest?.id, attemptSearch.trim() || undefined)}
                  title="Reassign this test to any student by User ID / email (even if they never started)"
                >
                  Reassign by ID / Email
                </Button>
                {attempts.length > 0 && (
                  <Button variant="secondary" size="sm" icon={Download} onClick={handleExportAttemptsCsv}>
                    Export Attempts CSV
                  </Button>
                )}
              </div>
            </div>
            <DataTable
              loading={loadingAttempts}
              rows={attempts.filter((a) => {
                const q = attemptSearch.trim().toLowerCase();
                if (!q) return true;
                return [a.user?.id, a.userId, a.user?.email, a.user?.name, a.user?.username]
                  .filter(Boolean)
                  .some((v: string) => String(v).toLowerCase().includes(q));
              })}
              rowKey={(a) => a.id}
              emptyMessage={
                attemptSearch.trim()
                  ? 'No attempt matches this User ID / email. Use "Reassign by ID / Email" to assign the test to this student.'
                  : 'No students have attempted this test yet.'
              }
              columns={[
              {
                key: 'student',
                header: 'Student',
                render: (a) => (
                  <div>
                    <div className="font-bold text-slate-900">{a.user?.name || 'Student'}</div>
                    <div className="text-[11px] text-slate-400">{a.user?.email}</div>
                    <div className="text-[10px] font-mono text-slate-400">ID: {a.user?.id || a.userId}</div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (a) => (
                  <div className="flex flex-col gap-1 items-start">
                    <StatusBadge value={a.status} />
                    {a.autoSubmitted && (
                      <StatusBadge value="VIOLATION" label="Auto-Submitted" />
                    )}
                  </div>
                ),
              },
              {
                key: 'score',
                header: 'Score',
                render: (a) => (
                  <div>
                    <span className="font-extrabold text-slate-900">
                      {a.score} / {attemptsTest?.totalMarks ?? 100}
                    </span>{' '}
                    <span className="text-slate-500">({a.percentage}%)</span>
                  </div>
                ),
              },
              {
                key: 'proctoring',
                header: 'Tab Switches & Violations',
                render: (a) => (
                  <div>
                    <div className="font-semibold text-slate-800">
                      Tab Switches: <strong className={a.tabSwitchCount > 0 ? 'text-rose-600' : 'text-emerald-700'}>{a.tabSwitchCount ?? 0}</strong> / {attemptsTest?.maxTabSwitches ?? 3}
                    </div>
                    {a.terminationReason && (
                      <div className="text-[10px] text-rose-600 font-medium">{a.terminationReason}</div>
                    )}
                  </div>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                className: 'text-right',
                render: (a) => (
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Code2}
                      onClick={() => setSelectedAttemptAnswers(a)}
                    >
                      Inspect Code
                    </Button>
                    {/* Reassign action especially for auto-submitted or finalized attempts */}
                    <Button
                      variant="primary"
                      size="sm"
                      icon={RotateCcw}
                      onClick={() => openReassignDialog(a)}
                      className={a.autoSubmitted ? 'bg-amber-600 hover:bg-amber-500 text-white' : ''}
                      title="Reassign test: clears tab violation strikes, unlocks attempt, and extends timer"
                    >
                      {a.autoSubmitted ? 'Reassign (Auto-Submitted)' : 'Reassign'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={RotateCcw}
                      onClick={() => handleResetAttempt(a.id)}
                      className="text-rose-600 hover:bg-rose-50"
                      title="Completely reset/delete attempt record"
                    >
                      Reset
                    </Button>
                  </div>
                ),
              },
            ]}
          />
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteTest}
        loading={saving}
        title="Delete Test?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}" and all associated student attempts?`}
        confirmLabel="Delete Test"
      />

      {/* Reassign / Unlock Attempt Modal */}
      <Modal
        open={reassignModalOpen}
        onClose={() => setReassignModalOpen(false)}
        title="Reassign Test Attempt"
        subtitle={`Unlock assessment for ${reassignTarget?.user?.name || reassignTarget?.user?.email || 'Student'}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {reassignTarget?.autoSubmitted && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Accidental Auto-Submit Detected</strong>
                <span>
                  This test was auto-submitted due to proctoring violation ({reassignTarget.terminationReason || 'tab switches'}). Reassigning will reset strikes to 0, clear the lock, and allow the student to resume.
                </span>
              </div>
            </div>
          )}

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1.5 text-slate-600">
            <div>
              <span className="font-semibold text-slate-800">Student:</span>{' '}
              {reassignTarget?.user?.name} ({reassignTarget?.user?.email})
            </div>
            <div>
              <span className="font-semibold text-slate-800">Current Status:</span>{' '}
              <span className="font-mono text-slate-700">{reassignTarget?.status}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-800">Violations:</span>{' '}
              {reassignTarget?.tabSwitchCount || 0} tab switch strikes
            </div>
          </div>

          <FormField
            label="Extension Time (Minutes)"
            hint="Time granted from this moment to finish the test"
            required
          >
            <Input
              type="number"
              min={5}
              max={300}
              value={reassignMinutes}
              onChange={(e) => setReassignMinutes(Math.max(1, Number(e.target.value)))}
            />
          </FormField>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReassignModalOpen(false)}
              disabled={reassigning}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={reassigning}
              icon={RotateCcw}
              onClick={handleConfirmReassign}
            >
              Confirm Reassign & Unlock
            </Button>
          </div>
        </div>
      </Modal>

      <ReassignStudentTestModal
        open={studentReassignOpen}
        onClose={() => setStudentReassignOpen(false)}
        tests={tests}
        initialTestId={studentReassignTestId}
        initialQuery={studentReassignQuery}
        onNotify={onNotify}
        onReassigned={async (testId) => {
          setDetailsRefresh((n) => n + 1);
          await loadTests();
          if (attemptsTest && attemptsTest.id === testId) {
            const list = await adminApi.getTestAttempts(testId);
            setAttempts(Array.isArray(list) ? list : []);
          }
        }}
      />
    </div>
  );
}

