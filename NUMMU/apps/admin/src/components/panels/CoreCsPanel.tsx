'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Database,
  Cpu,
  Network,
  Code2,
  Plus,
  Trash2,
  Edit3,
  BookOpen,
  HelpCircle,
  Layers,
  Sparkles,
  Search,
  ArrowUp,
  ArrowDown,
  Copy,
  RotateCcw,
  Clock,
  Lightbulb,
  Award,
  CheckCircle2,
  ArrowLeft,
  Eye,
  Terminal,
} from 'lucide-react';
import { adminApi, type Difficulty } from '@/lib/api';
import {
  DEFAULT_FALLBACK_SUBJECTS,
  LOCAL_CORE_CACHE_KEY,
  buildDefaultAdminQuiz,
  parseQuestionExplanation,
  type AdminQuizMcq,
} from '@/lib/core-cs-defaults';
import {
  PageHeader,
  StatCard,
  Button,
  Modal,
  ConfirmModal,
  FormField,
  Input,
  Textarea,
} from '@/components/ui/primitives';

export function CoreCsPanel({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubjectId, setActiveSubjectId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDiff, setFilterDiff] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Subject Modal State (Create / Edit Subject)
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [savingSubject, setSavingSubject] = useState(false);
  const [subjectType, setSubjectType] = useState<'DBMS' | 'OS' | 'CN' | 'OOPS'>('DBMS');
  const [subjectTitle, setSubjectTitle] = useState('');
  const [subjectSlug, setSubjectSlug] = useState('');
  const [subjectDesc, setSubjectDesc] = useState('');
  const [subjectOrder, setSubjectOrder] = useState<number>(1);

  // Topic Modal State (Create / Edit Topic)
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);
  const [topicSubjectId, setTopicSubjectId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicSlug, setTopicSlug] = useState('');
  const [topicOrder, setTopicOrder] = useState<number>(1);

  // Question Modal State (Create / Edit Question + W3Schools Tutorial & Code Example)
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [targetTopicId, setTargetTopicId] = useState('');
  const [questionTitle, setQuestionTitle] = useState('');
  const [questionDiff, setQuestionDiff] = useState<'EASY' | 'MEDIUM' | 'HARD'>('EASY');
  const [questionReadTime, setQuestionReadTime] = useState('5 min');
  const [questionTags, setQuestionTags] = useState('Core CS, Interview');
  const [questionSummary, setQuestionSummary] = useState('');
  const [questionDetailedExplanation, setQuestionDetailedExplanation] = useState('');
  const [questionKeyPoints, setQuestionKeyPoints] = useState('');
  const [questionCodeTitle, setQuestionCodeTitle] = useState('');
  const [questionCodeLang, setQuestionCodeLang] = useState('sql');
  const [questionCodeBody, setQuestionCodeBody] = useState('');
  const [questionCodeOutput, setQuestionCodeOutput] = useState('');
  const [questionInterviewTip, setQuestionInterviewTip] = useState('');
  const [questionPassThreshold, setQuestionPassThreshold] = useState<number>(4);
  const [inlineQuizList, setInlineQuizList] = useState<AdminQuizMcq[]>([]);
  const [studioTab, setStudioTab] = useState<'content' | 'quiz'>('content');
  const [showInlineNewTopic, setShowInlineNewTopic] = useState(false);
  const [inlineNewTopicTitle, setInlineNewTopicTitle] = useState('');
  const [creatingInlineTopic, setCreatingInlineTopic] = useState(false);

  // Topic Quiz Manager Modal State (Manage 5 MCQs + Pass Threshold per Topic Chapter)
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [quizTargetQuestion, setQuizTargetQuestion] = useState<any | null>(null);
  const [quizTargetTopicId, setQuizTargetTopicId] = useState('');
  const [quizList, setQuizList] = useState<AdminQuizMcq[]>([]);
  const [quizPassThreshold, setQuizPassThreshold] = useState<number>(4);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Inline Add / Edit MCQ Form inside Quiz Modal
  const [editingMcqId, setEditingMcqId] = useState<string | null>(null);
  const [mcqPrompt, setMcqPrompt] = useState('');
  const [mcqOpt0, setMcqOpt0] = useState('');
  const [mcqOpt1, setMcqOpt1] = useState('');
  const [mcqOpt2, setMcqOpt2] = useState('');
  const [mcqOpt3, setMcqOpt3] = useState('');
  const [mcqCorrectIdx, setMcqCorrectIdx] = useState<number>(0);
  const [mcqExplanation, setMcqExplanation] = useState('');

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'subject' | 'topic' | 'question';
    item: any;
  } | null>(null);

  const persistSubjectsLocally = (next: any[]) => {
    setSubjects(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCAL_CORE_CACHE_KEY, JSON.stringify(next));
        // Also mirror to the web app's CORE_STORAGE_KEY if running on same origin
        window.localStorage.removeItem('numu_core_cs_topics_v2');
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getCoreSubjects();
      if (Array.isArray(data) && data.length > 0) {
        persistSubjectsLocally(data);
        setActiveSubjectId((prev) =>
          prev && data.some((s) => s.id === prev) ? prev : data[0]?.id ?? '',
        );
      } else {
        let fallback = DEFAULT_FALLBACK_SUBJECTS;
        if (typeof window !== 'undefined') {
          const cached = window.localStorage.getItem(LOCAL_CORE_CACHE_KEY);
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              if (Array.isArray(parsed) && parsed.length > 0) fallback = parsed;
            } catch {
              // ignore
            }
          }
        }
        persistSubjectsLocally(fallback);
        setActiveSubjectId((prev) =>
          prev && fallback.some((s) => s.id === prev) ? prev : fallback[0]?.id ?? '',
        );
      }
    } catch (err: any) {
      onNotify(err.message || 'Loaded local Core CS curriculum cache', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) || subjects[0],
    [subjects, activeSubjectId],
  );

  // ── Open Modals for Create vs Edit ─────────────────────────────────────────

  const openCreateSubjectModal = () => {
    setEditingSubject(null);
    setSubjectType('DBMS');
    setSubjectTitle('');
    setSubjectSlug('');
    setSubjectDesc('');
    setSubjectOrder(subjects.length + 1);
    setSubjectModalOpen(true);
  };

  const openEditSubjectModal = (subj: any) => {
    setEditingSubject(subj);
    setSubjectType(subj.type || 'DBMS');
    setSubjectTitle(subj.title || '');
    setSubjectSlug(subj.slug || '');
    setSubjectDesc(subj.description || '');
    setSubjectOrder(subj.order ?? 1);
    setSubjectModalOpen(true);
  };

  const openCreateTopicModal = (defaultSubjId?: string) => {
    setEditingTopic(null);
    const sId = defaultSubjId || activeSubject?.id || '';
    setTopicSubjectId(sId);
    setTopicTitle('');
    setTopicSlug('');
    const targetSubj = subjects.find((s) => s.id === sId);
    setTopicOrder((targetSubj?.topics?.length || 0) + 1);
    setTopicModalOpen(true);
  };

  const openEditTopicModal = (topic: any) => {
    setEditingTopic(topic);
    setTopicSubjectId(topic.subjectId || activeSubject?.id || '');
    setTopicTitle(topic.title || '');
    setTopicSlug(topic.slug || '');
    setTopicOrder(topic.order ?? 1);
    setTopicModalOpen(true);
  };

  const openCreateQuestionModal = (defaultTopicId?: string) => {
    setEditingQuestion(null);
    const tId = defaultTopicId || activeSubject?.topics?.[0]?.id || '';
    setTargetTopicId(tId);
    setQuestionTitle('');
    setQuestionDiff('MEDIUM');
    setQuestionReadTime('5 min');
    setQuestionTags('Core CS, Interview');
    setQuestionSummary('');
    setQuestionDetailedExplanation('');
    setQuestionKeyPoints('');
    setQuestionCodeTitle('Example: Technical Walkthrough');
    setQuestionCodeLang('sql');
    setQuestionCodeBody('');
    setQuestionCodeOutput('');
    setQuestionInterviewTip('');
    setQuestionPassThreshold(4);
    setInlineQuizList(buildDefaultAdminQuiz('New Core CS Concept'));
    setStudioTab('content');
    setShowInlineNewTopic(false);
    setInlineNewTopicTitle('');
    setQuestionModalOpen(true);
  };

  const openEditQuestionModal = (q: any, topicId: string) => {
    setEditingQuestion(q);
    setTargetTopicId(q.topicId || topicId);
    setQuestionTitle(q.title || '');
    setQuestionDiff((q.difficulty || 'EASY').toUpperCase() as 'EASY' | 'MEDIUM' | 'HARD');
    const parsed = parseQuestionExplanation(q.explanation, q.title);
    setQuestionReadTime(parsed.readTime || '5 min');
    setQuestionTags((parsed.tags || []).join(', '));
    setQuestionSummary(parsed.summary || '');
    setQuestionDetailedExplanation((parsed.detailedExplanation || []).join('\n\n'));
    setQuestionKeyPoints((parsed.keyPoints || []).join('\n'));
    setQuestionCodeTitle(parsed.codeExample?.title || `Example: ${q.title}`);
    setQuestionCodeLang(parsed.codeExample?.language || 'sql');
    setQuestionCodeBody(parsed.codeExample?.code || '');
    setQuestionCodeOutput(parsed.codeExample?.output || '');
    setQuestionInterviewTip(parsed.interviewTip || '');
    setQuestionPassThreshold(parsed.passThreshold ?? 4);
    setInlineQuizList(parsed.quizQuestions || buildDefaultAdminQuiz(q.title));
    setStudioTab('content');
    setShowInlineNewTopic(false);
    setInlineNewTopicTitle('');
    setQuestionModalOpen(true);
  };

  const handleInlineCreateTopic = async () => {
    if (!inlineNewTopicTitle.trim()) return;
    const sId = activeSubject?.id || subjects[0]?.id;
    if (!sId) return;
    const cleanSlug = inlineNewTopicTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      setCreatingInlineTopic(true);
      let created: any = null;
      try {
        created = await adminApi.createCoreTopic({
          subjectId: sId,
          title: inlineNewTopicTitle.trim(),
          slug: cleanSlug,
          order: (activeSubject?.topics?.length || 0) + 1,
        });
      } catch {
        // fallback local create
      }
      const newTopic = {
        id: created?.id || `topic-${Date.now()}`,
        subjectId: sId,
        title: inlineNewTopicTitle.trim(),
        slug: cleanSlug,
        order: (activeSubject?.topics?.length || 0) + 1,
        questions: [],
      };
      const next = subjects.map((s) =>
        s.id === sId ? { ...s, topics: [...(s.topics || []), newTopic] } : s,
      );
      persistSubjectsLocally(next);
      setTargetTopicId(newTopic.id);
      setInlineNewTopicTitle('');
      setShowInlineNewTopic(false);
      onNotify(`Created topic "${newTopic.title}" and selected it`);
    } finally {
      setCreatingInlineTopic(false);
    }
  };

  // ── Topic Quiz Manager Handlers (Add, Modify, Delete MCQs & Pass Threshold) ──

  const resetMcqEditor = () => {
    setEditingMcqId(null);
    setMcqPrompt('');
    setMcqOpt0('');
    setMcqOpt1('');
    setMcqOpt2('');
    setMcqOpt3('');
    setMcqCorrectIdx(0);
    setMcqExplanation('');
  };

  const openManageQuizModal = (q: any, topicId: string) => {
    const parsed = parseQuestionExplanation(q.explanation, q.title);
    setQuizTargetQuestion(q);
    setQuizTargetTopicId(q.topicId || topicId);
    setQuizList(
      Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
        ? parsed.quizQuestions
        : buildDefaultAdminQuiz(q.title),
    );
    setQuizPassThreshold(parsed.passThreshold ?? 4);
    resetMcqEditor();
    setQuizModalOpen(true);
  };

  const handleEditMcqItem = (mcq: AdminQuizMcq) => {
    setEditingMcqId(mcq.id);
    setMcqPrompt(mcq.question);
    setMcqOpt0(mcq.options[0] || '');
    setMcqOpt1(mcq.options[1] || '');
    setMcqOpt2(mcq.options[2] || '');
    setMcqOpt3(mcq.options[3] || '');
    setMcqCorrectIdx(mcq.correctIndex ?? 0);
    setMcqExplanation(mcq.explanation || '');
  };

  const handleSaveMcqToDraftList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcqPrompt.trim() || !mcqOpt0.trim() || !mcqOpt1.trim()) return;
    const options = [
      mcqOpt0.trim(),
      mcqOpt1.trim(),
      mcqOpt2.trim() || 'None of the above',
      mcqOpt3.trim() || 'All of the above',
    ];
    if (editingMcqId) {
      setQuizList((prev) =>
        prev.map((item) =>
          item.id === editingMcqId
            ? {
              ...item,
              question: mcqPrompt.trim(),
              options,
              correctIndex: mcqCorrectIdx,
              explanation: mcqExplanation.trim(),
            }
            : item,
        ),
      );
      onNotify('Modified quiz question in list');
    } else {
      const newMcq: AdminQuizMcq = {
        id: `mcq-${Date.now()}`,
        question: mcqPrompt.trim(),
        options,
        correctIndex: mcqCorrectIdx,
        explanation: mcqExplanation.trim(),
      };
      setQuizList((prev) => [...prev, newMcq]);
      onNotify('Added new quiz question to topic');
    }
    resetMcqEditor();
  };

  const handleDeleteMcqFromDraftList = (mcqId: string) => {
    setQuizList((prev) => prev.filter((item) => item.id !== mcqId));
    if (editingMcqId === mcqId) resetMcqEditor();
  };

  const handlePersistTopicQuiz = async () => {
    if (!quizTargetQuestion) return;
    const parsed = parseQuestionExplanation(
      quizTargetQuestion.explanation,
      quizTargetQuestion.title,
    );
    const totalCount = Math.max(1, quizList.length);
    const clampedThreshold = Math.min(totalCount, Math.max(1, Number(quizPassThreshold) || 4));
    const computedPct = Math.round((clampedThreshold / totalCount) * 100);

    const updatedPayload = JSON.stringify({
      ...parsed,
      passThreshold: clampedThreshold,
      passPercentage: computedPct,
      quizQuestions: quizList,
    });

    try {
      setSavingQuiz(true);
      try {
        await adminApi.updateCoreQuestion(quizTargetQuestion.id, {
          topicId: quizTargetTopicId,
          title: quizTargetQuestion.title,
          difficulty: quizTargetQuestion.difficulty,
          explanation: updatedPayload,
        });
      } catch {
        // fallback local update
      }

      const next = subjects.map((s) => ({
        ...s,
        topics: (s.topics || []).map((t: any) => ({
          ...t,
          questions: (t.questions || []).map((q: any) =>
            q.id === quizTargetQuestion.id ? { ...q, explanation: updatedPayload } : q,
          ),
        })),
      }));

      persistSubjectsLocally(next);
      onNotify(
        `Saved ${quizList.length} quiz questions (Pass threshold: ${clampedThreshold}/${quizList.length} = ${computedPct}%)!`,
      );
      setQuizModalOpen(false);
    } finally {
      setSavingQuiz(false);
    }
  };

  // ── Save & CRUD Handlers ───────────────────────────────────────────────────

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectTitle.trim()) return;
    const cleanSlug =
      subjectSlug.trim() || subjectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      setSavingSubject(true);
      if (editingSubject) {
        try {
          await adminApi.updateCoreSubject(editingSubject.id, {
            title: subjectTitle.trim(),
            description: subjectDesc.trim(),
            order: Number(subjectOrder) || 1,
          });
        } catch {
          // fallback local update
        }
        const next = subjects.map((s) =>
          s.id === editingSubject.id
            ? {
              ...s,
              title: subjectTitle.trim(),
              slug: cleanSlug,
              description: subjectDesc.trim(),
              order: Number(subjectOrder) || 1,
            }
            : s,
        );
        persistSubjectsLocally(next);
        onNotify(`Updated subject "${subjectTitle.trim()}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreSubject({
            slug: cleanSlug,
            type: subjectType,
            title: subjectTitle.trim(),
            description: subjectDesc.trim(),
            order: Number(subjectOrder) || subjects.length + 1,
          });
        } catch {
          // fallback local creation
        }
        const newSubj = {
          id: created?.id || `subj-${Date.now()}`,
          slug: cleanSlug,
          type: subjectType,
          title: subjectTitle.trim(),
          description: subjectDesc.trim(),
          order: Number(subjectOrder) || subjects.length + 1,
          topics: created?.topics || [],
        };
        const next = [...subjects, newSubj];
        persistSubjectsLocally(next);
        setActiveSubjectId(newSubj.id);
        onNotify(`Created Core CS subject "${subjectTitle.trim()}"`);
      }
      setSubjectModalOpen(false);
    } finally {
      setSavingSubject(false);
    }
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim() || !topicSubjectId) return;
    const cleanSlug =
      topicSlug.trim() || topicTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    try {
      setSavingTopic(true);
      if (editingTopic) {
        try {
          await adminApi.updateCoreTopic(editingTopic.id, {
            title: topicTitle.trim(),
            slug: cleanSlug,
            subjectId: topicSubjectId,
            order: Number(topicOrder) || 1,
          });
        } catch {
          // fallback local update
        }

        const movedTopic: any = {
          ...editingTopic,
          title: topicTitle.trim(),
          slug: cleanSlug,
          subjectId: topicSubjectId,
          order: Number(topicOrder) || 1,
        };

        const next = subjects.map((s) => {
          const filtered = (s.topics || []).filter((t: any) => t.id !== editingTopic.id);
          if (s.id === topicSubjectId) {
            return {
              ...s,
              topics: [...filtered, movedTopic].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
            };
          }
          return { ...s, topics: filtered };
        });

        persistSubjectsLocally(next);
        onNotify(`Updated syllabus topic "${topicTitle.trim()}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreTopic({
            subjectId: topicSubjectId,
            title: topicTitle.trim(),
            slug: cleanSlug,
            order: Number(topicOrder) || 1,
          });
        } catch {
          // fallback local create
        }
        const newTopic = {
          id: created?.id || `topic-${Date.now()}`,
          subjectId: topicSubjectId,
          title: topicTitle.trim(),
          slug: cleanSlug,
          order: Number(topicOrder) || 1,
          questions: [],
        };
        const next = subjects.map((s) =>
          s.id === topicSubjectId
            ? { ...s, topics: [...(s.topics || []), newTopic] }
            : s,
        );
        persistSubjectsLocally(next);
        onNotify(`Added new topic "${topicTitle.trim()}"`);
      }
      setTopicModalOpen(false);
    } finally {
      setSavingTopic(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionTitle.trim() || !targetTopicId) return;

    const quizToKeep =
      inlineQuizList.length > 0
        ? inlineQuizList
        : buildDefaultAdminQuiz(questionTitle.trim());
    const threshold = Math.max(1, Math.min(quizToKeep.length, Number(questionPassThreshold) || 4));
    const passPct = Math.round((threshold / Math.max(1, quizToKeep.length)) * 100);
    const detailedParagraphs = questionDetailedExplanation
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const structuredExplanation = JSON.stringify({
      readTime: questionReadTime.trim() || '5 min',
      tags: questionTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      summary: questionSummary.trim(),
      detailedExplanation: detailedParagraphs,
      keyPoints: questionKeyPoints
        .split('\n')
        .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
        .filter(Boolean),
      ...(questionCodeBody.trim()
        ? {
          codeExample: {
            title: questionCodeTitle.trim() || `Example: ${questionTitle.trim()}`,
            language: questionCodeLang,
            code: questionCodeBody.trim(),
            ...(questionCodeOutput.trim() ? { output: questionCodeOutput.trim() } : {}),
          },
        }
        : {}),
      interviewTip: questionInterviewTip.trim(),
      passThreshold: threshold,
      passPercentage: passPct,
      quizQuestions: quizToKeep,
    });

    try {
      setSavingQuestion(true);
      if (editingQuestion) {
        try {
          await adminApi.updateCoreQuestion(editingQuestion.id, {
            topicId: targetTopicId,
            title: questionTitle.trim(),
            difficulty: questionDiff as Difficulty,
            explanation: structuredExplanation,
          });
        } catch {
          // fallback local update
        }

        const updatedQ = {
          ...editingQuestion,
          topicId: targetTopicId,
          title: questionTitle.trim(),
          difficulty: questionDiff,
          explanation: structuredExplanation,
        };

        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) => {
            const withoutOld = (t.questions || []).filter((q: any) => q.id !== editingQuestion.id);
            if (t.id === targetTopicId) {
              return { ...t, questions: [...withoutOld, updatedQ] };
            }
            return { ...t, questions: withoutOld };
          }),
        }));

        persistSubjectsLocally(next);
        onNotify(`Updated question "${questionTitle.trim()}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreQuestion({
            topicId: targetTopicId,
            title: questionTitle.trim(),
            difficulty: questionDiff as Difficulty,
            explanation: structuredExplanation,
          });
        } catch {
          // fallback local create
        }

        const newQ = {
          id: created?.id || `q-${Date.now()}`,
          topicId: targetTopicId,
          title: questionTitle.trim(),
          difficulty: questionDiff,
          explanation: structuredExplanation,
          order: created?.order ?? 99,
        };

        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) =>
            t.id === targetTopicId
              ? { ...t, questions: [...(t.questions || []), newQ] }
              : t,
          ),
        }));

        persistSubjectsLocally(next);
        onNotify(`Added question "${questionTitle.trim()}"`);
      }
      setQuestionModalOpen(false);
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDuplicateQuestion = async (q: any, topicId: string) => {
    const copyTitle = `${q.title} (Copy)`;
    let created: any = null;
    try {
      created = await adminApi.createCoreQuestion({
        topicId,
        title: copyTitle,
        difficulty: q.difficulty,
        explanation: q.explanation,
      });
    } catch {
      // fallback
    }
    const newQ = {
      ...q,
      id: created?.id || `q-${Date.now()}`,
      topicId,
      title: copyTitle,
    };
    const next = subjects.map((s) => ({
      ...s,
      topics: (s.topics || []).map((t: any) =>
        t.id === topicId ? { ...t, questions: [...(t.questions || []), newQ] } : t,
      ),
    }));
    persistSubjectsLocally(next);
    onNotify(`Duplicated "${q.title}"`);
  };

  const handleMoveTopic = async (topicIdx: number, direction: -1 | 1) => {
    if (!activeSubject) return;
    const list = [...(activeSubject.topics || [])];
    const targetIdx = topicIdx + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[topicIdx];
    list[topicIdx] = list[targetIdx];
    list[targetIdx] = temp;

    const reordered = list.map((t, i) => ({ ...t, order: i + 1 }));
    const next = subjects.map((s) =>
      s.id === activeSubject.id ? { ...s, topics: reordered } : s,
    );
    persistSubjectsLocally(next);

    try {
      await Promise.all([
        adminApi.updateCoreTopic(reordered[topicIdx].id, { order: topicIdx + 1 }),
        adminApi.updateCoreTopic(reordered[targetIdx].id, { order: targetIdx + 1 }),
      ]);
    } catch {
      // local state already updated
    }
  };

  const handleMoveQuestion = async (topicId: string, qIdx: number, direction: -1 | 1) => {
    if (!activeSubject) return;
    const topic = (activeSubject.topics || []).find((t: any) => t.id === topicId);
    if (!topic) return;
    const qList = [...(topic.questions || [])];
    const targetIdx = qIdx + direction;
    if (targetIdx < 0 || targetIdx >= qList.length) return;
    const temp = qList[qIdx];
    qList[qIdx] = qList[targetIdx];
    qList[targetIdx] = temp;

    const reordered = qList.map((q, i) => ({ ...q, order: i + 1 }));
    const next = subjects.map((s) =>
      s.id === activeSubject.id
        ? {
          ...s,
          topics: (s.topics || []).map((t: any) =>
            t.id === topicId ? { ...t, questions: reordered } : t,
          ),
        }
        : s,
    );
    persistSubjectsLocally(next);

    try {
      await Promise.all([
        adminApi.updateCoreQuestion(reordered[qIdx].id, { order: qIdx + 1 }),
        adminApi.updateCoreQuestion(reordered[targetIdx].id, { order: targetIdx + 1 }),
      ]);
    } catch {
      // local state already updated
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'subject') {
        try {
          await adminApi.deleteCoreSubject(deleteTarget.item.id);
        } catch {
          // fallback
        }
        const next = subjects.filter((s) => s.id !== deleteTarget.item.id);
        persistSubjectsLocally(next);
        if (activeSubjectId === deleteTarget.item.id && next[0]) {
          setActiveSubjectId(next[0].id);
        }
        onNotify(`Deleted subject "${deleteTarget.item.title}"`);
      } else if (deleteTarget.type === 'topic') {
        try {
          await adminApi.deleteCoreTopic(deleteTarget.item.id);
        } catch {
          // fallback
        }
        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).filter((t: any) => t.id !== deleteTarget.item.id),
        }));
        persistSubjectsLocally(next);
        onNotify(`Deleted topic "${deleteTarget.item.title}"`);
      } else {
        try {
          await adminApi.deleteCoreQuestion(deleteTarget.item.id);
        } catch {
          // fallback
        }
        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) => ({
            ...t,
            questions: (t.questions || []).filter((q: any) => q.id !== deleteTarget.item.id),
          })),
        }));
        persistSubjectsLocally(next);
        onNotify(`Deleted question "${deleteTarget.item.title}"`);
      }
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleRestoreDefaults = async () => {
    try {
      setLoading(true);
      const seeded = await adminApi.seedCoreCurriculum();
      if (Array.isArray(seeded) && seeded.length > 0) {
        persistSubjectsLocally(seeded);
        setActiveSubjectId(seeded[0]?.id ?? '');
      } else {
        persistSubjectsLocally(DEFAULT_FALLBACK_SUBJECTS);
        setActiveSubjectId(DEFAULT_FALLBACK_SUBJECTS[0]?.id ?? '');
      }
      onNotify('Default Core CS subjects, topics, tutorials & 5-question quizzes restored!');
    } catch {
      persistSubjectsLocally(DEFAULT_FALLBACK_SUBJECTS);
      setActiveSubjectId(DEFAULT_FALLBACK_SUBJECTS[0]?.id ?? '');
      onNotify('Default Core CS curriculum restored!');
    } finally {
      setLoading(false);
    }
  };

  const totalTopics = subjects.reduce((acc, s) => acc + (s.topics?.length || 0), 0);
  const totalQuestions = subjects.reduce(
    (acc, s) =>
      acc +
      (s.topics?.reduce((tAcc: number, t: any) => tAcc + (t.questions?.length || 0), 0) || 0),
    0,
  );

  const allTopicsFlat = useMemo(() => {
    const arr: Array<{ id: string; title: string; subjectTitle: string }> = [];
    subjects.forEach((s) => {
      (s.topics || []).forEach((t: any) => {
        arr.push({ id: t.id, title: t.title, subjectTitle: s.title });
      });
    });
    return arr;
  }, [subjects]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Core CS (DBMS, OS, CN, OOPs) Tutorials & Topic Mastery Quiz Manager"
        subtitle="Manage Core CS subjects, syllabus topics, W3Schools tutorials, and topic-wise 5-question verification quizzes (default pass: 4/5 = 80%)."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" icon={RotateCcw} onClick={handleRestoreDefaults}>
              Restore Defaults
            </Button>
            <Button variant="secondary" icon={Plus} onClick={openCreateSubjectModal}>
              New Subject
            </Button>
            <Button
              variant="secondary"
              icon={Plus}
              onClick={() => openCreateTopicModal(activeSubject?.id)}
            >
              Add Topic
            </Button>
            <Button
              icon={Plus}
              onClick={() => openCreateQuestionModal(activeSubject?.topics?.[0]?.id)}
            >
              Add Chapter &amp; Quiz
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Database}
          label="Core CS Subjects"
          value={subjects.length}
          sublabel="DBMS, OS, CN & OOPs Pillars"
        />
        <StatCard
          icon={Layers}
          label="Syllabus Topics"
          value={totalTopics}
          sublabel="Expandable curriculum modules"
        />
        <StatCard
          icon={HelpCircle}
          label="Chapters & Verification Quizzes"
          value={totalQuestions}
          sublabel="Default pass: 4/5 right (80%)"
        />
      </div>

      {/* Subject Navigation Tabs + Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {subjects.map((sub) => {
            const isActive = sub.id === activeSubject?.id;
            const qCount = (sub.topics || []).reduce(
              (acc: number, t: any) => acc + (t.questions?.length || 0),
              0,
            );
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setActiveSubjectId(sub.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${isActive
                  ? 'bg-[#0b5c39] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
              >
                {sub.type === 'DBMS' && <Database className="w-3.5 h-3.5" />}
                {sub.type === 'OS' && <Cpu className="w-3.5 h-3.5" />}
                {sub.type === 'CN' && <Network className="w-3.5 h-3.5" />}
                {sub.type === 'OOPS' && <Code2 className="w-3.5 h-3.5" />}
                <span>{sub.title}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                >
                  {qCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter chapters or tags..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#0b5c39]"
            />
          </div>
          {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFilterDiff(d)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${filterDiff === d
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Active Subject Content Area */}
      {!loading && activeSubject && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase">
                  {activeSubject.type}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {activeSubject.title}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  (slug: {activeSubject.slug})
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {activeSubject.description || 'No description provided.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="secondary"
                icon={Edit3}
                onClick={() => openEditSubjectModal(activeSubject)}
              >
                Edit Subject
              </Button>
              <Button
                size="sm"
                icon={Plus}
                onClick={() => openCreateTopicModal(activeSubject.id)}
              >
                Add Topic
              </Button>
              {subjects.length > 1 && (
                <Button
                  size="sm"
                  variant="danger"
                  icon={Trash2}
                  onClick={() => setDeleteTarget({ type: 'subject', item: activeSubject })}
                />
              )}
            </div>
          </div>

          <div className="space-y-4">
            {!activeSubject.topics || activeSubject.topics.length === 0 ? (
              <div className="p-12 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-600">
                  No syllabus topics added yet for {activeSubject.title}.
                </p>
                <Button
                  size="sm"
                  icon={Plus}
                  onClick={() => openCreateTopicModal(activeSubject.id)}
                >
                  Create First Topic
                </Button>
              </div>
            ) : (
              activeSubject.topics.map((topic: any, topicIdx: number) => {
                const filteredQuestions = (topic.questions || []).filter((q: any) => {
                  if (filterDiff !== 'ALL' && (q.difficulty || 'EASY').toUpperCase() !== filterDiff) {
                    return false;
                  }
                  if (searchQuery.trim()) {
                    const qLow = searchQuery.toLowerCase();
                    const note = parseQuestionExplanation(q.explanation, q.title);
                    const inTitle = (q.title || '').toLowerCase().includes(qLow);
                    const inSummary = (note.summary || '').toLowerCase().includes(qLow);
                    const inTags = (note.tags || []).some((t) => t.toLowerCase().includes(qLow));
                    if (!inTitle && !inSummary && !inTags) return false;
                  }
                  return true;
                });

                return (
                  <div
                    key={topic.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
                  >
                    <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                          {topic.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ({topic.questions?.length || 0} chapters)
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleMoveTopic(topicIdx, -1)}
                          disabled={topicIdx === 0}
                          title="Move Topic Up"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveTopic(topicIdx, 1)}
                          disabled={topicIdx === activeSubject.topics.length - 1}
                          title="Move Topic Down"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Edit3}
                          onClick={() => openEditTopicModal(topic)}
                        >
                          Edit Topic
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Plus}
                          onClick={() => openCreateQuestionModal(topic.id)}
                        >
                          Add Chapter
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          icon={Trash2}
                          onClick={() => setDeleteTarget({ type: 'topic', item: topic })}
                        />
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 p-2 sm:p-3">
                      {filteredQuestions.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">
                          No matching chapters in this topic.
                        </div>
                      ) : (
                        filteredQuestions.map((q: any, idx: number) => {
                          const parsedNote = parseQuestionExplanation(q.explanation, q.title);
                          const isExpanded = expandedQuestionId === q.id;
                          const diffUpper = (q.difficulty || 'EASY').toUpperCase();
                          const quizCount = parsedNote.quizQuestions?.length || 5;
                          const reqPass = parsedNote.passThreshold || 4;

                          return (
                            <div
                              key={q.id}
                              className="p-3 hover:bg-slate-50/80 rounded-xl transition-colors space-y-2.5"
                            >
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                  <span className="text-xs font-mono font-bold text-slate-400 w-5 shrink-0">
                                    {idx + 1}.
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedQuestionId(isExpanded ? null : q.id)
                                        }
                                        className="text-left text-xs sm:text-sm font-bold text-slate-900 hover:text-emerald-700 cursor-pointer"
                                      >
                                        {q.title}
                                      </button>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${diffUpper === 'EASY'
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                          : diffUpper === 'MEDIUM'
                                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                                          }`}
                                      >
                                        {diffUpper}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        <Award className="w-3 h-3 text-emerald-600" />
                                        Quiz: {reqPass}/{quizCount} to pass (
                                        {Math.round((reqPass / Math.max(1, quizCount)) * 100)}%)
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                                        <Clock className="w-3 h-3" />
                                        {parsedNote.readTime}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                      {parsedNote.tags.map((tag) => (
                                        <span
                                          key={tag}
                                          className="px-2 py-0.2 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                                        >
                                          {tag}
                                        </span>
                                      ))}
                                      {parsedNote.summary && (
                                        <span className="text-[11px] text-slate-500 line-clamp-1 ml-1">
                                          — {parsedNote.summary}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 self-end lg:self-center flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => handleMoveQuestion(topic.id, idx, -1)}
                                    disabled={idx === 0}
                                    title="Move Chapter Up"
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveQuestion(topic.id, idx, 1)}
                                    disabled={idx === filteredQuestions.length - 1}
                                    title="Move Chapter Down"
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openManageQuizModal(q, topic.id)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-extrabold text-emerald-800 cursor-pointer"
                                  >
                                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Manage Quiz ({quizCount})</span>
                                  </button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    icon={Edit3}
                                    onClick={() => openEditQuestionModal(q, topic.id)}
                                  >
                                    Edit Tutorial
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateQuestion(q, topic.id)}
                                    title="Duplicate Chapter"
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-emerald-700 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    icon={Trash2}
                                    onClick={() =>
                                      setDeleteTarget({ type: 'question', item: q })
                                    }
                                  />
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="ml-6 p-3.5 rounded-xl bg-slate-50 border border-emerald-200/80 space-y-2 text-xs">
                                  <div className="font-bold text-emerald-900 flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>W3Schools Tutorial &amp; Quiz Preview</span>
                                    </span>
                                    <span className="text-[11px] text-emerald-700">
                                      Pass Requirement: {reqPass}/{quizCount} right
                                    </span>
                                  </div>
                                  {parsedNote.summary && (
                                    <p className="text-slate-700 leading-relaxed">
                                      {parsedNote.summary}
                                    </p>
                                  )}
                                  {parsedNote.codeExample?.code && (
                                    <pre className="p-3 rounded-lg bg-slate-900 text-emerald-100 font-mono text-[11px] overflow-x-auto">
                                      {parsedNote.codeExample.code}
                                    </pre>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ── Modal 1: Create / Edit Core CS Subject ── */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? `Edit Subject: ${editingSubject.title}` : 'Create Core CS Subject'}
        subtitle="Manage top-level Core CS subject pillar metadata"
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          {!editingSubject && (
            <FormField label="Subject Pillar Type" required>
              <select
                value={subjectType}
                onChange={(e) => setSubjectType(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
              >
                <option value="DBMS">DBMS (Database Management &amp; SQL)</option>
                <option value="OS">OS (Operating Systems)</option>
                <option value="CN">CN (Computer Networks)</option>
                <option value="OOPS">OOPS (Object-Oriented Programming)</option>
              </select>
            </FormField>
          )}

          <FormField label="Subject Display Title" required>
            <Input
              value={subjectTitle}
              onChange={(e) => {
                setSubjectTitle(e.target.value);
                if (!editingSubject) {
                  setSubjectSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }
              }}
              placeholder="e.g. DBMS & SQL Engine"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="URL Slug" required>
              <Input
                value={subjectSlug}
                onChange={(e) => setSubjectSlug(e.target.value)}
                placeholder="dbms"
                required
              />
            </FormField>
            <FormField label="Display Order">
              <Input
                type="number"
                value={String(subjectOrder)}
                onChange={(e) => setSubjectOrder(Number(e.target.value) || 1)}
              />
            </FormField>
          </div>

          <FormField label="Description">
            <Textarea
              value={subjectDesc}
              onChange={(e) => setSubjectDesc(e.target.value)}
              rows={2}
              placeholder="Indexing, ACID transactions, MVCC concurrency..."
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSubjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingSubject}>
              {editingSubject ? 'Update Subject' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal 2: Create / Edit Syllabus Topic ── */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopic ? 'Edit Syllabus Topic' : 'Add New Syllabus Topic'}
        subtitle="Organize chapters into expandable curriculum modules"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <FormField label="Parent Core CS Subject" required>
            <select
              value={topicSubjectId}
              onChange={(e) => setTopicSubjectId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
              required
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.type})
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Topic Title" required>
            <Input
              value={topicTitle}
              onChange={(e) => {
                setTopicTitle(e.target.value);
                if (!editingTopic) {
                  setTopicSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }
              }}
              placeholder="e.g. Distributed Transactions, Lock Manager & MVCC"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Topic Slug" required>
              <Input
                value={topicSlug}
                onChange={(e) => setTopicSlug(e.target.value)}
                placeholder="distributed-transactions-mvcc"
                required
              />
            </FormField>
            <FormField label="Display Order">
              <Input
                type="number"
                value={String(topicOrder)}
                onChange={(e) => setTopicOrder(Number(e.target.value) || 1)}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingTopic}>
              {editingTopic ? 'Save Topic Changes' : 'Create Topic'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Full-Screen Core CS Chapter, W3Schools Tutorial & Quiz Studio ── */}
      {questionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-50 overflow-y-auto flex flex-col">
          <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={ArrowLeft}
                onClick={() => setQuestionModalOpen(false)}
              >
                Back to Core CS
              </Button>
              <div className="h-6 w-px bg-slate-200 hidden sm:block" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {editingQuestion
                    ? `Edit Chapter: ${questionTitle || editingQuestion.title}`
                    : 'Create Core CS Chapter & W3Schools Tutorial'}
                </h2>
                <p className="text-xs text-slate-500">
                  Structured to match the Student App view (`/dashboard/core/[slug]`) with live preview
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" onClick={() => setQuestionModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                icon={CheckCircle2}
                loading={savingQuestion}
                onClick={(e) => handleSaveQuestion(e as any)}
              >
                {editingQuestion ? 'Save Chapter & Tutorial' : 'Publish Chapter'}
              </Button>
            </div>
          </div>

          <div className="flex-1 max-w-[1440px] w-full mx-auto p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column (7/12): Authoring Form */}
            <form onSubmit={handleSaveQuestion} className="xl:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
              {/* Studio Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setStudioTab('content')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    studioTab === 'content'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>1. Tutorial Content &amp; Code Box</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('quiz')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    studioTab === 'quiz'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>2. Mastery Quiz ({inlineQuizList.length} MCQs)</span>
                </button>
              </div>

              {studioTab === 'content' ? (
                <div className="space-y-4">
                  {/* Target Syllabus Topic + Inline Topic Creator */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Target Syllabus Topic / Module <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowInlineNewTopic((v) => !v)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{showInlineNewTopic ? 'Cancel New Topic' : '+ Add New Topic'}</span>
                      </button>
                    </div>

                    {showInlineNewTopic && (
                      <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2">
                        <Input
                          value={inlineNewTopicTitle}
                          onChange={(e) => setInlineNewTopicTitle(e.target.value)}
                          placeholder="New topic title (e.g. Distributed Transactions & Consensus)"
                          className="flex-1 bg-white"
                        />
                        <Button
                          type="button"
                          size="sm"
                          loading={creatingInlineTopic}
                          onClick={handleInlineCreateTopic}
                        >
                          Create &amp; Select
                        </Button>
                      </div>
                    )}

                    <select
                      value={targetTopicId}
                      onChange={(e) => setTargetTopicId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                      required
                    >
                      {allTopicsFlat.map((t) => (
                        <option key={t.id} value={t.id}>
                          [{t.subjectTitle}] {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <FormField label="Chapter / Subtopic Title" required>
                    <Input
                      value={questionTitle}
                      onChange={(e) => setQuestionTitle(e.target.value)}
                      placeholder="e.g. ACID Properties, Isolation Levels & Concurrency Control"
                      required
                    />
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <FormField label="Difficulty">
                      <select
                        value={questionDiff}
                        onChange={(e) => setQuestionDiff(e.target.value as any)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                      >
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HARD">Hard</option>
                      </select>
                    </FormField>

                    <FormField label="Read Time">
                      <Input
                        value={questionReadTime}
                        onChange={(e) => setQuestionReadTime(e.target.value)}
                        placeholder="5 min"
                      />
                    </FormField>

                    <FormField label="Min Correct to Pass">
                      <Input
                        type="number"
                        value={String(questionPassThreshold)}
                        onChange={(e) => setQuestionPassThreshold(Math.max(1, Number(e.target.value) || 4))}
                        placeholder="4"
                      />
                    </FormField>

                    <FormField label="Tags (comma-sep)">
                      <Input
                        value={questionTags}
                        onChange={(e) => setQuestionTags(e.target.value)}
                        placeholder="ACID, MVCC"
                      />
                    </FormField>
                  </div>

                  <FormField label="Concept Overview Summary (Top Banner)">
                    <Textarea
                      value={questionSummary}
                      onChange={(e) => setQuestionSummary(e.target.value)}
                      rows={2}
                      placeholder="Concise 1-2 sentence overview displayed in the top summary banner..."
                    />
                  </FormField>

                  <FormField
                    label="Detailed W3Schools Explanation Paragraphs"
                    hint="Separate paragraphs with a blank line (Enter twice). Rendered as deep-dive tutorial sections in the Student App."
                  >
                    <Textarea
                      value={questionDetailedExplanation}
                      onChange={(e) => setQuestionDetailedExplanation(e.target.value)}
                      rows={5}
                      placeholder={
                        'Paragraph 1: Explain the core mechanism and why it matters...\n\nParagraph 2: Walk through how real-world engines like PostgreSQL or Linux implement it...'
                      }
                    />
                  </FormField>

                  <FormField label="Key Technical Takeaways (One bullet per line)">
                    <Textarea
                      value={questionKeyPoints}
                      onChange={(e) => setQuestionKeyPoints(e.target.value)}
                      rows={3}
                      placeholder={
                        'Read Committed prevents dirty reads using row snapshots.\nRepeatable Read prevents non-repeatable reads.\nMVCC ensures readers never block writers.'
                      }
                    />
                  </FormField>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="text-xs font-extrabold text-slate-800">
                      W3Schools-Style Code / Architecture Example Box
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <FormField label="Example Box Title">
                          <Input
                            value={questionCodeTitle}
                            onChange={(e) => setQuestionCodeTitle(e.target.value)}
                            placeholder="SQL Example: Atomic Bank Transfer"
                          />
                        </FormField>
                      </div>
                      <FormField label="Language">
                        <select
                          value={questionCodeLang}
                          onChange={(e) => setQuestionCodeLang(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                        >
                          <option value="sql">SQL</option>
                          <option value="cpp">C / C++</option>
                          <option value="java">Java</option>
                          <option value="python">Python</option>
                          <option value="typescript">TypeScript / JS</option>
                          <option value="text">Architecture Diagram / Text</option>
                        </select>
                      </FormField>
                    </div>

                    <FormField label="Code / Architecture Snippet">
                      <Textarea
                        value={questionCodeBody}
                        onChange={(e) => setQuestionCodeBody(e.target.value)}
                        rows={5}
                        placeholder="SELECT * FROM orders WHERE user_id = 101;"
                        className="font-mono text-xs bg-slate-950 text-emerald-300 border-slate-800"
                      />
                    </FormField>

                    <FormField label="Expected Output / Execution Trace">
                      <Textarea
                        value={questionCodeOutput}
                        onChange={(e) => setQuestionCodeOutput(e.target.value)}
                        rows={2}
                        placeholder="Index Only Scan using idx_orders_user (Execution Time: 0.08 ms)"
                        className="font-mono text-xs"
                      />
                    </FormField>
                  </div>

                  <FormField label="Interviewer Pro-Tip">
                    <Input
                      value={questionInterviewTip}
                      onChange={(e) => setQuestionInterviewTip(e.target.value)}
                      placeholder="e.g. Always contrast pessimistic SELECT FOR UPDATE with optimistic version columns."
                    />
                  </FormField>
                </div>
              ) : (
                /* Studio Tab 2: Inline Mastery Quiz Builder */
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-emerald-900">
                      <strong>Mastery Quiz ({inlineQuizList.length} MCQs)</strong> — Student must get{' '}
                      <strong>{questionPassThreshold}</strong> / {inlineQuizList.length} right to complete this chapter.
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      icon={Plus}
                      onClick={() =>
                        setInlineQuizList((prev) => [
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

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {inlineQuizList.map((mcq, qIdx) => (
                      <div key={mcq.id || qIdx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-emerald-800">MCQ #{qIdx + 1}</span>
                          {inlineQuizList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setInlineQuizList((prev) => prev.filter((_, i) => i !== qIdx))}
                              className="text-xs text-rose-600 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <Input
                          value={mcq.question}
                          onChange={(e) =>
                            setInlineQuizList((prev) =>
                              prev.map((m, i) => (i === qIdx ? { ...m, question: e.target.value } : m)),
                            )
                          }
                          placeholder="Enter quiz question..."
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {mcq.options.map((opt, oIdx) => {
                            const isCorrect = mcq.correctIndex === oIdx;
                            const letter = String.fromCharCode(65 + oIdx);
                            return (
                              <div
                                key={oIdx}
                                className={`flex items-center gap-2 p-1.5 rounded-xl border ${
                                  isCorrect ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-white'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInlineQuizList((prev) =>
                                      prev.map((m, i) => (i === qIdx ? { ...m, correctIndex: oIdx } : m)),
                                    )
                                  }
                                  className={`w-6 h-6 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                                    isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {letter}
                                </button>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) =>
                                    setInlineQuizList((prev) =>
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
                            setInlineQuizList((prev) =>
                              prev.map((m, i) => (i === qIdx ? { ...m, explanation: e.target.value } : m)),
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

            {/* Right Column (5/12): Live Student App Preview */}
            <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Student App Preview</span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono">/dashboard/core/[slug]</span>
              </div>

              <div className="space-y-4 max-h-[calc(100vh-12rem)] overflow-y-auto pr-1">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      {questionDiff}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                      <Clock className="w-3 h-3" />
                      {questionReadTime || '5 min'}
                    </span>
                    {questionTags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((tag, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">
                          #{tag}
                        </span>
                      ))}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {questionTitle || 'Chapter Title Preview'}
                  </h3>
                </div>

                {questionSummary && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-700 leading-relaxed">
                    {questionSummary}
                  </div>
                )}

                {questionDetailedExplanation.trim() && (
                  <div className="space-y-2">
                    {questionDetailedExplanation
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((para, idx) => (
                        <p key={idx} className="text-xs text-slate-700 leading-relaxed">
                          {para}
                        </p>
                      ))}
                  </div>
                )}

                {questionKeyPoints.trim() && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider">
                      Key Technical Takeaways
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                      {questionKeyPoints
                        .split('\n')
                        .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
                        .filter(Boolean)
                        .map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                    </ul>
                  </div>
                )}

                {questionCodeBody.trim() && (
                  <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100">
                    <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5" />
                        {questionCodeTitle || 'Example'}
                      </span>
                      <span className="uppercase font-mono text-slate-400">{questionCodeLang}</span>
                    </div>
                    <pre className="p-3.5 text-[11px] font-mono overflow-x-auto text-emerald-200">
                      <code>{questionCodeBody}</code>
                    </pre>
                    {questionCodeOutput.trim() && (
                      <div className="px-3.5 py-2 bg-slate-900/70 border-t border-slate-800 text-[11px] font-mono text-slate-300">
                        <span className="text-slate-400">Output: </span>
                        {questionCodeOutput}
                      </div>
                    )}
                  </div>
                )}

                {questionInterviewTip.trim() && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-[11px] uppercase tracking-wider text-amber-800">
                        Interviewer Pro-Tip
                      </strong>
                      {questionInterviewTip}
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
                  <span>Mastery Quiz Configured</span>
                  <span className="font-bold text-slate-900">
                    {inlineQuizList.length} MCQs • Pass ≥ {questionPassThreshold}/{inlineQuizList.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal 4: Topic-Wise Verification Quiz Manager (Add / Modify / Delete MCQs & Pass Threshold) ── */}
      <Modal
        open={quizModalOpen}
        onClose={() => setQuizModalOpen(false)}
        title={`Topic Verification Quiz Manager: ${quizTargetQuestion?.title || ''}`}
        subtitle="Add, modify, or delete multiple-choice verification questions and set how many correct answers mark the topic as Completed (default: 4)."
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuizModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePersistTopicQuiz} loading={savingQuiz}>
              Save Quiz &amp; Pass Threshold ({quizPassThreshold}/{quizList.length})
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Pass Threshold Configuration Banner */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Topic Completion Pass Requirement</span>
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Students must answer at least <strong>{quizPassThreshold}</strong> out of{' '}
                <strong>{quizList.length}</strong> questions right (
                <strong>
                  {Math.round((quizPassThreshold / Math.max(1, quizList.length)) * 100)}%
                </strong>
                ) to mark this topic as Completed.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-emerald-900">Min Correct Needed:</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, quizList.length)}
                value={quizPassThreshold}
                onChange={(e) =>
                  setQuizPassThreshold(
                    Math.min(
                      Math.max(1, quizList.length),
                      Math.max(1, Number(e.target.value) || 4),
                    ),
                  )
                }
                className="w-16 h-9 px-2.5 rounded-xl border border-emerald-300 bg-white text-center text-xs font-extrabold text-emerald-950 focus:outline-none focus:border-[#0b5c39]"
              />
              <span className="text-xs font-bold text-emerald-800">/ {quizList.length}</span>
            </div>
          </div>

          {/* Existing Quiz Questions List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Configured Topic Quiz Questions ({quizList.length})
              </span>
              {editingMcqId && (
                <button
                  type="button"
                  onClick={resetMcqEditor}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  + Switch to Add New Question
                </button>
              )}
            </div>

            {quizList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 rounded-2xl border border-slate-200">
                No quiz questions configured. Use the form below to add questions.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {quizList.map((mcq, i) => (
                  <div
                    key={mcq.id}
                    className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${editingMcqId === mcq.id
                      ? 'bg-emerald-50/70 border-emerald-400'
                      : 'bg-white border-slate-200'
                      }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900">
                        Q{i + 1}. {mcq.question}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                        {mcq.options.map((opt, oIdx) => (
                          <span
                            key={oIdx}
                            className={`truncate flex items-center gap-1 ${oIdx === mcq.correctIndex
                              ? 'text-emerald-700 font-bold'
                              : 'text-slate-500'
                              }`}
                          >
                            {oIdx === mcq.correctIndex && (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            )}
                            <span>
                              {String.fromCharCode(65 + oIdx)}: {opt}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Edit3}
                        onClick={() => handleEditMcqItem(mcq)}
                      >
                        Modify
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        icon={Trash2}
                        onClick={() => handleDeleteMcqFromDraftList(mcq.id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add / Modify Quiz Question Form */}
          <form
            onSubmit={handleSaveMcqToDraftList}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3"
          >
            <div className="text-xs font-extrabold text-slate-900">
              {editingMcqId
                ? 'Modify Selected Quiz Question'
                : 'Add New Quiz Question to Topic'}
            </div>

            <FormField label="Question Prompt" required>
              <Input
                value={mcqPrompt}
                onChange={(e) => setMcqPrompt(e.target.value)}
                placeholder="e.g. Which isolation level prevents Dirty Reads in SQL transactions?"
                required
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Option A" required>
                <Input
                  value={mcqOpt0}
                  onChange={(e) => setMcqOpt0(e.target.value)}
                  placeholder="Option A text"
                  required
                />
              </FormField>
              <FormField label="Option B" required>
                <Input
                  value={mcqOpt1}
                  onChange={(e) => setMcqOpt1(e.target.value)}
                  placeholder="Option B text"
                  required
                />
              </FormField>
              <FormField label="Option C" required>
                <Input
                  value={mcqOpt2}
                  onChange={(e) => setMcqOpt2(e.target.value)}
                  placeholder="Option C text"
                  required
                />
              </FormField>
              <FormField label="Option D" required>
                <Input
                  value={mcqOpt3}
                  onChange={(e) => setMcqOpt3(e.target.value)}
                  placeholder="Option D text"
                  required
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label="Correct Option">
                <select
                  value={mcqCorrectIdx}
                  onChange={(e) => setMcqCorrectIdx(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                >
                  <option value={0}>Option A is Correct</option>
                  <option value={1}>Option B is Correct</option>
                  <option value={2}>Option C is Correct</option>
                  <option value={3}>Option D is Correct</option>
                </select>
              </FormField>

              <div className="sm:col-span-2">
                <FormField label="Answer Explanation">
                  <Input
                    value={mcqExplanation}
                    onChange={(e) => setMcqExplanation(e.target.value)}
                    placeholder="Why this option is correct (shown after quiz submission)..."
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {editingMcqId && (
                <Button variant="secondary" size="sm" onClick={resetMcqEditor}>
                  Cancel Edit
                </Button>
              )}
              <Button type="submit" size="sm" icon={Plus}>
                {editingMcqId ? 'Update Quiz Question' : 'Add Question to Topic Quiz'}
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteTarget?.type === 'subject'
          ? 'Core CS Subject'
          : deleteTarget?.type === 'topic'
            ? 'Syllabus Topic'
            : 'Chapter'
          }?`}
        description={`Are you sure you want to permanently delete "${deleteTarget?.item?.title}"?`}
      />
    </div>
  );
}
