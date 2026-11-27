'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Eye,
  FileText,
  HelpCircle,
  Layers,
  Lightbulb,
  ListChecks,
  Plus,
  Sparkles,
  Table2,
  Terminal,
  Trash2,
} from 'lucide-react';
import { Button, FormField, Input, Textarea, NumberedCodeBlock } from '@/components/ui/primitives';
import {
  buildDefaultAdminQuiz,
  buildSectionsFromPayload,
  parseQuestionExplanation,
  serializeStructuredNote,
  slugifyCoreText,
  type AdminQuizMcq,
  type CoreCalloutVariant,
  type CoreContentSection,
  type CoreCustomFieldType,
  type CoreSectionType,
} from '@/lib/core-cs-defaults';

export interface ChapterStudioSavePayload {
  topicId: string;
  title: string;
  slug: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  readTime: string;
  xpReward: number;
  tags: string[];
  prerequisites: string[];
  summary: string;
  passThreshold: number;
  quizQuestions: AdminQuizMcq[];
  contentSections: CoreContentSection[];
  serializedExplanation: string;
}

export function CoreChapterStudio({
  open,
  modeLabel,
  initialQuestion,
  defaultTopicId,
  subjects,
  saving,
  onClose,
  onSave,
  onCreateInlineTopic,
}: {
  open: boolean;
  modeLabel?: string;
  initialQuestion: any | null;
  defaultTopicId: string;
  subjects: any[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: ChapterStudioSavePayload) => Promise<void> | void;
  onCreateInlineTopic?: (subjectId: string, topicTitle: string) => Promise<string | null>;
}) {
  const [studioTab, setStudioTab] = useState<'metadata' | 'structure' | 'quiz'>('metadata');

  // Exact Metadata State
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [targetTopicId, setTargetTopicId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('PUBLISHED');
  const [readTime, setReadTime] = useState('5 min');
  const [xpReward, setXpReward] = useState<number>(20);
  const [passThreshold, setPassThreshold] = useState<number>(4);
  const [tagsText, setTagsText] = useState('Core CS, Interview');
  const [prereqText, setPrereqText] = useState('');
  const [summary, setSummary] = useState('');

  // Modular Content Structure State
  const [sections, setSections] = useState<CoreContentSection[]>([]);

  // Quiz State
  const [quizList, setQuizList] = useState<AdminQuizMcq[]>([]);

  // Inline Topic Creation
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [creatingTopic, setCreatingTopic] = useState(false);

  const allTopicsFlat = useMemo(() => {
    const arr: Array<{ id: string; title: string; subjectId: string; subjectTitle: string; subjectType: string }> = [];
    subjects.forEach((s) => {
      (s.topics || []).forEach((t: any) => {
        arr.push({
          id: t.id,
          title: t.title,
          subjectId: s.id,
          subjectTitle: s.title,
          subjectType: s.type,
        });
      });
    });
    return arr;
  }, [subjects]);

  useEffect(() => {
    if (!open) return;
    setStudioTab('metadata');
    setShowNewTopic(false);
    setNewTopicTitle('');

    if (initialQuestion) {
      const tId = initialQuestion.topicId || defaultTopicId || allTopicsFlat[0]?.id || '';
      const matchedTop = allTopicsFlat.find((t) => t.id === tId);
      setSelectedSubjectId(matchedTop?.subjectId || subjects[0]?.id || '');
      setTargetTopicId(tId);
      setTitle(initialQuestion.title || '');

      const parsed = parseQuestionExplanation(
        initialQuestion.explanation,
        initialQuestion.title || '',
      );
      setSlug(initialQuestion.slug || parsed.slug || slugifyCoreText(initialQuestion.title || ''));
      setSlugTouched(true);
      setDifficulty(
        ((initialQuestion.difficulty || 'MEDIUM').toUpperCase() as 'EASY' | 'MEDIUM' | 'HARD') ||
          'MEDIUM',
      );
      setStatus(initialQuestion.status || parsed.status || 'PUBLISHED');
      setReadTime(initialQuestion.readTime || parsed.readTime || '5 min');
      setXpReward(initialQuestion.xpReward ?? parsed.xpReward ?? 20);
      setPassThreshold(initialQuestion.passThreshold ?? parsed.passThreshold ?? 4);
      setTagsText(
        (Array.isArray(initialQuestion.tags) ? initialQuestion.tags : parsed.tags || []).join(', '),
      );
      setPrereqText(
        (Array.isArray(initialQuestion.prerequisites)
          ? initialQuestion.prerequisites
          : parsed.prerequisites || []
        ).join(', '),
      );
      setSummary(initialQuestion.summary ?? parsed.summary ?? '');

      const initialSecs =
        Array.isArray(initialQuestion.contentSections) && initialQuestion.contentSections.length > 0
          ? JSON.parse(JSON.stringify(initialQuestion.contentSections))
          : buildSectionsFromPayload(parsed, initialQuestion.title);

      setSections(
        initialSecs.length > 0
          ? initialSecs
          : [
              {
                id: `sec-${Date.now()}-1`,
                type: 'explanation',
                title: 'How It Works Under the Hood',
                content: '',
              },
              {
                id: `sec-${Date.now()}-2`,
                type: 'code',
                title: `Example: ${initialQuestion.title || 'Walkthrough'}`,
                language: 'sql',
                code: '',
                output: '',
              },
              {
                id: `sec-${Date.now()}-3`,
                type: 'key_points',
                title: 'Key Technical Rules & Takeaways',
                items: [''],
              },
            ],
      );

      setQuizList(
        Array.isArray(initialQuestion.quizQuestions) && initialQuestion.quizQuestions.length > 0
          ? JSON.parse(JSON.stringify(initialQuestion.quizQuestions))
          : Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
            ? JSON.parse(JSON.stringify(parsed.quizQuestions))
            : buildDefaultAdminQuiz(initialQuestion.title || 'Core CS Concept'),
      );
    } else {
      const tId = defaultTopicId || allTopicsFlat[0]?.id || '';
      const matchedTop = allTopicsFlat.find((t) => t.id === tId);
      setSelectedSubjectId(matchedTop?.subjectId || subjects[0]?.id || '');
      setTargetTopicId(tId);
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setDifficulty('MEDIUM');
      setStatus('PUBLISHED');
      setReadTime('5 min');
      setXpReward(20);
      setPassThreshold(4);
      setTagsText(
        matchedTop?.subjectType ? `${matchedTop.subjectType}, Core CS, Interview` : 'Core CS, Interview',
      );
      setPrereqText('');
      setSummary('');
      setSections([
        {
          id: `sec-${Date.now()}-1`,
          type: 'explanation',
          title: 'How It Works Under the Hood',
          content: '',
        },
        {
          id: `sec-${Date.now()}-2`,
          type: 'code',
          title: 'Example: Technical Walkthrough',
          language: matchedTop?.subjectType === 'DBMS' ? 'sql' : 'cpp',
          code: '',
          output: '',
        },
        {
          id: `sec-${Date.now()}-3`,
          type: 'key_points',
          title: 'Key Technical Rules & Takeaways',
          items: [''],
        },
        {
          id: `sec-${Date.now()}-4`,
          type: 'callout',
          calloutVariant: 'interview_tip',
          title: 'Interviewer Pro-Tip',
          content: '',
        },
      ]);
      setQuizList(buildDefaultAdminQuiz('this Core CS chapter'));
    }
  }, [open, initialQuestion, defaultTopicId, allTopicsFlat, subjects]);

  if (!open) return null;

  // ── Structure Section Operations ───────────────────────────────────────────

  const addSection = (type: CoreSectionType) => {
    const id = `sec-${Date.now()}-${sections.length + 1}`;
    if (type === 'explanation') {
      setSections((p) => [
        ...p,
        { id, type: 'explanation', title: 'Deep-Dive Architecture', content: '' },
      ]);
    } else if (type === 'code') {
      setSections((p) => [
        ...p,
        {
          id,
          type: 'code',
          title: `Code Example #${p.filter((s) => s.type === 'code').length + 1}`,
          language: 'sql',
          code: '',
          output: '',
        },
      ]);
    } else if (type === 'key_points') {
      setSections((p) => [
        ...p,
        { id, type: 'key_points', title: 'Key Technical Takeaways', items: [''] },
      ]);
    } else if (type === 'comparison_table') {
      setSections((p) => [
        ...p,
        {
          id,
          type: 'comparison_table',
          title: 'Technical Comparison Matrix',
          headers: ['Feature / Metric', 'Approach A', 'Approach B'],
          rows: [
            ['Time Complexity', 'O(log N)', 'O(1)'],
            ['Concurrency', 'MVCC Snapshot', 'Mutex Lock'],
          ],
        },
      ]);
    } else if (type === 'callout') {
      setSections((p) => [
        ...p,
        {
          id,
          type: 'callout',
          calloutVariant: 'interview_tip',
          title: 'Interviewer Pro-Tip',
          content: '',
        },
      ]);
    } else if (type === 'custom_field') {
      setSections((p) => [
        ...p,
        {
          id,
          type: 'custom_field',
          title: 'Production Case Study',
          fieldKey: 'production-case-study',
          customFieldType: 'textarea',
          content: '',
        },
      ]);
    }
  };

  const applyStructureTemplate = (
    template: 'w3_standard' | 'comparison' | 'code_lab' | 'internals',
  ) => {
    const ts = Date.now();
    if (template === 'w3_standard') {
      setSections([
        { id: `t-${ts}-1`, type: 'explanation', title: 'How It Works Under the Hood', content: '' },
        { id: `t-${ts}-2`, type: 'code', title: 'Interactive Example', language: 'sql', code: '', output: '' },
        { id: `t-${ts}-3`, type: 'key_points', title: 'Key Technical Rules & Takeaways', items: [''] },
        { id: `t-${ts}-4`, type: 'callout', calloutVariant: 'interview_tip', title: 'Interviewer Pro-Tip', content: '' },
      ]);
    } else if (template === 'comparison') {
      setSections([
        { id: `t-${ts}-1`, type: 'explanation', title: 'Core Architectural Difference', content: '' },
        {
          id: `t-${ts}-2`,
          type: 'comparison_table',
          title: 'Side-by-Side Trade-Off Matrix',
          headers: ['Dimension', 'Option A', 'Option B'],
          rows: [
            ['Latency / Lookup', '', ''],
            ['Memory Overhead', '', ''],
            ['Best Production Use Case', '', ''],
          ],
        },
        { id: `t-${ts}-3`, type: 'code', title: 'Side-by-Side Implementation', language: 'sql', code: '', output: '' },
        { id: `t-${ts}-4`, type: 'callout', calloutVariant: 'interview_tip', title: 'When to Choose Which in Interviews', content: '' },
      ]);
    } else if (template === 'code_lab') {
      setSections([
        { id: `t-${ts}-1`, type: 'explanation', title: 'Problem Scenario & Setup', content: '' },
        { id: `t-${ts}-2`, type: 'code', title: 'Step 1: Schema / Initial Implementation', language: 'sql', code: '', output: '' },
        { id: `t-${ts}-3`, type: 'code', title: 'Step 2: Optimized Production Query / Execution Plan', language: 'sql', code: '', output: '' },
        { id: `t-${ts}-4`, type: 'callout', calloutVariant: 'complexity', title: 'Complexity & Performance Benchmarks', content: '' },
      ]);
    } else if (template === 'internals') {
      setSections([
        { id: `t-${ts}-1`, type: 'explanation', title: 'Internal Data Structures & State Machine', content: '' },
        { id: `t-${ts}-2`, type: 'code', title: 'ASCII Architecture / Packet / Memory Diagram', language: 'text', code: '', output: '' },
        { id: `t-${ts}-3`, type: 'key_points', title: 'Invariants & Edge Cases', items: [''] },
        { id: `t-${ts}-4`, type: 'callout', calloutVariant: 'warning', title: 'Common Production Pitfalls', content: '' },
        { id: `t-${ts}-5`, type: 'custom_field', title: 'Real-World Engine Reference', fieldKey: 'engine-reference', customFieldType: 'text', content: '' },
      ]);
    }
    setStudioTab('structure');
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const tmp = copy[idx]!;
      copy[idx] = copy[target]!;
      copy[target] = tmp;
      return copy;
    });
  };

  const duplicateSection = (idx: number) => {
    setSections((prev) => {
      const orig = prev[idx];
      if (!orig) return prev;
      const cloned: CoreContentSection = {
        ...JSON.parse(JSON.stringify(orig)),
        id: `sec-copy-${Date.now()}`,
        title: `${orig.title} (Copy)`,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, cloned);
      return next;
    });
  };

  const changeSectionType = (idx: number, nextType: CoreSectionType) => {
    setSections((prev) =>
      prev.map((sec, i) => {
        if (i !== idx) return sec;
        const textPool =
          sec.content ||
          (sec.paragraphs || []).join('\n\n') ||
          (sec.items || []).join('\n') ||
          sec.code ||
          '';
        if (nextType === 'explanation') {
          return {
            id: sec.id,
            type: 'explanation',
            title: sec.title || 'Explanation Section',
            content: textPool,
          };
        }
        if (nextType === 'key_points') {
          return {
            id: sec.id,
            type: 'key_points',
            title: sec.title || 'Key Takeaways',
            items: textPool
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
          };
        }
        if (nextType === 'code') {
          return {
            id: sec.id,
            type: 'code',
            title: sec.title || 'Code Example',
            language: sec.language || 'sql',
            code: textPool,
            output: sec.output || '',
          };
        }
        if (nextType === 'comparison_table') {
          return {
            id: sec.id,
            type: 'comparison_table',
            title: sec.title || 'Comparison Table',
            headers: sec.headers?.length ? sec.headers : ['Property', 'Option A', 'Option B'],
            rows: sec.rows?.length ? sec.rows : [['', '', '']],
          };
        }
        if (nextType === 'callout') {
          return {
            id: sec.id,
            type: 'callout',
            calloutVariant: 'interview_tip',
            title: sec.title || 'Interviewer Pro-Tip',
            content: textPool,
          };
        }
        return {
          id: sec.id,
          type: 'custom_field',
          title: sec.title || 'Custom Field',
          fieldKey: slugifyCoreText(sec.title || 'custom-field'),
          customFieldType: 'textarea',
          content: textPool,
        };
      }),
    );
  };

  const updateSection = (idx: number, patch: Partial<CoreContentSection>) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleInlineTopicCreate = async () => {
    if (!newTopicTitle.trim() || !onCreateInlineTopic) return;
    const subjId = selectedSubjectId || subjects[0]?.id;
    if (!subjId) return;
    try {
      setCreatingTopic(true);
      const newId = await onCreateInlineTopic(subjId, newTopicTitle.trim());
      if (newId) {
        setTargetTopicId(newId);
        setNewTopicTitle('');
        setShowNewTopic(false);
      }
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() || !targetTopicId) return;

    const normalizedSections: CoreContentSection[] = sections.map((sec) => {
      if (sec.type === 'explanation') {
        const paras = (sec.content ?? (sec.paragraphs || []).join('\n\n'))
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);
        return { ...sec, paragraphs: paras, content: paras.join('\n\n') };
      }
      if (sec.type === 'key_points') {
        const items = (sec.items || (sec.content || '').split('\n'))
          .map((s) => s.trim().replace(/^[-•*]\s*/, ''))
          .filter(Boolean);
        return { ...sec, items };
      }
      return sec;
    });

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const prerequisites = prereqText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const cleanSlug = slugifyCoreText(slug || title);
    const clampedPass = Math.max(1, Math.min(Math.max(1, quizList.length), Number(passThreshold) || 4));

    const serializedExplanation = serializeStructuredNote({
      title: title.trim(),
      slug: cleanSlug,
      status,
      xpReward: Number(xpReward) || 20,
      prerequisites,
      readTime: readTime.trim() || '5 min',
      tags,
      summary: summary.trim(),
      contentSections: normalizedSections,
      passThreshold: clampedPass,
      quizQuestions: quizList,
    });

    onSave({
      topicId: targetTopicId,
      title: title.trim(),
      slug: cleanSlug,
      difficulty,
      status,
      readTime: readTime.trim() || '5 min',
      xpReward: Number(xpReward) || 20,
      tags,
      prerequisites,
      summary: summary.trim(),
      passThreshold: clampedPass,
      quizQuestions: quizList,
      contentSections: normalizedSections,
      serializedExplanation,
    });
  };

  const filteredTopicsForSubject = allTopicsFlat.filter(
    (t) => !selectedSubjectId || t.subjectId === selectedSubjectId,
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 overflow-y-auto flex flex-col">
      {/* Top Sticky Studio Bar */}
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Button type="button" variant="secondary" size="sm" icon={ArrowLeft} onClick={onClose}>
            Back
          </Button>
          <div className="h-6 w-px bg-slate-200 hidden sm:block" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {modeLabel ||
                  (initialQuestion
                    ? `Modify Chapter: ${title || initialQuestion.title}`
                    : 'Create Core CS Chapter, Structure & Mastery Quiz')}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                  status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : status === 'DRAFT'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {status}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Exact Core CS schema + modular reorderable sections + custom fields + live student preview
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            icon={CheckCircle2}
            loading={saving}
            onClick={() => handleSubmit()}
          >
            {initialQuestion ? 'Save Content & Structure' : 'Publish Chapter'}
          </Button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="flex-1 max-w-[1480px] w-full mx-auto p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Authoring Pane (7 Cols) */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5"
        >
          {/* 3-Step Studio Navigation */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setStudioTab('metadata')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                studioTab === 'metadata'
                  ? 'bg-[#0b5c39] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>1. Exact Fields &amp; Overview</span>
            </button>

            <button
              type="button"
              onClick={() => setStudioTab('structure')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                studioTab === 'structure'
                  ? 'bg-[#0b5c39] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>2. Content Structure &amp; Custom Fields ({sections.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setStudioTab('quiz')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                studioTab === 'quiz'
                  ? 'bg-[#0b5c39] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>3. Mastery Quiz ({quizList.length} MCQs)</span>
            </button>
          </div>

          {/* ══ TAB 1: Exact Metadata & Overview ══ */}
          {studioTab === 'metadata' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Parent Core CS Subject" required>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => {
                      const nextSubjId = e.target.value;
                      setSelectedSubjectId(nextSubjId);
                      const firstTop = allTopicsFlat.find((t) => t.subjectId === nextSubjId);
                      if (firstTop) setTargetTopicId(firstTop.id);
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.type}] {s.title}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Target Syllabus Topic <span className="text-rose-500">*</span>
                    </span>
                    {onCreateInlineTopic && (
                      <button
                        type="button"
                        onClick={() => setShowNewTopic((v) => !v)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        {showNewTopic ? 'Cancel' : '+ New Topic'}
                      </button>
                    )}
                  </div>
                  <select
                    value={targetTopicId}
                    onChange={(e) => setTargetTopicId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                    required
                  >
                    {(filteredTopicsForSubject.length > 0
                      ? filteredTopicsForSubject
                      : allTopicsFlat
                    ).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {showNewTopic && onCreateInlineTopic && (
                <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2">
                  <Input
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    placeholder="New syllabus topic title (e.g. Query Optimizer & Join Algorithms)"
                    className="flex-1 bg-white"
                  />
                  <Button
                    type="button"
                    size="sm"
                    loading={creatingTopic}
                    onClick={handleInlineTopicCreate}
                  >
                    Create &amp; Select
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <FormField label="Chapter / Concept Title" required>
                    <Input
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!slugTouched) setSlug(slugifyCoreText(e.target.value));
                      }}
                      placeholder="e.g. ACID Properties, Isolation Levels & Concurrency Control"
                      required
                    />
                  </FormField>
                </div>
                <div className="sm:col-span-4">
                  <FormField label="Chapter Slug" required>
                    <Input
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                      }}
                      placeholder="acid-isolation-mvcc"
                      className="font-mono text-xs"
                      required
                    />
                  </FormField>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <FormField label="Difficulty">
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </FormField>

                <FormField label="Status">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </FormField>

                <FormField label="Read Time">
                  <Input
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                    placeholder="5 min"
                  />
                </FormField>

                <FormField label="XP Reward">
                  <Input
                    type="number"
                    min={0}
                    value={String(xpReward)}
                    onChange={(e) => setXpReward(Math.max(0, Number(e.target.value) || 20))}
                  />
                </FormField>

                <FormField label="Quiz Pass Min">
                  <Input
                    type="number"
                    min={1}
                    max={Math.max(1, quizList.length)}
                    value={String(passThreshold)}
                    onChange={(e) => setPassThreshold(Math.max(1, Number(e.target.value) || 4))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Tags" hint="Comma-separated">
                  <Input
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="ACID, MVCC, Isolation"
                  />
                </FormField>
                <FormField label="Prerequisites" hint="Comma-separated">
                  <Input
                    value={prereqText}
                    onChange={(e) => setPrereqText(e.target.value)}
                    placeholder="SQL Basics, Transactions"
                  />
                </FormField>
              </div>

              <FormField
                label="Concept Overview Summary (Top Callout Banner)"
                hint="Crisp 1–3 sentence definition shown at the top of the chapter & flashcard deck"
                required
              >
                <Textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize the core guarantee, internal mechanism, and why it matters in production systems..."
                />
              </FormField>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="text-xs text-emerald-950">
                  <strong>Next: Structure Content Sections &amp; Custom Fields</strong> — Add or reorder explanations, multiple code sandboxes, comparison tables, and custom fields.
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setStudioTab('structure')}
                >
                  Edit Structure ({sections.length}) →
                </Button>
              </div>
            </div>
          )}

          {/* ══ TAB 2: Modular Content Structure & Custom Fields Builder ══ */}
          {studioTab === 'structure' && (
            <div className="space-y-4">
              {/* Structure Blueprint Presets */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Apply Content Structure Template (Optional)</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Reorder any block with ↑/↓ or switch block types anytime
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyStructureTemplate('w3_standard')}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    W3Schools Standard Tutorial
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStructureTemplate('comparison')}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    X vs Y Comparison + Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStructureTemplate('code_lab')}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    Multi-Step SQL / Code Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStructureTemplate('internals')}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    OS / Protocol Internals Deep-Dive
                  </button>
                </div>
              </div>

              {/* Ordered Sections List */}
              <div className="space-y-3.5">
                {sections.map((sec, sIdx) => (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
                  >
                    {/* Section Control Header */}
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0b5c39] text-white text-[11px] font-extrabold flex items-center justify-center">
                          {sIdx + 1}
                        </span>
                        <select
                          value={sec.type}
                          onChange={(e) =>
                            changeSectionType(sIdx, e.target.value as CoreSectionType)
                          }
                          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-extrabold text-slate-800 focus:outline-none focus:border-[#0b5c39]"
                        >
                          <option value="explanation">Explanation Paragraphs</option>
                          <option value="code">Code / SQL / Diagram Box</option>
                          <option value="key_points">Key Takeaways (Bullets)</option>
                          <option value="comparison_table">Comparison Table</option>
                          <option value="callout">Callout / Interview Tip</option>
                          <option value="custom_field">Custom Field</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={sIdx === 0}
                          onClick={() => moveSection(sIdx, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                          title="Move Block Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={sIdx === sections.length - 1}
                          onClick={() => moveSection(sIdx, 1)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                          title="Move Block Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateSection(sIdx)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-emerald-700 cursor-pointer"
                          title="Duplicate Block"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSections((prev) => prev.filter((_, i) => i !== sIdx))
                            }
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Delete Block"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Section Body Editor by Type */}
                    <div className="p-4 space-y-3">
                      {sec.type === 'explanation' && (
                        <>
                          <FormField label="Section Heading">
                            <Input
                              value={sec.title}
                              onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                              placeholder="e.g. How It Works Under the Hood"
                            />
                          </FormField>
                          <FormField
                            label="Explanation Paragraphs"
                            hint="Separate paragraphs with a blank line"
                          >
                            <Textarea
                              rows={4}
                              value={sec.content ?? (sec.paragraphs || []).join('\n\n')}
                              onChange={(e) => updateSection(sIdx, { content: e.target.value })}
                              placeholder="Write clear step-by-step explanation paragraphs..."
                            />
                          </FormField>
                        </>
                      )}

                      {sec.type === 'code' && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2">
                              <FormField label="Code / Diagram Window Title">
                                <Input
                                  value={sec.title}
                                  onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                                  placeholder="SQL Example: Covering Index Scan"
                                />
                              </FormField>
                            </div>
                            <FormField label="Language">
                              <select
                                value={sec.language || 'sql'}
                                onChange={(e) => updateSection(sIdx, { language: e.target.value })}
                                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800"
                              >
                                <option value="sql">SQL</option>
                                <option value="cpp">C / C++</option>
                                <option value="java">Java</option>
                                <option value="python">Python</option>
                                <option value="typescript">TypeScript / JS</option>
                                <option value="bash">Shell / Linux CLI</option>
                                <option value="text">ASCII Architecture Diagram</option>
                              </select>
                            </FormField>
                          </div>
                          <FormField label="Code / Diagram Content">
                            <Textarea
                              rows={5}
                              value={sec.code || ''}
                              onChange={(e) => updateSection(sIdx, { code: e.target.value })}
                              placeholder="SELECT * FROM accounts WHERE id = 101 FOR UPDATE;"
                              className="font-mono text-xs bg-slate-950 text-emerald-300 border-slate-800"
                            />
                          </FormField>
                          <FormField label="Execution Output / Trace (Optional)">
                            <Textarea
                              rows={2}
                              value={sec.output || ''}
                              onChange={(e) => updateSection(sIdx, { output: e.target.value })}
                              placeholder="Index Scan using accounts_pkey (0.04 ms)"
                              className="font-mono text-xs"
                            />
                          </FormField>
                        </>
                      )}

                      {sec.type === 'key_points' && (
                        <>
                          <FormField label="Takeaways Heading">
                            <Input
                              value={sec.title}
                              onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                              placeholder="Key Technical Rules & Takeaways"
                            />
                          </FormField>
                          <FormField label="Bullet Points" hint="One key takeaway per line">
                            <Textarea
                              rows={4}
                              value={(sec.items || []).join('\n')}
                              onChange={(e) =>
                                updateSection(sIdx, { items: e.target.value.split('\n') })
                              }
                              placeholder={
                                'Read Committed prevents dirty reads.\nMVCC ensures readers never block writers.'
                              }
                            />
                          </FormField>
                        </>
                      )}

                      {sec.type === 'comparison_table' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <Input
                              value={sec.title}
                              onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                              placeholder="Comparison Table Title (e.g. Process vs Thread)"
                              className="font-bold"
                            />
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  const nextHeaders = [
                                    ...(sec.headers || ['Col 1', 'Col 2']),
                                    `Col ${(sec.headers?.length || 2) + 1}`,
                                  ];
                                  const nextRows = (sec.rows || []).map((r) => [...r, '']);
                                  updateSection(sIdx, { headers: nextHeaders, rows: nextRows });
                                }}
                              >
                                + Column
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  const colCount = sec.headers?.length || 3;
                                  const nextRows = [
                                    ...(sec.rows || []),
                                    Array(colCount).fill(''),
                                  ];
                                  updateSection(sIdx, { rows: nextRows });
                                }}
                              >
                                + Row
                              </Button>
                            </div>
                          </div>

                          <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-100 border-b border-slate-200">
                                  {(sec.headers || []).map((h, cIdx) => (
                                    <th key={cIdx} className="p-1.5">
                                      <input
                                        type="text"
                                        value={h}
                                        onChange={(e) => {
                                          const nh = [...(sec.headers || [])];
                                          nh[cIdx] = e.target.value;
                                          updateSection(sIdx, { headers: nh });
                                        }}
                                        className="w-full px-2 py-1 rounded bg-white border border-slate-200 font-extrabold text-slate-800"
                                      />
                                    </th>
                                  ))}
                                  <th className="w-8" />
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {(sec.rows || []).map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    {(sec.headers || []).map((_, cIdx) => (
                                      <td key={cIdx} className="p-1.5">
                                        <input
                                          type="text"
                                          value={row[cIdx] || ''}
                                          onChange={(e) => {
                                            const nr = (sec.rows || []).map((r, ri) => {
                                              if (ri !== rIdx) return r;
                                              const copy = [...r];
                                              copy[cIdx] = e.target.value;
                                              return copy;
                                            });
                                            updateSection(sIdx, { rows: nr });
                                          }}
                                          placeholder="..."
                                          className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-slate-700"
                                        />
                                      </td>
                                    ))}
                                    <td className="p-1 text-center">
                                      {(sec.rows?.length || 0) > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSection(sIdx, {
                                              rows: (sec.rows || []).filter((_, ri) => ri !== rIdx),
                                            })
                                          }
                                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {sec.type === 'callout' && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <FormField label="Callout Style">
                              <select
                                value={sec.calloutVariant || 'interview_tip'}
                                onChange={(e) =>
                                  updateSection(sIdx, {
                                    calloutVariant: e.target.value as CoreCalloutVariant,
                                  })
                                }
                                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                              >
                                <option value="interview_tip">Interviewer Pro-Tip</option>
                                <option value="warning">Common Pitfall / Warning</option>
                                <option value="complexity">Complexity / Benchmark</option>
                                <option value="note">Architecture Note</option>
                              </select>
                            </FormField>
                            <div className="sm:col-span-2">
                              <FormField label="Callout Heading">
                                <Input
                                  value={sec.title}
                                  onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                                  placeholder="Interviewer Pro-Tip"
                                />
                              </FormField>
                            </div>
                          </div>
                          <FormField label="Callout Message">
                            <Textarea
                              rows={2}
                              value={sec.content || ''}
                              onChange={(e) => updateSection(sIdx, { content: e.target.value })}
                              placeholder="Key insight to highlight in interviews or production reviews..."
                            />
                          </FormField>
                        </>
                      )}

                      {sec.type === 'custom_field' && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                            <div className="sm:col-span-5">
                              <FormField label="Custom Field Label" required>
                                <Input
                                  value={sec.title}
                                  onChange={(e) =>
                                    updateSection(sIdx, {
                                      title: e.target.value,
                                      fieldKey: slugifyCoreText(e.target.value),
                                    })
                                  }
                                  placeholder="e.g. Real-World System Example"
                                />
                              </FormField>
                            </div>
                            <div className="sm:col-span-4">
                              <FormField label="Field Key">
                                <Input
                                  value={sec.fieldKey || ''}
                                  onChange={(e) =>
                                    updateSection(sIdx, { fieldKey: slugifyCoreText(e.target.value) })
                                  }
                                  placeholder="real-world-example"
                                  className="font-mono text-xs"
                                />
                              </FormField>
                            </div>
                            <div className="sm:col-span-3">
                              <FormField label="Value Format">
                                <select
                                  value={sec.customFieldType || 'textarea'}
                                  onChange={(e) =>
                                    updateSection(sIdx, {
                                      customFieldType: e.target.value as CoreCustomFieldType,
                                    })
                                  }
                                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                                >
                                  <option value="text">Single Line</option>
                                  <option value="textarea">Paragraphs</option>
                                  <option value="list">Bullet List</option>
                                  <option value="code">Code / Formula</option>
                                  <option value="url">External Link URL</option>
                                </select>
                              </FormField>
                            </div>
                          </div>

                          <FormField label="Custom Field Content">
                            {sec.customFieldType === 'text' || sec.customFieldType === 'url' ? (
                              <Input
                                value={sec.content || ''}
                                onChange={(e) => updateSection(sIdx, { content: e.target.value })}
                                placeholder={
                                  sec.customFieldType === 'url'
                                    ? 'https://postgresql.org/docs/current/mvcc.html'
                                    : 'Enter field value...'
                                }
                              />
                            ) : (
                              <Textarea
                                rows={3}
                                value={sec.content || ''}
                                onChange={(e) => updateSection(sIdx, { content: e.target.value })}
                                placeholder={
                                  sec.customFieldType === 'list'
                                    ? 'One bullet item per line...'
                                    : 'Enter structured custom content...'
                                }
                                className={sec.customFieldType === 'code' ? 'font-mono text-xs' : ''}
                              />
                            )}
                          </FormField>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Section / Add New Custom Field Action Palette */}
              <div className="p-4 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 space-y-2.5">
                <div className="text-xs font-extrabold text-emerald-950">
                  + Add Content Block or Custom Field to Structure
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={BookOpen}
                    onClick={() => addSection('explanation')}
                  >
                    + Explanation
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Code2}
                    onClick={() => addSection('code')}
                  >
                    + Code / SQL Box
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={ListChecks}
                    onClick={() => addSection('key_points')}
                  >
                    + Key Takeaways
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Table2}
                    onClick={() => addSection('comparison_table')}
                  >
                    + Comparison Table
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Lightbulb}
                    onClick={() => addSection('callout')}
                  >
                    + Pro-Tip / Callout
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    icon={Plus}
                    onClick={() => addSection('custom_field')}
                  >
                    + Add New Custom Field
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ══ TAB 3: Mastery Quiz Builder ══ */}
          {studioTab === 'quiz' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-emerald-950">
                  <strong>Mastery Verification Quiz ({quizList.length} MCQs)</strong> — Pass threshold:{' '}
                  <strong>
                    {Math.min(quizList.length, passThreshold)} / {quizList.length}
                  </strong>{' '}
                  (
                  {Math.round(
                    (Math.min(quizList.length, passThreshold) / Math.max(1, quizList.length)) * 100,
                  )}
                  %)
                </div>
                <Button
                  type="button"
                  size="sm"
                  icon={Plus}
                  onClick={() =>
                    setQuizList((prev) => [
                      ...prev,
                      {
                        id: `mcq-${Date.now()}`,
                        question: '',
                        options: ['', '', '', ''],
                        correctIndex: 0,
                        explanation: '',
                      },
                    ])
                  }
                >
                  Add Quiz MCQ
                </Button>
              </div>

              <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
                {quizList.map((mcq, qIdx) => (
                  <div
                    key={mcq.id || qIdx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-emerald-900">
                        MCQ #{qIdx + 1} (Click A/B/C/D to mark Correct Answer)
                      </span>
                      {quizList.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuizList((prev) => prev.filter((_, i) => i !== qIdx))
                          }
                          className="text-xs text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <Input
                      value={mcq.question}
                      onChange={(e) =>
                        setQuizList((prev) =>
                          prev.map((m, i) =>
                            i === qIdx ? { ...m, question: e.target.value } : m,
                          ),
                        )
                      }
                      placeholder="Enter MCQ question prompt..."
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(mcq.options || ['', '', '', '']).map((opt, oIdx) => {
                        const isCorrect = mcq.correctIndex === oIdx;
                        const letter = String.fromCharCode(65 + oIdx);
                        return (
                          <div
                            key={oIdx}
                            className={`flex items-center gap-2 p-1.5 rounded-xl border ${
                              isCorrect
                                ? 'border-emerald-500 bg-emerald-50/80'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setQuizList((prev) =>
                                  prev.map((m, i) =>
                                    i === qIdx ? { ...m, correctIndex: oIdx } : m,
                                  ),
                                )
                              }
                              className={`w-6 h-6 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                                isCorrect
                                  ? 'bg-[#0b5c39] text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {letter}
                            </button>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                setQuizList((prev) =>
                                  prev.map((m, i) => {
                                    if (i !== qIdx) return m;
                                    const opts = [...m.options];
                                    opts[oIdx] = e.target.value;
                                    return { ...m, options: opts };
                                  }),
                                )
                              }
                              placeholder={`Option ${letter}`}
                              className="w-full bg-transparent text-xs focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <Input
                      value={mcq.explanation}
                      onChange={(e) =>
                        setQuizList((prev) =>
                          prev.map((m, i) =>
                            i === qIdx ? { ...m, explanation: e.target.value } : m,
                          ),
                        )
                      }
                      placeholder="Explanation shown after student submits quiz..."
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Right Live Student App Preview Pane (5 Cols) */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4 sticky top-20">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
              <Eye className="w-3.5 h-3.5" />
              <span>Live Student Tutorial Preview</span>
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {sections.length} blocks • {quizList.length} MCQs
            </span>
          </div>

          <div className="space-y-4 max-h-[calc(100vh-11rem)] overflow-y-auto pr-1">
            {/* Header */}
            <div className="space-y-2 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  {difficulty}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                  <Clock className="w-3 h-3" />
                  {readTime || '5 min'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                  +{xpReward} XP
                </span>
                {tagsText
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((tag, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
              </div>
              <h3 className="text-lg font-black text-slate-900 leading-snug">
                {title || 'Untitled Core CS Chapter'}
              </h3>
            </div>

            {summary && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 border-l-4 border-l-[#0b5c39] text-xs text-slate-800 leading-relaxed">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-900 mb-1">
                  Concept Summary
                </div>
                {summary}
              </div>
            )}

            {/* Render Modular Sections in Order */}
            {sections.map((sec) => {
              if (sec.type === 'explanation') {
                const paras = (sec.content ?? (sec.paragraphs || []).join('\n\n'))
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean);
                if (paras.length === 0) return null;
                return (
                  <div key={sec.id} className="space-y-2">
                    <h4 className="text-sm font-extrabold text-slate-900">{sec.title}</h4>
                    {paras.map((p, idx) => (
                      <p key={idx} className="text-xs text-slate-600 leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                );
              }

              if (sec.type === 'code' && (sec.code || '').trim()) {
                return (
                  <NumberedCodeBlock
                    key={sec.id}
                    variant="production"
                    title={sec.title || 'Example'}
                    language={sec.language || 'sql'}
                    code={sec.code || ''}
                    output={sec.output}
                  />
                );
              }

              if (sec.type === 'key_points') {
                const pts = (sec.items || []).map((s) => s.trim()).filter(Boolean);
                if (pts.length === 0) return null;
                return (
                  <div
                    key={sec.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="text-[11px] font-extrabold text-slate-900 uppercase tracking-wider">
                      {sec.title || 'Key Technical Takeaways'}
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                      {pts.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                );
              }

              if (sec.type === 'comparison_table' && (sec.headers || []).length > 0) {
                return (
                  <div key={sec.id} className="space-y-1.5">
                    <div className="text-xs font-extrabold text-slate-900">{sec.title}</div>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
                            {(sec.headers || []).map((h, i) => (
                              <th key={i} className="px-2.5 py-2 text-left">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(sec.rows || []).map((r, ri) => (
                            <tr key={ri}>
                              {(sec.headers || []).map((_, ci) => (
                                <td key={ci} className="px-2.5 py-1.5 text-slate-600">
                                  {r[ci] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              if (sec.type === 'callout' && (sec.content || '').trim()) {
                const toneCls =
                  sec.calloutVariant === 'warning'
                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                    : sec.calloutVariant === 'complexity'
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-950'
                      : sec.calloutVariant === 'note'
                        ? 'bg-sky-50 border-sky-200 text-sky-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950';
                return (
                  <div
                    key={sec.id}
                    className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${toneCls}`}
                  >
                    <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                    <div>
                      <strong className="block text-[11px] uppercase tracking-wider mb-0.5">
                        {sec.title || 'Pro-Tip'}
                      </strong>
                      {sec.content}
                    </div>
                  </div>
                );
              }

              if (sec.type === 'custom_field' && (sec.content || '').trim()) {
                return (
                  <div
                    key={sec.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-xs"
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0b5c39]">
                      {sec.title}
                    </div>
                    {sec.customFieldType === 'url' ? (
                      <a
                        href={sec.content}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 underline break-all"
                      >
                        {sec.content}
                      </a>
                    ) : sec.customFieldType === 'code' ? (
                      <pre className="p-2.5 rounded-lg bg-slate-900 text-emerald-200 font-mono text-[11px] overflow-x-auto">
                        {sec.content}
                      </pre>
                    ) : sec.customFieldType === 'list' ? (
                      <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                        {(sec.content || '')
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                      </ul>
                    ) : (
                      <p className="text-slate-700 whitespace-pre-line">{sec.content}</p>
                    )}
                  </div>
                );
              }

              return null;
            })}

            <div className="p-3 rounded-xl bg-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
              <span>Mastery Quiz Verification</span>
              <span className="font-bold text-slate-900">
                {quizList.length} MCQs • Pass ≥ {Math.min(quizList.length, passThreshold)}/
                {quizList.length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
