'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Server,
  Network,
  Cpu,
  Database,
  Clock,
  Sparkles,
  Lightbulb,
  Check,
  StickyNote,
  Award,
  AlertCircle,
  RotateCcw,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { practiceService } from '@/services';
import { notesService } from '@/services/notes.service';
import {
  CourseTimelineSidebar,
  type TimelineTopicGroup,
} from '@/components/practice/course-timeline-sidebar';
import { NumberedCodeBlock } from '@/components/practice/numbered-code-block';
import {
  SYSTEM_DESIGN_TOPICS,
  SD_DIFF_CLS,
  SD_STORAGE_KEY,
  SD_CATEGORY_META,
  categoryToSlug,
  slugToCategory,
  mapBackendCategoryToLabel,
  getQuestionBlueprint,
  type SystemDesignCategorySlug,
  type SystemDesignQuestion,
  type SystemDesignTopic,
} from '@/lib/data/system-design-data';

type NextLinkHref = React.ComponentProps<typeof Link>['href'];

const CATEGORY_TABS: Array<{
  slug: SystemDesignCategorySlug;
  label: string;
  category: SystemDesignTopic['category'];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { slug: 'fundamentals', label: 'Scale & Fundamentals', category: 'Fundamentals', icon: Server },
  { slug: 'hld', label: 'High-Level Design (HLD)', category: 'HLD', icon: Network },
  { slug: 'lld', label: 'Low-Level Design (LLD)', category: 'LLD', icon: Cpu },
  { slug: 'case-studies', label: 'Case Studies', category: 'Case Studies', icon: Database },
];

