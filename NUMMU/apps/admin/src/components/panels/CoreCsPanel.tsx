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
  Award,
  CheckCircle2,
  Upload,
  FolderTree,
  Download,
} from 'lucide-react';
import { adminApi, type Difficulty } from '@/lib/api';
import {
  DEFAULT_FALLBACK_SUBJECTS,
  LOCAL_CORE_CACHE_KEY,
  buildDefaultAdminQuiz,
  buildSubjectDescriptionWithTopicMeta,
  hydrateSubjectWithMeta,
  parseQuestionExplanation,
  serializeStructuredNote,
  slugifyCoreText,
  type AdminQuizMcq,
  type CoreCustomField,
} from '@/lib/core-cs-defaults';
import type { CoreSubjectPillar, StagedBulkCoreItem } from '@/lib/core-cs-parser';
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
import { CoreTopicModal, type TopicFormPayload } from './core-cs/CoreTopicModal';
import { CoreStructureModal } from './core-cs/CoreStructureModal';
import { CoreChapterStudio, type ChapterStudioSavePayload } from './core-cs/CoreChapterStudio';
import { CoreBulkUploadStudio } from './core-cs/CoreBulkUploadStudio';

const CANONICAL_SUBJECT_TITLES: Record<string, string> = {
  DBMS: 'DBMS & SQL Engine',
  OS: 'Operating Systems',
  CN: 'Computer Networks',
  OOPS: 'OOPs & Low-Level CS',
};