export default function SystemDesignTutorialPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const quizSectionRef = useRef<HTMLDivElement | null>(null);

  const rawSlug = (params?.slug || 'fundamentals').toLowerCase();
  const queryQuestionId = searchParams.get('q') || '';

  const [topics, setTopics] = useState<SystemDesignTopic[]>(SYSTEM_DESIGN_TOPICS);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [activeViewTab, setActiveViewTab] = useState<'tutorial' | 'quiz' | 'notes'>('tutorial');

  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [savedNotesByQuestion, setSavedNotesByQuestion] = useState<Record<string, string>>({});

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    let mounted = true;
    const completedSet = new Set<string>(['q1', 'q2', 'q4', 'q9']);

    if (typeof window !== 'undefined') {
      const cached = window.localStorage.getItem(SD_STORAGE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as SystemDesignTopic[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach((t) =>
              (t.questions || []).forEach((q) => {
                if (q.completed) completedSet.add(q.id);
              }),
            );
            setTopics(parsed);
          }
        } catch {
          // ignore
        }
      }
      const savedNotes = window.localStorage.getItem('numu_sysdesign_notes_v1');
      if (savedNotes) {
        try {
          setSavedNotesByQuestion(JSON.parse(savedNotes));
        } catch {
          // ignore
        }
      }
    }

    practiceService
      .getSystemDesignTopics()
      .then((backendTopics) => {
        if (!mounted || !backendTopics || backendTopics.length === 0) return;
        const mappedTopics: SystemDesignTopic[] = backendTopics.map((t) => ({
          id: t.id,
          slug: t.slug,
          name: t.name || t.title,
          category: mapBackendCategoryToLabel(t.category),
          questions: (t.questions || []).map((q: any) => ({
            id: q.id,
            title: q.title,
            difficulty:
              q.difficulty === 'HARD' ? 'Hard' : q.difficulty === 'EASY' ? 'Easy' : 'Medium',
            completed: completedSet.has(q.id) || Boolean(q.completed),
            duration: q.duration || '20 mins',
            architectureUrl: q.architectureUrl || undefined,
            editorial: q.editorial || undefined,
          })),
        }));
        if (mappedTopics.length > 0) {
          setTopics(mappedTopics);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(SD_STORAGE_KEY, JSON.stringify(mappedTopics));
          }
        }
      })
      .catch(() => {
        // use local topics
      });

    return () => {
      mounted = false;
    };
  }, []);

  const activeCategorySlug: SystemDesignCategorySlug = useMemo(() => {
    if (
      rawSlug === 'fundamentals' ||
      rawSlug === 'hld' ||
      rawSlug === 'lld' ||
      rawSlug === 'case-studies'
    ) {
      return rawSlug;
    }
    const matchedTopic = topics.find(
      (t) => t.slug.toLowerCase() === rawSlug || t.id.toLowerCase() === rawSlug,
    );
    if (matchedTopic) return categoryToSlug(matchedTopic.category);

    for (const t of topics) {
      if (t.questions.some((q) => q.id.toLowerCase() === rawSlug)) {
        return categoryToSlug(t.category);
      }
    }
    return categoryToSlug(slugToCategory(rawSlug));
  }, [rawSlug, topics]);

  const activeCategory = SD_CATEGORY_META[activeCategorySlug].category;

  const categoryTopics = useMemo(() => {
    const filtered = topics.filter((t) => t.category === activeCategory);
    return filtered.length > 0 ? filtered : topics;
  }, [topics, activeCategory]);

  const categoryLessons = useMemo(() => {
    const list: Array<{
      topic: SystemDesignTopic;
      question: SystemDesignQuestion;
      globalIndex: number;
    }> = [];
    let idx = 0;
    categoryTopics.forEach((t) => {
      t.questions.forEach((q) => {
        list.push({ topic: t, question: q, globalIndex: idx++ });
      });
    });
    return list;
  }, [categoryTopics]);

  const activeLessonIndex = useMemo(() => {
    if (queryQuestionId) {
      const foundIdx = categoryLessons.findIndex((item) => item.question.id === queryQuestionId);
      if (foundIdx >= 0) return foundIdx;
    }
    const byQId = categoryLessons.findIndex((item) => item.question.id.toLowerCase() === rawSlug);
    if (byQId >= 0) return byQId;

    const byTopicSlug = categoryLessons.findIndex(
      (item) => item.topic.slug.toLowerCase() === rawSlug,
    );
    if (byTopicSlug >= 0) return byTopicSlug;

    return 0;
  }, [queryQuestionId, rawSlug, categoryLessons]);

  const activeLesson = categoryLessons[activeLessonIndex] || categoryLessons[0] || null;
  const prevLesson = activeLessonIndex > 0 ? categoryLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex < categoryLessons.length - 1 ? categoryLessons[activeLessonIndex + 1] : null;

  const blueprint = useMemo(
    () => (activeLesson ? getQuestionBlueprint(activeLesson.question, activeLessonIndex) : null),
    [activeLesson, activeLessonIndex],
  );

  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setActiveViewTab('tutorial');
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (activeLesson) {
      setNoteText(savedNotesByQuestion[activeLesson.question.id] || '');
    }
  }, [activeLesson?.question.id, savedNotesByQuestion]);

  const selectLesson = (qId: string, catSlug: SystemDesignCategorySlug = activeCategorySlug) => {
    router.push(`/dashboard/system-design/${catSlug}?q=${encodeURIComponent(qId)}` as any);
  };

  const markQuestionCompleted = (topicId: string, qId: string) => {
    const next = topics.map((t) =>
      t.id !== topicId
        ? t
        : {
            ...t,
            questions: t.questions.map((q) => (q.id === qId ? { ...q, completed: true } : q)),
          },
    );
    setTopics(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SD_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const jumpToQuiz = () => {
    setActiveViewTab('quiz');
    setTimeout(() => {
      quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const quizQuestions = blueprint?.quizQuestions || [];
  const requiredCorrect = Math.max(1, Math.ceil(quizQuestions.length * 0.75));
  const passPercentageLabel =
    quizQuestions.length > 0 ? Math.round((requiredCorrect / quizQuestions.length) * 100) : 75;
  const answeredCount = Object.keys(selectedAnswers).length;
  const allQuizAnswered = quizQuestions.length > 0 && answeredCount >= quizQuestions.length;

  const correctCount = useMemo(() => {
    return quizQuestions.reduce((acc, mq) => {
      return selectedAnswers[mq.id] === mq.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [quizQuestions, selectedAnswers]);

  const quizPassed = quizSubmitted && correctCount >= requiredCorrect;

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !allQuizAnswered) return;
    setQuizSubmitted(true);
    const score = quizQuestions.reduce((acc, mq) => {
      return selectedAnswers[mq.id] === mq.correctIndex ? acc + 1 : acc;
    }, 0);
    if (score >= requiredCorrect) {
      markQuestionCompleted(activeLesson.topic.id, activeLesson.question.id);
      void practiceService.recordPracticeEvent({
        eventType: 'SYSDESIGN_TOPIC_COMPLETED',
        featureType: 'SYSTEM_DESIGN',
        entityId: activeLesson.question.id,
        topicId: activeLesson.topic.id,
        xpAmount: 25,
        metadata: {
          score,
          totalQuestions: quizQuestions.length,
          questionTitle: activeLesson.question.title,
        },
      });
    }
  };

  const handleRetryQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  const handleSavePersonalNote = async () => {
    if (!activeLesson) return;
    const q = activeLesson.question;
    setNoteSaving(true);
    const updatedMap = { ...savedNotesByQuestion, [q.id]: noteText };
    setSavedNotesByQuestion(updatedMap);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('numu_sysdesign_notes_v1', JSON.stringify(updatedMap));
    }
    try {
      await notesService.createNote({
        title: `System Design (${activeCategory}): ${q.title}`,
        content: noteText,
        category: 'system-design',
        tags: ['System Design', activeCategory, ...(blueprint?.tags || [])],
        isPinned: false,
        color: 'emerald',
        linkedProblem: {
          title: q.title,
          href: `/dashboard/system-design/${activeCategorySlug}?q=${q.id}`,
        },
      });
    } catch {
      // saved locally
    } finally {
      setNoteSaving(false);
      setNoteSavedToast(true);
      setTimeout(() => setNoteSavedToast(false), 2500);
    }
  };

  const categoryCompletedCount = categoryLessons.filter((l) => l.question.completed).length;
  const categoryTotalCount = categoryLessons.length;
  const categoryPct =
    categoryTotalCount > 0 ? Math.round((categoryCompletedCount / categoryTotalCount) * 100) : 0;

  return (
    <div className="h-screen max-h-screen overflow-hidden flex flex-col bg-white select-none">
      {/* ══ 1. Unified Top Tutorial Sub-Bar ══ */}
      <div className="h-12 bg-slate-50/90 border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/dashboard/system-design"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 text-xs font-bold transition-colors shrink-0 shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-emerald-700" />
            <span>System Design Hub</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 mx-1 shrink-0" />

          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.slug === activeCategorySlug;
            return (
              <Link
                key={tab.slug}
                href={`/dashboard/system-design/${tab.slug}` as NextLinkHref}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0b5c39] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Progress:</span>
            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${categoryPct}%` }}
              />
            </div>
            <span className="font-extrabold text-emerald-700 tabular-nums">
              {categoryCompletedCount}/{categoryTotalCount} ({categoryPct}%)
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden xl:block" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && selectLesson(prevLesson.question.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <span className="px-2 text-xs font-extrabold text-slate-600 tabular-nums">
              {activeLessonIndex + 1} / {categoryLessons.length}
            </span>

            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && selectLesson(nextLesson.question.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ══ 2. Split Workspace: Left Timeline Sidebar + Right Blueprint & Quiz Reader ══ */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <CourseTimelineSidebar
          trackTitle={SD_CATEGORY_META[activeCategorySlug].label}
          completedCount={categoryCompletedCount}
          totalCount={categoryTotalCount}
          searchQuery={sidebarSearch}
          onSearchChange={setSidebarSearch}
          activeId={activeLesson?.question.id || ''}
          onSelect={(id) => selectLesson(id)}
          groups={categoryTopics
            .map((topic): TimelineTopicGroup => {
              const filteredQs = topic.questions.filter((q) => {
                if (!sidebarSearch.trim()) return true;
                const bp = getQuestionBlueprint(q, 0);
                const qLower = sidebarSearch.toLowerCase();
                return (
                  q.title.toLowerCase().includes(qLower) ||
                  bp.tags.some((t) => t.toLowerCase().includes(qLower))
                );
              });
              return {
                id: topic.id,
                name: topic.name,
                items: filteredQs.map((q) => ({
                  id: q.id,
                  title: q.title,
                  duration: q.duration || '20 mins',
                  difficulty: q.difficulty,
                  completed: Boolean(q.completed),
                  kind: 'blueprint',
                })),
              };
            })
            .filter((g) => g.items.length > 0)}
        />

        {/* Right Main Blueprint & Quiz Reader */}
        <div className="flex-1 min-w-0 flex flex-col h-full bg-white overflow-hidden">
          {!activeLesson || !blueprint ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">No design chapters found.</p>
              <Link
                href="/dashboard/system-design"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] text-white text-xs font-bold"
              >
                Return to System Design Hub
              </Link>
            </div>
          ) : (
            <>
              {/* Sub-Tab Bar */}
              <div className="h-11 px-6 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setActiveViewTab('tutorial')}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                      activeViewTab === 'tutorial'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Architecture Blueprint &amp; Cheat Sheet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveViewTab('quiz')}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                      activeViewTab === 'quiz'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Architecture Quiz ({requiredCorrect}/{quizQuestions.length} to Pass)</span>
                    {activeLesson.question.completed && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveViewTab('notes')}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                      activeViewTab === 'notes'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                    <span>My Notes</span>
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-2">
                  {activeLesson.question.completed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Blueprint Verified ✓
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          markQuestionCompleted(activeLesson.topic.id, activeLesson.question.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Mark Read</span>
                      </button>
                      <button
                        type="button"
                        onClick={jumpToQuiz}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Take Quiz ({requiredCorrect}/{quizQuestions.length})</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Scrollable Editorial Body */}
              <main
                ref={mainScrollRef}
                className="flex-1 overflow-y-auto no-scrollbar px-6 sm:px-10 lg:px-12 py-7 select-text"
              >
                <div className="max-w-4xl space-y-7 pb-10">
                  {/* Breadcrumb & Chapter Header */}
                  <div className="space-y-3 border-b border-slate-200/80 pb-6">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 font-semibold">
                      <span>{SD_CATEGORY_META[activeCategorySlug].label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span>{activeLesson.topic.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-emerald-700 font-bold">Cheat Sheet &amp; Blueprint</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
                        Blueprint {activeLessonIndex + 1} of {categoryLessons.length}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          SD_DIFF_CLS[activeLesson.question.difficulty]
                        }`}
                      >
                        {activeLesson.question.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {activeLesson.question.duration}
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                      {activeLesson.question.title}
                    </h1>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {blueprint.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200/60"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Notes Tab */}
                  {activeViewTab === 'notes' && (
                    <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-200/90 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <StickyNote className="w-4 h-4 text-amber-600" />
                            <span>Architecture Whiteboard Notes</span>
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Save QPS math, schema decisions, or trade-offs for{' '}
                            <strong>{activeLesson.question.title}</strong>.
                          </p>
                        </div>
                        {noteSavedToast && (
                          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Saved!
                          </span>
                        )}
                      </div>
                      <textarea
                        rows={7}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Write your QPS estimations, sharding keys, and trade-offs here..."
                        className="w-full p-4 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm leading-relaxed text-slate-800 focus:outline-none focus:border-amber-500"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveViewTab('tutorial')}
                          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Back to Blueprint
                        </button>
                        <button
                          type="button"
                          onClick={handleSavePersonalNote}
                          disabled={noteSaving}
                          className="px-5 py-2 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          {noteSaving ? 'Saving...' : 'Save Note'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Tutorial / Cheat Sheet Tab */}
                  {activeViewTab === 'tutorial' && (
                    <div className="space-y-7">
                      {/* Executive Summary */}
                      <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 border-l-4 border-l-[#0b5c39] space-y-1.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          <span>1. Architecture Executive Summary</span>
                        </div>
                        <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed font-medium">
                          {blueprint.summary}
                        </p>
                      </div>

                      {/* Detailed Explanation */}
                      <div className="space-y-3">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          1.1 Distributed System Architecture &amp; Design Flow
                        </h2>
                        {blueprint.detailedExplanation.map((para, i) => (
                          <p
                            key={i}
                            className="text-sm sm:text-[15px] text-slate-600 leading-relaxed"
                          >
                            {para}
                          </p>
                        ))}
                      </div>

                      {/* Comparison Table (Cheat Sheet Style matching user's screenshot) */}
                      <div className="space-y-3">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          1.2 {blueprint.comparisonTable.title}
                        </h2>
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                          <table className="w-full text-xs sm:text-[13px] border-collapse">
                            <thead>
                              <tr className="bg-[#0b5c39] text-white font-extrabold">
                                {blueprint.comparisonTable.headers.map((h, hi) => (
                                  <th key={hi} className="px-4 py-3 text-left border-r border-emerald-800 last:border-r-0">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {blueprint.comparisonTable.rows.map((row, ri) => (
                                <tr key={ri} className="hover:bg-slate-50/80">
                                  {row.map((cell, ci) => (
                                    <td
                                      key={ci}
                                      className={`px-4 py-3 border-r border-slate-100 last:border-r-0 ${
                                        ci === 0
                                          ? 'font-bold text-slate-900 bg-slate-50/60'
                                          : 'text-slate-700'
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Key Architectural Rules */}
                      <div className="space-y-3.5">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          1.3 Key Design Invariants &amp; Scaling Rules
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {blueprint.keyPoints.map((pt, idx) => (
                            <div
                              key={idx}
                              className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex items-start gap-3"
                            >
                              <span className="w-6 h-6 rounded-lg bg-[#0b5c39] text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium">
                                {pt}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Code / Capacity Math Snippet */}
                      <div className="space-y-2.5">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          1.4 {blueprint.codeSnippet.title}
                        </h2>
                        <NumberedCodeBlock
                          variant="production"
                          title={blueprint.codeSnippet.title}
                          language={blueprint.codeSnippet.language}
                          code={blueprint.codeSnippet.code}
                          output={blueprint.codeSnippet.output}
                        />
                      </div>

                      {/* Staff Engineer Trade-Off Callout */}
                      <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-start gap-3.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                          <Lightbulb className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                            Staff Engineer Interview Trade-Off
                          </div>
                          <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium">
                            {blueprint.tradeOffTip}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quiz Section */}
                  {(activeViewTab === 'tutorial' || activeViewTab === 'quiz') && (
                    <div
                      ref={quizSectionRef}
                      className="rounded-3xl border-2 border-emerald-200/90 bg-slate-50/50 p-6 sm:p-7 space-y-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-[#0b5c39] text-white flex items-center justify-center shrink-0">
                            <Award className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                                Architecture Verification Quiz ({quizQuestions.length} Questions)
                              </h2>
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Pass Criteria: {requiredCorrect}/{quizQuestions.length} Correct (
                                {passPercentageLabel}%)
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Complete the quiz to verify this System Design blueprint on your left timeline.
                            </p>
                          </div>
                        </div>

                        {quizSubmitted && (
                          <button
                            type="button"
                            onClick={handleRetryQuiz}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset Quiz</span>
                          </button>
                        )}
                      </div>

                      {quizSubmitted && (
                        <div
                          className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            quizPassed
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                              : 'bg-rose-50 border-rose-200 text-rose-950'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {quizPassed ? (
                              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="text-sm font-black">
                                {quizPassed
                                  ? `🎉 Architecture Blueprint Verified! Score: ${correctCount}/${quizQuestions.length}`
                                  : `Score: ${correctCount}/${quizQuestions.length} — Need ${requiredCorrect}/${quizQuestions.length} to Complete`}
                              </div>
                              <p className="text-xs mt-0.5 opacity-90">
                                {quizPassed
                                  ? 'Progress updated on your left timeline.'
                                  : 'Review the explanations below and retry.'}
                              </p>
                            </div>
                          </div>

                          {quizPassed && nextLesson ? (
                            <button
                              type="button"
                              onClick={() => selectLesson(nextLesson.question.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                            >
                              <span>Next Blueprint</span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          ) : null}
                        </div>
                      )}

                      <form onSubmit={handleSubmitQuiz} className="space-y-4">
                        {quizQuestions.map((mq, qIdx) => {
                          const chosenIdx = selectedAnswers[mq.id];
                          const isAnswered = chosenIdx !== undefined;
                          const isCorrect = quizSubmitted && chosenIdx === mq.correctIndex;

                          return (
                            <div
                              key={mq.id}
                              className={`p-4 sm:p-5 rounded-2xl border bg-white transition-all space-y-3 ${
                                quizSubmitted
                                  ? isCorrect
                                    ? 'border-emerald-400'
                                    : 'border-rose-300'
                                  : isAnswered
                                    ? 'border-emerald-400'
                                    : 'border-slate-200/90'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <span className="w-6 h-6 rounded-lg bg-[#0b5c39] text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  Q{qIdx + 1}
                                </span>
                                <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                                  {mq.question}
                                </p>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-0 sm:pl-8">
                                {mq.options.map((optText, optIdx) => {
                                  const isSelected = chosenIdx === optIdx;
                                  const isRightOption = mq.correctIndex === optIdx;

                                  let optionCls =
                                    'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30';
                                  if (!quizSubmitted && isSelected) {
                                    optionCls =
                                      'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/15 font-bold';
                                  } else if (quizSubmitted) {
                                    if (isRightOption) {
                                      optionCls =
                                        'bg-emerald-100/90 border-emerald-500 text-emerald-950 font-bold';
                                    } else if (isSelected && !isRightOption) {
                                      optionCls =
                                        'bg-rose-100/80 border-rose-400 text-rose-950 font-semibold';
                                    } else {
                                      optionCls = 'bg-slate-50/40 border-slate-200 text-slate-400';
                                    }
                                  }

                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      disabled={quizSubmitted}
                                      onClick={() =>
                                        setSelectedAnswers((prev) => ({
                                          ...prev,
                                          [mq.id]: optIdx,
                                        }))
                                      }
                                      className={`text-left p-3 rounded-xl border text-xs transition-all flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${optionCls}`}
                                    >
                                      <span
                                        className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 border ${
                                          isSelected
                                            ? 'bg-[#0b5c39] text-white border-[#0b5c39]'
                                            : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                      >
                                        {String.fromCharCode(65 + optIdx)}
                                      </span>
                                      <span className="leading-relaxed">{optText}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {quizSubmitted && mq.explanation && (
                                <div className="sm:ml-8 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                                  <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-extrabold text-slate-900">
                                      Explanation:{' '}
                                    </span>
                                    {mq.explanation}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                          <span className="text-xs font-semibold text-slate-500">
                            Answered {answeredCount} of {quizQuestions.length} questions
                          </span>

                          {!quizSubmitted && (
                            <button
                              type="submit"
                              disabled={!allQuizAnswered}
                              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-45 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                            >
                              <Award className="w-4 h-4" />
                              <span>
                                {allQuizAnswered
                                  ? 'Submit Quiz & Complete Blueprint'
                                  : `Select All ${quizQuestions.length} Answers to Submit`}
                              </span>
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Bottom Chapter Navigation Footer */}
                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
                    {prevLesson ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(prevLesson.question.id)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Prev: {prevLesson.question.title.slice(0, 32)}...</span>
                      </button>
                    ) : (
                      <div />
                    )}

                    {nextLesson ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(nextLesson.question.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                      >
                        <span>Next: {nextLesson.question.title.slice(0, 32)}...</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <Link
                        href="/dashboard/system-design"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs transition-all"
                      >
                        <span>Back to System Design Hub</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </main>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