function sanitizeSubjectsList(rawSubjects: any[]): any[] {
  return (rawSubjects || []).map((rawSubj) => {
    const hydrated = hydrateSubjectWithMeta(rawSubj);
    // Clean up legacy numbered topic-style subject titles (e.g. "1. DBMS & SQL (...) (DBMS)")
    let cleanTitle = String(hydrated.title || '').trim();
    if (/^\d+\.\s+/.test(cleanTitle) && hydrated.type && CANONICAL_SUBJECT_TITLES[hydrated.type]) {
      cleanTitle = CANONICAL_SUBJECT_TITLES[hydrated.type]!;
    }
    return {
      ...hydrated,
      title: cleanTitle || CANONICAL_SUBJECT_TITLES[hydrated.type] || 'Core CS Subject',
    };
  });
}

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
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Quick Single Content Picker + Multi-Select Checkboxes on Existing Chapters
  const [quickModifyKey, setQuickModifyKey] = useState<string>('');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [bulkMoveTargetTopicId, setBulkMoveTargetTopicId] = useState<string>('');
  const [bulkApplyingExisting, setBulkApplyingExisting] = useState(false);

  // Subject Modal State (Create / Edit Subject + Custom Fields)
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [savingSubject, setSavingSubject] = useState(false);
  const [subjectType, setSubjectType] = useState<CoreSubjectPillar>('DBMS');
  const [subjectTitle, setSubjectTitle] = useState('');
  const [subjectSubtitle, setSubjectSubtitle] = useState('');
  const [subjectSlug, setSubjectSlug] = useState('');
  const [subjectDesc, setSubjectDesc] = useState('');
  const [subjectOrder, setSubjectOrder] = useState<number>(1);
  const [subjectStatus, setSubjectStatus] = useState<'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('PUBLISHED');
  const [subjectCustomFields, setSubjectCustomFields] = useState<CoreCustomField[]>([]);

  // Topic Modal State (Create / Edit Syllabus Topic + Custom Fields)
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any | null>(null);
  const [defaultTopicSubjectId, setDefaultTopicSubjectId] = useState<string>('');
  const [savingTopic, setSavingTopic] = useState(false);

  // Curriculum Structure Modal State
  const [structureModalOpen, setStructureModalOpen] = useState(false);
  const [savingStructure, setSavingStructure] = useState(false);

  // Chapter Studio State (Create / Modify Single Chapter + Structure + Custom Fields)
  const [chapterStudioOpen, setChapterStudioOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any | null>(null);
  const [studioDefaultTopicId, setStudioDefaultTopicId] = useState<string>('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Bulk Upload Studio State (DOCX / DOC / PDF / JSON)
  const [bulkStudioOpen, setBulkStudioOpen] = useState(false);

  // Topic Quiz Manager Modal State
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [quizTargetQuestion, setQuizTargetQuestion] = useState<any | null>(null);
  const [quizTargetTopicId, setQuizTargetTopicId] = useState('');
  const [quizList, setQuizList] = useState<AdminQuizMcq[]>([]);
  const [quizPassThreshold, setQuizPassThreshold] = useState<number>(4);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [editingMcqId, setEditingMcqId] = useState<string | null>(null);
  const [mcqPrompt, setMcqPrompt] = useState('');
  const [mcqOpt0, setMcqOpt0] = useState('');
  const [mcqOpt1, setMcqOpt1] = useState('');
  const [mcqOpt2, setMcqOpt2] = useState('');
  const [mcqOpt3, setMcqOpt3] = useState('');
  const [mcqCorrectIdx, setMcqCorrectIdx] = useState<number>(0);
  const [mcqExplanation, setMcqExplanation] = useState('');

  // Delete Confirmation Target
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'subject' | 'topic' | 'question' | 'bulk_questions';
    item: any;
  } | null>(null);

  const persistSubjectsLocally = (nextRaw: any[]) => {
    const cleaned = sanitizeSubjectsList(nextRaw);
    setSubjects(cleaned);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCAL_CORE_CACHE_KEY, JSON.stringify(cleaned));
        window.localStorage.removeItem('numu_core_cs_topics_v2');
      } catch {
        // ignore quota errors
      }
    }
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getCoreSubjects();
      if (Array.isArray(data) && data.length > 0) {
        const hydrated = sanitizeSubjectsList(data);
        persistSubjectsLocally(hydrated);
        setActiveSubjectId((prev) =>
          prev && hydrated.some((s) => s.id === prev) ? prev : hydrated[0]?.id ?? '',
        );
      } else {
        let fallback: any[] = DEFAULT_FALLBACK_SUBJECTS;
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
        const hydrated = sanitizeSubjectsList(fallback);
        persistSubjectsLocally(hydrated);
        setActiveSubjectId((prev) =>
          prev && hydrated.some((s) => s.id === prev) ? prev : hydrated[0]?.id ?? '',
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

  const allChaptersCatalog = useMemo(() => {
    const list: Array<{
      question: any;
      topic: any;
      subject: any;
    }> = [];
    subjects.forEach((s) => {
      (s.topics || []).forEach((t: any) => {
        (t.questions || []).forEach((q: any) => {
          list.push({ question: q, topic: t, subject: s });
        });
      });
    });
    return list;
  }, [subjects]);

  // ── Subject Modal Handlers ─────────────────────────────────────────────────

  const openCreateSubjectModal = () => {
    setEditingSubject(null);
    setSubjectType('DBMS');
    setSubjectTitle('');
    setSubjectSubtitle('');
    setSubjectSlug('');
    setSubjectDesc('');
    setSubjectOrder(subjects.length + 1);
    setSubjectStatus('PUBLISHED');
    setSubjectCustomFields([]);
    setSubjectModalOpen(true);
  };

  const openEditSubjectModal = (subj: any) => {
    setEditingSubject(subj);
    setSubjectType((subj.type || 'DBMS') as CoreSubjectPillar);
    setSubjectTitle(subj.title || '');
    setSubjectSubtitle(subj.subtitle || '');
    setSubjectSlug(subj.slug || '');
    setSubjectDesc(subj.description || '');
    setSubjectOrder(subj.order ?? 1);
    setSubjectStatus(subj.status || 'PUBLISHED');
    setSubjectCustomFields(Array.isArray(subj.customFields) ? [...subj.customFields] : []);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectTitle.trim()) return;
    const cleanSlug = slugifyCoreText(subjectSlug || subjectTitle);
    const cleanedCustom = subjectCustomFields.filter((cf) => cf.label.trim() || cf.value.trim());

    try {
      setSavingSubject(true);
      if (editingSubject) {
        try {
          await adminApi.updateCoreSubject(editingSubject.id, {
            slug: cleanSlug,
            title: subjectTitle.trim(),
            subtitle: subjectSubtitle.trim(),
            description: subjectDesc.trim(),
            order: Number(subjectOrder) || 1,
            status: subjectStatus,
            customFields: cleanedCustom,
          });
        } catch {
          // offline fallback
        }
        const next = subjects.map((s) =>
          s.id === editingSubject.id
            ? {
                ...s,
                title: subjectTitle.trim(),
                subtitle: subjectSubtitle.trim(),
                slug: cleanSlug,
                description: subjectDesc.trim(),
                order: Number(subjectOrder) || 1,
                status: subjectStatus,
                customFields: cleanedCustom,
              }
            : s,
        );
        persistSubjectsLocally(next);
        onNotify(`Updated Core CS subject "${subjectTitle.trim()}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreSubject({
            slug: cleanSlug,
            type: subjectType,
            title: subjectTitle.trim(),
            subtitle: subjectSubtitle.trim(),
            description: subjectDesc.trim(),
            order: Number(subjectOrder) || subjects.length + 1,
            status: subjectStatus,
            customFields: cleanedCustom,
          });
        } catch {
          // offline fallback
        }
        const newSubj = {
          id: created?.id || `subj-${Date.now()}`,
          slug: cleanSlug,
          type: subjectType,
          title: subjectTitle.trim(),
          subtitle: subjectSubtitle.trim(),
          description: subjectDesc.trim(),
          order: Number(subjectOrder) || subjects.length + 1,
          status: subjectStatus,
          customFields: cleanedCustom,
          topics: created?.topics || [],
        };
        const existsIdx = subjects.findIndex((s) => s.type === subjectType);
        const next =
          existsIdx >= 0
            ? subjects.map((s, idx) => (idx === existsIdx ? { ...s, ...newSubj, topics: s.topics } : s))
            : [...subjects, newSubj];
        persistSubjectsLocally(next);
        setActiveSubjectId(existsIdx >= 0 ? subjects[existsIdx].id : newSubj.id);
        onNotify(`Saved Core CS subject "${subjectTitle.trim()}"`);
      }
      setSubjectModalOpen(false);
    } finally {
      setSavingSubject(false);
    }
  };

  // ── Syllabus Topic Modal Handlers ──────────────────────────────────────────

  const openCreateTopicModal = (subjId?: string) => {
    setEditingTopic(null);
    setDefaultTopicSubjectId(subjId || activeSubject?.id || subjects[0]?.id || '');
    setTopicModalOpen(true);
  };

  const openEditTopicModal = (topic: any) => {
    setEditingTopic(topic);
    setDefaultTopicSubjectId(topic.subjectId || activeSubject?.id || '');
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (payload: TopicFormPayload) => {
    try {
      setSavingTopic(true);
      if (editingTopic) {
        try {
          await adminApi.updateCoreTopic(editingTopic.id, payload);
        } catch {
          // offline fallback
        }
        const updatedTopic = {
          ...editingTopic,
          ...payload,
        };
        const next = subjects.map((s) => {
          const without = (s.topics || []).filter((t: any) => t.id !== editingTopic.id);
          if (s.id === payload.subjectId) {
            return {
              ...s,
              topics: [...without, updatedTopic].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
            };
          }
          return { ...s, topics: without };
        });
        persistSubjectsLocally(next);
        onNotify(`Updated syllabus topic "${payload.title}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreTopic(payload);
        } catch {
          // offline fallback
        }
        const newTopic = {
          id: created?.id || `topic-${Date.now()}`,
          ...payload,
          questions: [],
        };
        const next = subjects.map((s) =>
          s.id === payload.subjectId
            ? {
                ...s,
                topics: [...(s.topics || []), newTopic].sort(
                  (a, b) => (a.order ?? 0) - (b.order ?? 0),
                ),
              }
            : s,
        );
        persistSubjectsLocally(next);
        onNotify(`Created syllabus topic "${payload.title}"`);
      }
      setTopicModalOpen(false);
    } finally {
      setSavingTopic(false);
    }
  };

  // ── Chapter Studio Handlers (Create / Modify Single Content) ───────────────

  const openCreateChapterStudio = (topicId?: string) => {
    setEditingQuestion(null);
    setStudioDefaultTopicId(
      topicId || activeSubject?.topics?.[0]?.id || allTopicsFlat[0]?.id || '',
    );
    setChapterStudioOpen(true);
  };

  const openEditChapterStudio = (question: any, topicId: string) => {
    setEditingQuestion(question);
    setStudioDefaultTopicId(question.topicId || topicId);
    setChapterStudioOpen(true);
  };

  const handleInlineCreateTopicFromStudio = async (
    subjectId: string,
    topicTitle: string,
  ): Promise<string | null> => {
    const cleanSlug = slugifyCoreText(topicTitle);
    const subj = subjects.find((s) => s.id === subjectId);
    const order = (subj?.topics?.length || 0) + 1;
    let created: any = null;
    try {
      created = await adminApi.createCoreTopic({
        subjectId,
        title: topicTitle,
        slug: cleanSlug,
        order,
      });
    } catch {
      // offline fallback
    }
    const newTopic = {
      id: created?.id || `topic-${Date.now()}`,
      subjectId,
      title: topicTitle,
      slug: cleanSlug,
      order,
      status: 'PUBLISHED',
      difficulty: 'MIXED',
      estimatedDuration: '30 min',
      description: '',
      tags: [],
      prerequisites: [],
      learningOutcomes: [],
      customFields: [],
      questions: [],
    };
    const next = subjects.map((s) =>
      s.id === subjectId ? { ...s, topics: [...(s.topics || []), newTopic] } : s,
    );
    persistSubjectsLocally(next);
    onNotify(`Created topic "${topicTitle}"`);
    return newTopic.id;
  };

  const handleSaveChapterFromStudio = async (payload: ChapterStudioSavePayload) => {
    try {
      setSavingQuestion(true);
      if (editingQuestion) {
        try {
          await adminApi.updateCoreQuestion(editingQuestion.id, {
            topicId: payload.topicId,
            title: payload.title,
            difficulty: payload.difficulty as Difficulty,
            explanation: payload.serializedExplanation,
          });
        } catch {
          // offline fallback
        }
        const updatedQ = {
          ...editingQuestion,
          topicId: payload.topicId,
          title: payload.title,
          difficulty: payload.difficulty,
          explanation: payload.serializedExplanation,
        };
        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) => {
            const without = (t.questions || []).filter((q: any) => q.id !== editingQuestion.id);
            if (t.id === payload.topicId) {
              return { ...t, questions: [...without, updatedQ] };
            }
            return { ...t, questions: without };
          }),
        }));
        persistSubjectsLocally(next);
        onNotify(`Saved chapter "${payload.title}"`);
      } else {
        let created: any = null;
        try {
          created = await adminApi.createCoreQuestion({
            topicId: payload.topicId,
            title: payload.title,
            difficulty: payload.difficulty as Difficulty,
            explanation: payload.serializedExplanation,
          });
        } catch {
          // offline fallback
        }
        const newQ = {
          id: created?.id || `q-${Date.now()}`,
          topicId: payload.topicId,
          title: payload.title,
          difficulty: payload.difficulty,
          explanation: payload.serializedExplanation,
          order: created?.order ?? 99,
        };
        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) =>
            t.id === payload.topicId
              ? { ...t, questions: [...(t.questions || []), newQ] }
              : t,
          ),
        }));
        persistSubjectsLocally(next);
        onNotify(`Published new chapter "${payload.title}"`);
      }
      setChapterStudioOpen(false);
    } finally {
      setSavingQuestion(false);
    }
  };

  // ── Bulk Import Execution (DOC / PDF / JSON -> Backend + Local Sync) ───────

  const handleExecuteBulkImport = async (
    itemsToImport: StagedBulkCoreItem[],
    duplicateMode: 'update' | 'skip' | 'create_copy',
    keepStudioOpen = false,
  ) => {
    const apiPayloadItems = itemsToImport.map((it, idx) => ({
      subjectType: it.subjectType,
      subjectTitle: it.subjectTitle,
      topicId: it.topicId,
      topicSlug: it.topicSlug,
      topicTitle: it.topicTitle,
      topicDescription: it.topicDescription,
      existingQuestionId: it.existingQuestionId,
      title: it.title,
      difficulty: it.difficulty,
      order: it.order ?? idx + 1,
      explanation: serializeStructuredNote({
        title: it.title,
        slug: it.slug,
        status: it.status,
        xpReward: it.xpReward,
        prerequisites: it.prerequisites,
        readTime: it.readTime,
        tags: it.tags,
        summary: it.summary,
        detailedExplanation: it.detailedExplanation,
        keyPoints: it.keyPoints,
        codeExamples: it.codeExamples,
        comparisonTables: it.comparisonTables,
        interviewTip: it.interviewTip,
        customFields: it.customFields,
        contentSections: it.contentSections,
        passThreshold: it.passThreshold,
        quizQuestions: it.quizQuestions,
      }),
    }));

    try {
      const res = await adminApi.bulkImportCoreItems({
        items: apiPayloadItems,
        duplicateMode,
      });
      if (res?.subjects && Array.isArray(res.subjects) && res.subjects.length > 0) {
        persistSubjectsLocally(res.subjects);
        onNotify(
          `Imported ${res.importedCount} new, updated ${res.updatedCount}, created ${res.createdTopicsCount} topic(s)!`,
        );
        if (!keepStudioOpen) setBulkStudioOpen(false);
        return;
      }
    } catch {
      // Offline / local stateful fallback import
    }

    // Stateful local fallback merge so bulk upload works even when DB is offline
    const workingSubjects: any[] = JSON.parse(JSON.stringify(subjects));
    let imported = 0;
    let updated = 0;
    let createdTopics = 0;

    apiPayloadItems.forEach((row, idx) => {
      let subj = workingSubjects.find((s) => s.type === row.subjectType);
      if (!subj) {
        subj = {
          id: `subj-${row.subjectType.toLowerCase()}-${Date.now()}`,
          slug: row.subjectType.toLowerCase(),
          type: row.subjectType,
          title: row.subjectTitle || CANONICAL_SUBJECT_TITLES[row.subjectType] || row.subjectType,
          description: '',
          order: workingSubjects.length + 1,
          status: 'PUBLISHED',
          topics: [],
        };
        workingSubjects.push(subj);
      }

      let topic = (subj.topics || []).find(
        (t: any) =>
          (row.topicId && t.id === row.topicId) ||
          (t.slug || '').toLowerCase() === row.topicSlug.toLowerCase() ||
          (t.title || '').trim().toLowerCase() === row.topicTitle.trim().toLowerCase(),
      );

      if (!topic) {
        topic = {
          id: `topic-bulk-${Date.now()}-${idx}`,
          subjectId: subj.id,
          slug: row.topicSlug || slugifyCoreText(row.topicTitle),
          title: row.topicTitle,
          description: row.topicDescription || '',
          estimatedDuration: '30 min',
          difficulty: 'MIXED',
          status: 'PUBLISHED',
          tags: [row.subjectType],
          order: (subj.topics?.length || 0) + 1,
          questions: [],
        };
        subj.topics = [...(subj.topics || []), topic];
        createdTopics++;
      }

      const existingIdx = (topic.questions || []).findIndex(
        (q: any) =>
          (row.existingQuestionId && q.id === row.existingQuestionId) ||
          (q.title || '').trim().toLowerCase() === row.title.trim().toLowerCase(),
      );

      if (existingIdx >= 0) {
        if (duplicateMode === 'skip' && !row.existingQuestionId) return;
        if (duplicateMode === 'update' || row.existingQuestionId) {
          topic.questions[existingIdx] = {
            ...topic.questions[existingIdx],
            title: row.title,
            difficulty: row.difficulty,
            explanation: row.explanation,
          };
          updated++;
          return;
        }
      }

      topic.questions = [
        ...(topic.questions || []),
        {
          id: `q-bulk-${Date.now()}-${idx}`,
          topicId: topic.id,
          title:
            existingIdx >= 0 && duplicateMode === 'create_copy'
              ? `${row.title} (Copy)`
              : row.title,
          difficulty: row.difficulty,
          explanation: row.explanation,
          order: (topic.questions?.length || 0) + 1,
        },
      ];
      imported++;
    });

    persistSubjectsLocally(workingSubjects);
    onNotify(
      `Bulk import complete: ${imported} added, ${updated} updated, ${createdTopics} new topic(s)!`,
    );
    if (!keepStudioOpen) setBulkStudioOpen(false);
  };

  // ── Structure Reorganization Save Handler ──────────────────────────────────

  const handleSaveStructure = async (
    nextSubjects: any[],
    diffPayload: { topics: any[]; questions: any[] },
  ) => {
    try {
      setSavingStructure(true);
      try {
        const refreshed = await adminApi.reorderCoreStructure(diffPayload);
        if (Array.isArray(refreshed) && refreshed.length > 0) {
          persistSubjectsLocally(refreshed);
          setStructureModalOpen(false);
          onNotify('Saved Core CS curriculum structure!');
          return;
        }
      } catch {
        // offline fallback
      }
      persistSubjectsLocally(nextSubjects);
      setStructureModalOpen(false);
      onNotify('Saved Core CS curriculum structure!');
    } finally {
      setSavingStructure(false);
    }
  };

  // ── Bulk Actions on Existing Selected Chapters ─────────────────────────────

  const toggleSelectQuestion = (qId: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  };

  const handleBulkUpdateExistingQuestions = async (patch: {
    moveToTopicId?: string;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
    status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  }) => {
    if (selectedQuestionIds.length === 0) return;
    const selectedSet = new Set(selectedQuestionIds);

    try {
      setBulkApplyingExisting(true);
      const questionsDiff: any[] = [];
      let movedItems: any[] = [];

      let nextSubjects = subjects.map((s) => ({
        ...s,
        topics: (s.topics || []).map((t: any) => {
          const updatedQs = (t.questions || []).map((q: any) => {
            if (!selectedSet.has(q.id)) return q;
            const parsed = parseQuestionExplanation(q.explanation, q.title);
            const nextExp = patch.status
              ? serializeStructuredNote({ ...parsed, title: q.title, status: patch.status })
              : q.explanation;
            const nextDiff = patch.difficulty || q.difficulty;
            const nextTopicId = patch.moveToTopicId || t.id;

            questionsDiff.push({
              id: q.id,
              topicId: nextTopicId,
              difficulty: nextDiff,
              explanation: nextExp,
            });

            const updatedObj = {
              ...q,
              topicId: nextTopicId,
              difficulty: nextDiff,
              explanation: nextExp,
            };
            if (patch.moveToTopicId && patch.moveToTopicId !== t.id) {
              movedItems.push(updatedObj);
            }
            return updatedObj;
          });

          if (patch.moveToTopicId && patch.moveToTopicId !== t.id) {
            return {
              ...t,
              questions: updatedQs.filter((q: any) => !selectedSet.has(q.id)),
            };
          }
          return { ...t, questions: updatedQs };
        }),
      }));

      if (patch.moveToTopicId && movedItems.length > 0) {
        nextSubjects = nextSubjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) =>
            t.id === patch.moveToTopicId
              ? { ...t, questions: [...(t.questions || []), ...movedItems] }
              : t,
          ),
        }));
      }

      try {
        await adminApi.reorderCoreStructure({ questions: questionsDiff });
      } catch {
        // offline fallback already applied
      }

      persistSubjectsLocally(nextSubjects);
      setSelectedQuestionIds([]);
      setBulkMoveTargetTopicId('');
      onNotify(`Updated ${questionsDiff.length} selected chapter(s)`);
    } finally {
      setBulkApplyingExisting(false);
    }
  };

  const handleExportSelectedOrSubjectJson = (onlySelected = false) => {
    if (typeof window === 'undefined') return;
    const selectedSet = new Set(selectedQuestionIds);
    const exportRows: any[] = [];

    subjects.forEach((s) => {
      if (!onlySelected && activeSubject && s.id !== activeSubject.id) return;
      (s.topics || []).forEach((t: any) => {
        (t.questions || []).forEach((q: any) => {
          if (onlySelected && !selectedSet.has(q.id)) return;
          const parsed = parseQuestionExplanation(q.explanation, q.title);
          exportRows.push({
            id: q.id,
            subjectType: s.type,
            subjectTitle: s.title,
            topicId: t.id,
            topicTitle: t.title,
            topicSlug: t.slug,
            title: q.title,
            difficulty: q.difficulty,
            ...parsed,
          });
        });
      });
    });

    if (exportRows.length === 0) {
      onNotify('No chapters found to export', 'error');
      return;
    }

    const blob = new Blob([JSON.stringify(exportRows, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `core-cs-${onlySelected ? 'selected' : activeSubject?.slug || 'export'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Exported ${exportRows.length} chapter(s) as JSON`);
  };

  // ── Reordering, Duplicate, Delete & Quiz Modal Handlers ────────────────────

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
      // local state updated
    }
  };

  const handleMoveQuestion = async (topicId: string, qId: string, direction: -1 | 1) => {
    if (!activeSubject) return;
    const topic = (activeSubject.topics || []).find((t: any) => t.id === topicId);
    if (!topic) return;
    const qList = [...(topic.questions || [])];
    const qIdx = qList.findIndex((q: any) => q.id === qId);
    const targetIdx = qIdx + direction;
    if (qIdx < 0 || targetIdx < 0 || targetIdx >= qList.length) return;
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
      // local state updated
    }
  };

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
      onNotify('Modified quiz question');
    } else {
      setQuizList((prev) => [
        ...prev,
        {
          id: `mcq-${Date.now()}`,
          question: mcqPrompt.trim(),
          options,
          correctIndex: mcqCorrectIdx,
          explanation: mcqExplanation.trim(),
        },
      ]);
      onNotify('Added quiz question');
    }
    resetMcqEditor();
  };

  const handlePersistTopicQuiz = async () => {
    if (!quizTargetQuestion) return;
    const parsed = parseQuestionExplanation(
      quizTargetQuestion.explanation,
      quizTargetQuestion.title,
    );
    const totalCount = Math.max(1, quizList.length);
    const clampedThreshold = Math.min(totalCount, Math.max(1, Number(quizPassThreshold) || 4));

    const updatedPayload = serializeStructuredNote({
      ...parsed,
      title: quizTargetQuestion.title,
      passThreshold: clampedThreshold,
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
        // fallback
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
      onNotify(`Saved ${quizList.length} quiz questions!`);
      setQuizModalOpen(false);
    } finally {
      setSavingQuiz(false);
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
      } else if (deleteTarget.type === 'bulk_questions') {
        const idsToRemove: string[] = deleteTarget.item;
        const removeSet = new Set(idsToRemove);
        await Promise.all(
          idsToRemove.map((id) => adminApi.deleteCoreQuestion(id).catch(() => null)),
        );
        const next = subjects.map((s) => ({
          ...s,
          topics: (s.topics || []).map((t: any) => ({
            ...t,
            questions: (t.questions || []).filter((q: any) => !removeSet.has(q.id)),
          })),
        }));
        persistSubjectsLocally(next);
        setSelectedQuestionIds([]);
        onNotify(`Deleted ${idsToRemove.length} selected chapter(s)`);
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
        setSelectedQuestionIds((prev) => prev.filter((id) => id !== deleteTarget.item.id));
        onNotify(`Deleted chapter "${deleteTarget.item.title}"`);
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
      onNotify('Default Core CS curriculum restored!');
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

  // Sync subject description metadata unused helper reference check
  void buildSubjectDescriptionWithTopicMeta;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Core CS Curriculum, Bulk Document Importer & Content Studio"
        subtitle="Manage DBMS, OS, CN & OOPs subjects, exact syllabus fields, custom fields, modular content structures, and bulk uploads (.DOCX, .DOC, .PDF, .JSON)."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              icon={FolderTree}
              onClick={() => setStructureModalOpen(true)}
            >
              Modify Structure
            </Button>
            <Button
              variant="secondary"
              icon={Upload}
              onClick={() => setBulkStudioOpen(true)}
              className="border-emerald-300 bg-emerald-50/70 text-[#0b5c39] hover:bg-emerald-100"
            >
              Bulk Upload (DOC / PDF / JSON)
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
              onClick={() => openCreateChapterStudio(activeSubject?.topics?.[0]?.id)}
            >
              Add Chapter &amp; Quiz
            </Button>
          </div>
        }
      />

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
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
          sublabel="Structured modules + custom fields"
          onClick={() => openCreateTopicModal(activeSubject?.id)}
        />
        <StatCard
          icon={HelpCircle}
          label="Chapters & Quizzes"
          value={totalQuestions}
          sublabel="Modular tutorials + verification MCQs"
        />
        <StatCard
          icon={Upload}
          tone="blue"
          label="Bulk Content Studio"
          value="DOC • PDF • JSON"
          sublabel="Click to upload, review & auto-fix"
          onClick={() => setBulkStudioOpen(true)}
        />
      </div>

      {/* Quick Choose Single Content to Modify + Export / Restore Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0 flex-wrap sm:flex-nowrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 whitespace-nowrap">
            <Edit3 className="w-3.5 h-3.5 text-[#0b5c39]" />
            <span>Choose Single Content to Modify:</span>
          </span>
          <select
            value={quickModifyKey}
            onChange={(e) => {
              const val = e.target.value;
              setQuickModifyKey(val);
              if (!val) return;
              if (val.startsWith('topic::')) {
                const tId = val.slice(7);
                const foundTopic = subjects
                  .flatMap((s) => s.topics || [])
                  .find((t: any) => t.id === tId);
                if (foundTopic) openEditTopicModal(foundTopic);
              } else if (val.startsWith('question::')) {
                const qId = val.slice(10);
                const match = allChaptersCatalog.find((c) => c.question.id === qId);
                if (match) {
                  setActiveSubjectId(match.subject.id);
                  openEditChapterStudio(match.question, match.topic.id);
                }
              }
              setQuickModifyKey('');
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-white text-xs font-semibold text-slate-800 flex-1 min-w-[240px] max-w-xl focus:outline-none focus:border-[#0b5c39]"
          >
            <option value="">
              Select any single Topic or Chapter across Core CS to open &amp; modify...
            </option>
            <optgroup label="Syllabus Topics / Modules">
              {allTopicsFlat.map((t) => (
                <option key={`t-${t.id}`} value={`topic::${t.id}`}>
                  [{t.subjectType} Topic] {t.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Chapters / Tutorials">
              {allChaptersCatalog.map(({ question, subject }) => (
                <option key={`q-${question.id}`} value={`question::${question.id}`}>
                  [{subject.type} Chapter] {question.title}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            onClick={() => handleExportSelectedOrSubjectJson(false)}
          >
            Export Subject JSON
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={RotateCcw}
            onClick={handleRestoreDefaults}
          >
            Restore Defaults
          </Button>
        </div>
      </div>

      {/* Multi-Select Bulk Action Bar for Existing Chapters */}
      {selectedQuestionIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-emerald-950 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/30 font-extrabold text-emerald-200">
              {selectedQuestionIds.length} Chapter(s) Selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedQuestionIds([])}
              className="text-xs text-slate-300 hover:text-white underline cursor-pointer"
            >
              Clear selection
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={bulkMoveTargetTopicId}
              onChange={(e) => {
                const dest = e.target.value;
                setBulkMoveTargetTopicId(dest);
                if (dest) void handleBulkUpdateExistingQuestions({ moveToTopicId: dest });
              }}
              disabled={bulkApplyingExisting}
              className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white"
            >
              <option value="" className="text-slate-900">
                Move Selected to Topic...
              </option>
              {allTopicsFlat.map((t) => (
                <option key={t.id} value={t.id} className="text-slate-900">
                  [{t.subjectType}] {t.title}
                </option>
              ))}
            </select>

            <select
              defaultValue=""
              onChange={(e) => {
                const d = e.target.value as any;
                if (d) void handleBulkUpdateExistingQuestions({ difficulty: d });
                e.target.value = '';
              }}
              disabled={bulkApplyingExisting}
              className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white"
            >
              <option value="" className="text-slate-900">
                Set Difficulty...
              </option>
              <option value="EASY" className="text-slate-900">EASY</option>
              <option value="MEDIUM" className="text-slate-900">MEDIUM</option>
              <option value="HARD" className="text-slate-900">HARD</option>
            </select>

            <select
              defaultValue=""
              onChange={(e) => {
                const st = e.target.value as any;
                if (st) void handleBulkUpdateExistingQuestions({ status: st });
                e.target.value = '';
              }}
              disabled={bulkApplyingExisting}
              className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white"
            >
              <option value="" className="text-slate-900">
                Set Status...
              </option>
              <option value="PUBLISHED" className="text-slate-900">Published</option>
              <option value="DRAFT" className="text-slate-900">Draft</option>
              <option value="ARCHIVED" className="text-slate-900">Archived</option>
            </select>

            <Button
              size="sm"
              variant="secondary"
              icon={Download}
              onClick={() => handleExportSelectedOrSubjectJson(true)}
            >
              Export Selected
            </Button>

            <Button
              size="sm"
              variant="danger"
              icon={Trash2}
              onClick={() =>
                setDeleteTarget({ type: 'bulk_questions', item: selectedQuestionIds })
              }
            >
              Delete ({selectedQuestionIds.length})
            </Button>
          </div>
        </div>
      )}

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
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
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
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {qCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter chapters or tags..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#0b5c39]"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
          >
            <option value="ALL">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>

          {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFilterDiff(d)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                filterDiff === d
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
          {/* Subject Summary Card */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase">
                  {activeSubject.type}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {activeSubject.title}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  (slug: {activeSubject.slug})
                </span>
                {activeSubject.status && activeSubject.status !== 'PUBLISHED' && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                    {activeSubject.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {activeSubject.description || 'No description provided.'}
              </p>
              {Array.isArray(activeSubject.customFields) &&
                activeSubject.customFields.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeSubject.customFields.map((cf: CoreCustomField) => (
                      <span
                        key={cf.id}
                        className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] text-slate-700"
                      >
                        <strong>{cf.label}:</strong> {cf.value}
                      </span>
                    ))}
                  </div>
                )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Button
                size="sm"
                variant="secondary"
                icon={Upload}
                onClick={() => setBulkStudioOpen(true)}
              >
                Bulk Upload to {activeSubject.type}
              </Button>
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

          {/* Syllabus Topics & Chapters List */}
          <div className="space-y-4">
            {!activeSubject.topics || activeSubject.topics.length === 0 ? (
              <div className="p-12 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-600">
                  No syllabus topics added yet for {activeSubject.title}.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    icon={Plus}
                    onClick={() => openCreateTopicModal(activeSubject.id)}
                  >
                    Create First Topic
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Upload}
                    onClick={() => setBulkStudioOpen(true)}
                  >
                    Bulk Upload File
                  </Button>
                </div>
              </div>
            ) : (
              activeSubject.topics.map((topic: any, topicIdx: number) => {
                const filteredQuestions = (topic.questions || []).filter((q: any) => {
                  const note = parseQuestionExplanation(q.explanation, q.title);
                  if (
                    filterDiff !== 'ALL' &&
                    (q.difficulty || 'EASY').toUpperCase() !== filterDiff
                  ) {
                    return false;
                  }
                  if (filterStatus !== 'ALL' && (note.status || 'PUBLISHED') !== filterStatus) {
                    return false;
                  }
                  if (searchQuery.trim()) {
                    const qLow = searchQuery.toLowerCase();
                    const inTitle = (q.title || '').toLowerCase().includes(qLow);
                    const inSummary = (note.summary || '').toLowerCase().includes(qLow);
                    const inTags = (note.tags || []).some((t) => t.toLowerCase().includes(qLow));
                    if (!inTitle && !inSummary && !inTags) return false;
                  }
                  return true;
                });

                const topicQuestionIds = filteredQuestions.map((q: any) => q.id);
                const allTopicSelected =
                  topicQuestionIds.length > 0 &&
                  topicQuestionIds.every((id: string) => selectedQuestionIds.includes(id));

                return (
                  <div
                    key={topic.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
                  >
                    {/* Topic Header */}
                    <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {topicQuestionIds.length > 0 && (
                            <input
                              type="checkbox"
                              checked={allTopicSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedQuestionIds((prev) =>
                                    Array.from(new Set([...prev, ...topicQuestionIds])),
                                  );
                                } else {
                                  setSelectedQuestionIds((prev) =>
                                    prev.filter((id) => !topicQuestionIds.includes(id)),
                                  );
                                }
                              }}
                              title="Select all chapters in this topic"
                              className="rounded accent-[#0b5c39]"
                            />
                          )}
                          <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                            {topic.title}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            ({topic.questions?.length || 0} chapters)
                          </span>
                          {topic.estimatedDuration && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-600">
                              {topic.estimatedDuration}
                            </span>
                          )}
                          {topic.status && topic.status !== 'PUBLISHED' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              {topic.status}
                            </span>
                          )}
                        </div>

                        {topic.description && (
                          <p className="text-[11px] text-slate-500 pl-6">{topic.description}</p>
                        )}

                        {Array.isArray(topic.customFields) && topic.customFields.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pl-6 pt-0.5">
                            {topic.customFields.map((cf: CoreCustomField) => (
                              <span
                                key={cf.id}
                                className="px-2 py-0.5 rounded bg-emerald-50/80 border border-emerald-200/80 text-[10px] text-emerald-900"
                              >
                                <strong>{cf.label}:</strong> {cf.value}
                              </span>
                            ))}
                          </div>
                        )}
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
                          onClick={() => openCreateChapterStudio(topic.id)}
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

                    {/* Topic Chapters */}
                    <div className="divide-y divide-slate-100 p-2 sm:p-3">
                      {filteredQuestions.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">
                          No matching chapters in this topic.
                        </div>
                      ) : (
                        filteredQuestions.map((q: any, idx: number) => {
                          const parsedNote = parseQuestionExplanation(q.explanation, q.title);
                          const isExpanded = expandedQuestionId === q.id;
                          const isSelected = selectedQuestionIds.includes(q.id);
                          const diffUpper = (q.difficulty || 'EASY').toUpperCase();
                          const quizCount = parsedNote.quizQuestions?.length || 5;
                          const reqPass = parsedNote.passThreshold || 4;
                          const blockCount = parsedNote.contentSections?.length || 0;
                          const customCount = parsedNote.customFields?.length || 0;

                          return (
                            <div
                              key={q.id}
                              className={`p-3 rounded-xl transition-colors space-y-2.5 ${
                                isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleSelectQuestion(q.id)}
                                    className="mt-1 sm:mt-0 rounded accent-[#0b5c39] shrink-0"
                                  />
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
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          diffUpper === 'EASY'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : diffUpper === 'MEDIUM'
                                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                                        }`}
                                      >
                                        {diffUpper}
                                      </span>
                                      {parsedNote.status && parsedNote.status !== 'PUBLISHED' && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                          {parsedNote.status}
                                        </span>
                                      )}
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        <Award className="w-3 h-3 text-emerald-600" />
                                        Quiz: {reqPass}/{quizCount}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        {blockCount} blocks
                                        {customCount > 0 ? ` • +${customCount} custom` : ''}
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
                                    onClick={() => handleMoveQuestion(topic.id, q.id, -1)}
                                    disabled={idx === 0}
                                    title="Move Chapter Up"
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveQuestion(topic.id, q.id, 1)}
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
                                    <span>Quiz ({quizCount})</span>
                                  </button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    icon={Edit3}
                                    onClick={() => openEditChapterStudio(q, topic.id)}
                                  >
                                    Modify Content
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
                                <div className="ml-8 p-3.5 rounded-xl bg-slate-50 border border-emerald-200/80 space-y-2 text-xs">
                                  <div className="font-bold text-emerald-900 flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Content Structure Preview</span>
                                    </span>
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      icon={Edit3}
                                      onClick={() => openEditChapterStudio(q, topic.id)}
                                    >
                                      Open Full Studio
                                    </Button>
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

      {/* ── Modal 1: Create / Edit Core CS Subject (with Custom Fields) ── */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? `Edit Subject: ${editingSubject.title}` : 'Create Core CS Subject'}
        subtitle="Manage top-level Core CS subject pillar metadata and custom subject fields"
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!editingSubject && (
              <FormField label="Subject Pillar Type" required>
                <select
                  value={subjectType}
                  onChange={(e) => setSubjectType(e.target.value as CoreSubjectPillar)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="DBMS">DBMS (Database Management &amp; SQL)</option>
                  <option value="OS">OS (Operating Systems)</option>
                  <option value="CN">CN (Computer Networks)</option>
                  <option value="OOPS">OOPS (Object-Oriented Programming)</option>
                </select>
              </FormField>
            )}

            <FormField label="Visibility Status">
              <select
                value={subjectStatus}
                onChange={(e) => setSubjectStatus(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
              >
                <option value="PUBLISHED">Published (Live)</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </FormField>
          </div>

          <FormField label="Subject Display Title" required>
            <Input
              value={subjectTitle}
              onChange={(e) => {
                setSubjectTitle(e.target.value);
                if (!editingSubject) setSubjectSlug(slugifyCoreText(e.target.value));
              }}
              placeholder="e.g. DBMS & SQL Engine"
              required
            />
          </FormField>

          <FormField label="Subtitle / Card Tagline">
            <Input
              value={subjectSubtitle}
              onChange={(e) => setSubjectSubtitle(e.target.value)}
              placeholder="e.g. Indexing, ACID, MVCC & Query Plans"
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

          {/* Subject Custom Fields */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                Custom Subject Fields ({subjectCustomFields.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSubjectCustomFields((prev) => [
                    ...prev,
                    {
                      id: `scf-${Date.now()}`,
                      key: `field-${prev.length + 1}`,
                      label: '',
                      type: 'text',
                      value: '',
                    },
                  ])
                }
                className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                + Add New Field
              </button>
            </div>
            {subjectCustomFields.map((cf, i) => (
              <div key={cf.id} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <Input
                    value={cf.label}
                    onChange={(e) =>
                      setSubjectCustomFields((prev) =>
                        prev.map((x, idx) =>
                          idx === i
                            ? { ...x, label: e.target.value, key: slugifyCoreText(e.target.value) }
                            : x,
                        ),
                      )
                    }
                    placeholder="Field Label"
                  />
                </div>
                <div className="col-span-6">
                  <Input
                    value={cf.value}
                    onChange={(e) =>
                      setSubjectCustomFields((prev) =>
                        prev.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)),
                      )
                    }
                    placeholder="Field Value"
                  />
                </div>
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setSubjectCustomFields((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    className="text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setSubjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingSubject}>
              {editingSubject ? 'Update Subject' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal 2: Upgraded Syllabus Topic Modal (Exact Fields + Custom Fields) ── */}
      <CoreTopicModal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        editingTopic={editingTopic}
        defaultSubjectId={defaultTopicSubjectId}
        subjects={subjects}
        saving={savingTopic}
        onSave={handleSaveTopic}
      />

      {/* ── Modal 3: Curriculum Structure & Hierarchy Organizer ── */}
      <CoreStructureModal
        open={structureModalOpen}
        onClose={() => setStructureModalOpen(false)}
        subjects={subjects}
        saving={savingStructure}
        onSaveStructure={handleSaveStructure}
        onOpenSingleChapter={openEditChapterStudio}
      />

      {/* ── Modal 4: Full-Screen Chapter, Modular Structure & Custom Fields Studio ── */}
      <CoreChapterStudio
        open={chapterStudioOpen}
        initialQuestion={editingQuestion}
        defaultTopicId={studioDefaultTopicId}
        subjects={subjects}
        saving={savingQuestion}
        onClose={() => setChapterStudioOpen(false)}
        onSave={handleSaveChapterFromStudio}
        onCreateInlineTopic={handleInlineCreateTopicFromStudio}
      />

      {/* ── Modal 5: Multi-Format Bulk Upload (DOCX / DOC / PDF / JSON) & Review Studio ── */}
      <CoreBulkUploadStudio
        open={bulkStudioOpen}
        subjects={subjects}
        defaultSubjectType={(activeSubject?.type as CoreSubjectPillar) || 'DBMS'}
        defaultTopicId={activeSubject?.topics?.[0]?.id}
        onClose={() => setBulkStudioOpen(false)}
        onImportItems={handleExecuteBulkImport}
        onNotify={onNotify}
      />

      {/* ── Modal 6: Standalone Quiz Manager ── */}
      <Modal
        open={quizModalOpen}
        onClose={() => setQuizModalOpen(false)}
        title={`Topic Verification Quiz Manager: ${quizTargetQuestion?.title || ''}`}
        subtitle="Add, modify, or delete multiple-choice verification questions and pass threshold"
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuizModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePersistTopicQuiz} loading={savingQuiz}>
              Save Quiz ({quizPassThreshold}/{quizList.length})
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <strong>Pass Requirement:</strong> {quizPassThreshold} / {quizList.length} correct
            </div>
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
              className="w-16 h-9 px-2.5 rounded-xl border border-emerald-300 bg-white text-center text-xs font-extrabold"
            />
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {quizList.map((mcq, i) => (
              <div
                key={mcq.id}
                className="p-3 rounded-xl border border-slate-200 bg-white flex items-start justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Q{i + 1}. {mcq.question}
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    {mcq.options.map((opt, oIdx) => (
                      <span
                        key={oIdx}
                        className={`truncate flex items-center gap-1 ${
                          oIdx === mcq.correctIndex
                            ? 'text-emerald-700 font-bold'
                            : 'text-slate-500'
                        }`}
                      >
                        {oIdx === mcq.correctIndex && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                        {String.fromCharCode(65 + oIdx)}: {opt}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Edit3}
                    onClick={() => {
                      setEditingMcqId(mcq.id);
                      setMcqPrompt(mcq.question);
                      setMcqOpt0(mcq.options[0] || '');
                      setMcqOpt1(mcq.options[1] || '');
                      setMcqOpt2(mcq.options[2] || '');
                      setMcqOpt3(mcq.options[3] || '');
                      setMcqCorrectIdx(mcq.correctIndex ?? 0);
                      setMcqExplanation(mcq.explanation || '');
                    }}
                  >
                    Modify
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={Trash2}
                    onClick={() => setQuizList((prev) => prev.filter((m) => m.id !== mcq.id))}
                  />
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveMcqToDraftList}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <FormField label={editingMcqId ? 'Modify Question Prompt' : 'New Question Prompt'} required>
              <Input
                value={mcqPrompt}
                onChange={(e) => setMcqPrompt(e.target.value)}
                required
              />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <Input value={mcqOpt0} onChange={(e) => setMcqOpt0(e.target.value)} placeholder="Option A" required />
              <Input value={mcqOpt1} onChange={(e) => setMcqOpt1(e.target.value)} placeholder="Option B" required />
              <Input value={mcqOpt2} onChange={(e) => setMcqOpt2(e.target.value)} placeholder="Option C" required />
              <Input value={mcqOpt3} onChange={(e) => setMcqOpt3(e.target.value)} placeholder="Option D" required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={mcqCorrectIdx}
                onChange={(e) => setMcqCorrectIdx(Number(e.target.value))}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold"
              >
                <option value={0}>Option A Correct</option>
                <option value={1}>Option B Correct</option>
                <option value={2}>Option C Correct</option>
                <option value={3}>Option D Correct</option>
              </select>
              <div className="col-span-2">
                <Input
                  value={mcqExplanation}
                  onChange={(e) => setMcqExplanation(e.target.value)}
                  placeholder="Answer explanation..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {editingMcqId && (
                <Button type="button" size="sm" variant="secondary" onClick={resetMcqEditor}>
                  Cancel
                </Button>
              )}
              <Button type="submit" size="sm" icon={Plus}>
                {editingMcqId ? 'Update MCQ' : 'Add MCQ'}
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={
          deleteTarget?.type === 'bulk_questions'
            ? `Delete ${deleteTarget.item?.length || 0} Selected Chapters?`
            : `Delete ${
                deleteTarget?.type === 'subject'
                  ? 'Core CS Subject'
                  : deleteTarget?.type === 'topic'
                    ? 'Syllabus Topic'
                    : 'Chapter'
              }?`
        }
        description={
          deleteTarget?.type === 'bulk_questions'
            ? `Are you sure you want to permanently delete ${deleteTarget.item?.length || 0} selected chapters?`
            : `Are you sure you want to permanently delete "${deleteTarget?.item?.title}"?`
        }
      />
    </div>
  );
}
