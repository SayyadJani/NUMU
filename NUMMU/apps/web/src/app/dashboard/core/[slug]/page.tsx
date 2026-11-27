'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Database,
  Cpu,
  Network,
  Code2,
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
  CORE_CS_TOPICS,
  CORE_STORAGE_KEY,
  DIFF_CLS,
  SUBJECT_LABELS,
  buildDefaultQuizForTopic,
  mapBackendSubjectsToCoreTopics,
  parseExplanationToNote,
  type CoreQuestion,
  type CoreSubjectSlug,
  type CoreTopic,
} from '@/lib/data/core-cs-data';

type NextLinkHref = React.ComponentProps<typeof Link>['href'];

const SUBJECT_TABS: Array<{
  slug: CoreSubjectSlug;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { slug: 'dbms', label: 'DBMS & SQL', icon: Database },
  { slug: 'os', label: 'Operating Systems', icon: Cpu },
  { slug: 'cn', label: 'Computer Networks', icon: Network },
  { slug: 'oops', label: 'OOPs Concepts', icon: Code2 },
];

export default function CoreTopicTutorialPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const quizSectionRef = useRef<HTMLDivElement | null>(null);

  const rawSlug = (params?.slug || 'dbms').toLowerCase();
  const queryQuestionId = searchParams.get('q') || '';

  const [topics, setTopics] = useState<CoreTopic[]>(CORE_CS_TOPICS);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [activeViewTab, setActiveViewTab] = useState<'tutorial' | 'quiz' | 'notes'>('tutorial');

  // Personal note state for active question
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [savedNotesByQuestion, setSavedNotesByQuestion] = useState<Record<string, string>>({});

  // 5-Question Topic Mastery Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    let mounted = true;
    const completedSet = new Set<string>(['c1', 'c2', 'c5', 'c9', 'c12', 'c13']);

    if (typeof window !== 'undefined') {
      const cached = window.localStorage.getItem(CORE_STORAGE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as CoreTopic[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const rehydrated = parsed.map((t) => ({
              ...t,
              questions: (t.questions || []).map((q) => {
                if (q.completed) completedSet.add(q.id);
                const enriched = parseExplanationToNote(q.explanation, q.id, q.title);
                return {
                  ...q,
                  ...enriched,
                };
              }),
            }));
            setTopics(rehydrated);
          }
        } catch {
          // ignore
        }
      }
      const savedNotes = window.localStorage.getItem('numu_core_question_notes_v1');
      if (savedNotes) {
        try {
          setSavedNotesByQuestion(JSON.parse(savedNotes));
        } catch {
          // ignore
        }
      }
    }

    practiceService
      .getCoreSubjects()
      .then((subjects) => {
        if (!mounted || !subjects || subjects.length === 0) return;
        const mapped = mapBackendSubjectsToCoreTopics(subjects).map((t) => ({
          ...t,
          questions: t.questions.map((q) => ({
            ...q,
            completed: q.completed || completedSet.has(q.id),
          })),
        }));
        if (mapped.length > 0) {
          setTopics(mapped);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(CORE_STORAGE_KEY, JSON.stringify(mapped));
          }
        }
      })
      .catch(() => {
        // use fallback / cached topics
      });

    return () => {
      mounted = false;
    };
  }, []);

  const activeSubject: CoreSubjectSlug = useMemo(() => {
    if (rawSlug === 'dbms' || rawSlug === 'os' || rawSlug === 'cn' || rawSlug === 'oops') {
      return rawSlug;
    }
    const matchedTopic = topics.find(
      (t) => t.slug.toLowerCase() === rawSlug || t.id.toLowerCase() === rawSlug,
    );
    if (matchedTopic) return matchedTopic.subject;

    for (const t of topics) {
      if (t.questions.some((q) => q.id.toLowerCase() === rawSlug)) {
        return t.subject;
      }
    }
    return 'dbms';
  }, [rawSlug, topics]);

  const subjectTopics = useMemo(
    () => topics.filter((t) => t.subject === activeSubject),
    [topics, activeSubject],
  );

  const subjectLessons = useMemo(() => {
    const list: Array<{ topic: CoreTopic; question: CoreQuestion; globalIndex: number }> = [];
    let idx = 0;
    subjectTopics.forEach((t) => {
      t.questions.forEach((q) => {
        list.push({ topic: t, question: q, globalIndex: idx++ });
      });
    });
    return list;
  }, [subjectTopics]);

  const activeLessonIndex = useMemo(() => {
    if (queryQuestionId) {
      const foundIdx = subjectLessons.findIndex((item) => item.question.id === queryQuestionId);
      if (foundIdx >= 0) return foundIdx;
    }
    const byQSlug = subjectLessons.findIndex(
      (item) => item.question.id.toLowerCase() === rawSlug,
    );
    if (byQSlug >= 0) return byQSlug;

    const byTopicSlug = subjectLessons.findIndex(
      (item) => item.topic.slug.toLowerCase() === rawSlug,
    );
    if (byTopicSlug >= 0) return byTopicSlug;

    return 0;
  }, [queryQuestionId, rawSlug, subjectLessons]);

  const activeLesson = subjectLessons[activeLessonIndex] || subjectLessons[0] || null;
  const prevLesson = activeLessonIndex > 0 ? subjectLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex < subjectLessons.length - 1
      ? subjectLessons[activeLessonIndex + 1]
      : null;

  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setActiveViewTab('tutorial');
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (activeLesson) {
      setNoteText(savedNotesByQuestion[activeLesson.question.id] || '');
    }
  }, [activeLesson?.question.id, savedNotesByQuestion]);

  const selectLesson = (qId: string, subj: CoreSubjectSlug = activeSubject) => {
    router.push(`/dashboard/core/${subj}?q=${encodeURIComponent(qId)}` as any);
  };

  const markQuestionCompleted = (topicId: string, qId: string) => {
    const next = topics.map((t) =>
      t.id !== topicId
        ? t
        : {
            ...t,
            questions: t.questions.map((q) =>
              q.id === qId ? { ...q, completed: true } : q,
            ),
          },
    );
    setTopics(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CORE_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const jumpToQuiz = () => {
    setActiveViewTab('quiz');
    setTimeout(() => {
      quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const quizQuestions = useMemo(() => {
    if (!activeLesson) return [];
    const list = activeLesson.question.quizQuestions;
    if (Array.isArray(list) && list.length > 0) return list;
    return buildDefaultQuizForTopic(activeLesson.question.title);
  }, [activeLesson]);

  const requiredCorrect = useMemo(() => {
    if (!activeLesson) return 4;
    if (
      typeof activeLesson.question.passThreshold === 'number' &&
      activeLesson.question.passThreshold >= 1
    ) {
      return Math.min(quizQuestions.length, activeLesson.question.passThreshold);
    }
    const pct = activeLesson.question.passPercentage || 80;
    return Math.max(1, Math.ceil((pct / 100) * quizQuestions.length));
  }, [activeLesson, quizQuestions.length]);

  const passPercentageLabel = useMemo(() => {
    if (quizQuestions.length === 0) return 80;
    return Math.round((requiredCorrect / quizQuestions.length) * 100);
  }, [requiredCorrect, quizQuestions.length]);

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
        eventType: 'CORE_TOPIC_COMPLETED',
        featureType: 'CORE_CS',
        entityId: activeLesson.question.id,
        topicId: activeLesson.topic.id,
        xpAmount: activeLesson.question.xpReward || 20,
        metadata: {
          score,
          totalQuestions: quizQuestions.length,
          requiredCorrect,
          questionTitle: activeLesson.question.title,
        },
      });
    } else {
      void practiceService.recordPracticeEvent({
        eventType: 'CORE_QUIZ_FAILED',
        featureType: 'CORE_CS',
        entityId: activeLesson.question.id,
        topicId: activeLesson.topic.id,
        xpAmount: 0,
        idempotencyKey: `core_quiz_failed:${activeLesson.question.id}:${Date.now()}`,
        metadata: {
          score,
          totalQuestions: quizQuestions.length,
          requiredCorrect,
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
      window.localStorage.setItem('numu_core_question_notes_v1', JSON.stringify(updatedMap));
    }
    try {
      await notesService.createNote({
        title: `Core CS (${SUBJECT_LABELS[activeSubject]}): ${q.title}`,
        content: noteText,
        category: 'interview',
        tags: ['Core CS', SUBJECT_LABELS[activeSubject], ...(q.tags || [])],
        isPinned: false,
        color: 'emerald',
        linkedProblem: {
          title: q.title,
          href: `/dashboard/core/${activeSubject}?q=${q.id}`,
        },
      });
    } catch {
      // Saved in local question notes map
    } finally {
      setNoteSaving(false);
      setNoteSavedToast(true);
      setTimeout(() => setNoteSavedToast(false), 2500);
    }
  };

  const subjectCompletedCount = subjectLessons.filter((l) => l.question.completed).length;
  const subjectTotalCount = subjectLessons.length;
  const subjectPct =
    subjectTotalCount > 0 ? Math.round((subjectCompletedCount / subjectTotalCount) * 100) : 0;

  return (
    <div className="h-screen max-h-screen overflow-hidden flex flex-col bg-white select-none">
      {/* ══ 1. Unified Top Tutorial Sub-Bar (Back Link | Subject Switcher | Mastery & Prev/Next) ══ */}
      <div className="h-12 bg-slate-50/90 border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
        {/* Left: Back to Hub + 4 Subject Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/dashboard/core"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 text-xs font-bold transition-colors shrink-0 shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-emerald-700" />
            <span>Core CS Hub</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 mx-1 shrink-0" />

          {SUBJECT_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.slug === activeSubject;
            return (
              <Link
                key={tab.slug}
                href={`/dashboard/core/${tab.slug}` as NextLinkHref}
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

        {/* Right: Subject Mastery Progress + Compact Prev/Next Chapter Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Mastery:</span>
            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${subjectPct}%` }}
              />
            </div>
            <span className="font-extrabold text-emerald-700 tabular-nums">
              {subjectCompletedCount}/{subjectTotalCount} ({subjectPct}%)
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden xl:block" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && selectLesson(prevLesson.question.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
              title="Previous Chapter"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <span className="px-2 text-xs font-extrabold text-slate-600 tabular-nums">
              {activeLessonIndex + 1} / {subjectLessons.length}
            </span>

            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && selectLesson(nextLesson.question.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
              title="Next Chapter"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ══ 2. Split Workspace: Left Chapter Outline Sidebar + Right Editorial & Quiz Pane ══ */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* ── Left Chapter Outline Progress Timeline Sidebar ── */}
        <CourseTimelineSidebar
          trackTitle={SUBJECT_LABELS[activeSubject]}
          completedCount={subjectCompletedCount}
          totalCount={subjectTotalCount}
          searchQuery={sidebarSearch}
          onSearchChange={setSidebarSearch}
          activeId={activeLesson?.question.id || ''}
          onSelect={(id) => selectLesson(id)}
          groups={subjectTopics
            .map((topic): TimelineTopicGroup => {
              const filteredQs = topic.questions.filter((q) =>
                !sidebarSearch.trim()
                  ? true
                  : q.title.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
                    (q.tags || []).some((tag) =>
                      tag.toLowerCase().includes(sidebarSearch.toLowerCase()),
                    ),
              );
              return {
                id: topic.id,
                name: topic.name,
                items: filteredQs.map((q) => ({
                  id: q.id,
                  title: q.title,
                  duration: q.readTime || '15 mins',
                  difficulty: q.difficulty,
                  completed: Boolean(q.completed),
                  kind: 'cheat_sheet',
                })),
              };
            })
            .filter((g) => g.items.length > 0)}
        />

        {/* ── Right Main Editorial & Quiz Pane ── */}
        <div className="flex-1 min-w-0 flex flex-col h-full bg-white overflow-hidden">
          {!activeLesson ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">
                No chapters found for this subject.
              </p>
              <Link
                href="/dashboard/core"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] text-white text-xs font-bold"
              >
                Return to Core CS Hub
              </Link>
            </div>
          ) : (
            <>
              {/* Top Sub-Tab Bar inside Right Pane (matching DSA Problem Workspace Tabs) */}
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
                    <span>Tutorial &amp; Code Examples</span>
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
                    <span>Topic Quiz ({requiredCorrect}/{quizQuestions.length} to Pass)</span>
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
                    {savedNotesByQuestion[activeLesson.question.id] && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    )}
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-2">
                  {activeLesson.question.completed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Topic Completed ✓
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
                        <span>Verify Topic ({requiredCorrect}/{quizQuestions.length} Quiz)</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Scrollable Editorial Body (no visible scrollbar) */}
              <main
                ref={mainScrollRef}
                className="flex-1 overflow-y-auto no-scrollbar px-6 sm:px-10 lg:px-12 py-7 select-text"
              >
                <div className="max-w-4xl space-y-7 pb-10">
                  {/* ── Clean Editorial Chapter Header ── */}
                  <div className="space-y-3 border-b border-slate-200/80 pb-6">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
                          Chapter {activeLessonIndex + 1} of {subjectLessons.length} •{' '}
                          {SUBJECT_LABELS[activeSubject]}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            DIFF_CLS[activeLesson.question.difficulty]
                          }`}
                        >
                          {activeLesson.question.difficulty}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {activeLesson.question.readTime || '5 min'} read
                        </span>
                      </div>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                      {activeLesson.question.title}
                    </h1>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {(activeLesson.question.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200/60"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* ══ TAB 3: Personal Notes Tab ══ */}
                  {activeViewTab === 'notes' && (
                    <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-200/90 space-y-4 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <StickyNote className="w-4 h-4 text-amber-600" />
                            <span>Personal Revision Note</span>
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Save your own summary, mnemonics, or key formulas for{' '}
                            <strong>{activeLesson.question.title}</strong>.
                          </p>
                        </div>
                        {noteSavedToast && (
                          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Saved to Notebook!
                          </span>
                        )}
                      </div>

                      <textarea
                        rows={7}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Write your personal revision notes, SQL/OS rules, or interview reminders here..."
                        className="w-full p-4 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm leading-relaxed text-slate-800 focus:outline-none focus:border-amber-500"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveViewTab('tutorial')}
                          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Back to Tutorial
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

                  {/* ══ TAB 1: W3Schools-Style Tutorial, Modular Sections & Custom Fields ══ */}
                  {activeViewTab === 'tutorial' && (
                    <div className="space-y-7">
                      {/* 1. Concept Overview Callout */}
                      {activeLesson.question.summary && (
                        <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 border-l-4 border-l-[#0b5c39] space-y-1.5">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Concept Summary</span>
                          </div>
                          <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed font-medium">
                            {activeLesson.question.summary}
                          </p>
                        </div>
                      )}

                      {activeLesson.question.prerequisites &&
                        activeLesson.question.prerequisites.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
                            <span className="font-bold text-slate-700">Prerequisites:</span>
                            {activeLesson.question.prerequisites.map((pr, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-semibold"
                              >
                                {pr}
                              </span>
                            ))}
                          </div>
                        )}

                      {/* Render Admin-Authored Modular Content Sections in Order if Present */}
                      {activeLesson.question.contentSections &&
                      activeLesson.question.contentSections.length > 0 ? (
                        activeLesson.question.contentSections.map((sec, secIdx) => {
                          if (sec.type === 'explanation') {
                            const paras =
                              sec.paragraphs && sec.paragraphs.length > 0
                                ? sec.paragraphs
                                : (sec.content || '')
                                    .split(/\n\s*\n/)
                                    .map((p) => p.trim())
                                    .filter(Boolean);
                            if (paras.length === 0) return null;
                            return (
                              <div key={sec.id || secIdx} className="space-y-3">
                                <h2 className="text-lg font-extrabold text-slate-900">
                                  {sec.title || 'How It Works Under the Hood'}
                                </h2>
                                <div className="space-y-3">
                                  {paras.map((para, i) => (
                                    <p
                                      key={i}
                                      className="text-sm sm:text-[15px] text-slate-600 leading-relaxed"
                                    >
                                      {para}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            );
                          }

                          if (sec.type === 'code' && sec.code) {
                            const bKey = sec.id || `code-${secIdx}`;
                            return (
                              <NumberedCodeBlock
                                key={bKey}
                                variant="production"
                                title={sec.title || 'Example'}
                                language={sec.language || 'sql'}
                                code={sec.code}
                                output={sec.output}
                              />
                            );
                          }

                          if (sec.type === 'key_points') {
                            const pts = (sec.items || []).filter(Boolean);
                            if (pts.length === 0) return null;
                            return (
                              <div key={sec.id || secIdx} className="space-y-3.5">
                                <h2 className="text-lg font-extrabold text-slate-900">
                                  {sec.title || 'Key Technical Rules & Takeaways'}
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                  {pts.map((pt, idx) => (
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
                            );
                          }

                          if (
                            sec.type === 'comparison_table' &&
                            sec.headers &&
                            sec.headers.length > 0
                          ) {
                            return (
                              <div key={sec.id || secIdx} className="space-y-3">
                                <h2 className="text-lg font-extrabold text-slate-900">
                                  {sec.title || 'Technical Comparison'}
                                </h2>
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                                  <table className="w-full text-xs sm:text-[13px] border-collapse">
                                    <thead>
                                      <tr className="bg-slate-100/90 text-slate-900 font-extrabold border-b border-slate-200">
                                        {sec.headers.map((h, hi) => (
                                          <th key={hi} className="px-4 py-3 text-left">
                                            {h}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                      {(sec.rows || []).map((row, ri) => (
                                        <tr key={ri} className="hover:bg-slate-50/60">
                                          {sec.headers!.map((_, ci) => (
                                            <td
                                              key={ci}
                                              className={`px-4 py-2.5 ${
                                                ci === 0
                                                  ? 'font-bold text-slate-900'
                                                  : 'text-slate-600'
                                              }`}
                                            >
                                              {row[ci] || '—'}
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

                          if (sec.type === 'callout' && sec.content) {
                            const isWarn = sec.calloutVariant === 'warning';
                            const isComp = sec.calloutVariant === 'complexity';
                            const isNote = sec.calloutVariant === 'note';
                            const boxCls = isWarn
                              ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                              : isComp
                                ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                                : isNote
                                  ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                                  : 'bg-amber-50/80 border-amber-200/90 text-amber-950';
                            return (
                              <div
                                key={sec.id || secIdx}
                                className={`p-5 rounded-2xl border flex items-start gap-3.5 ${boxCls}`}
                              >
                                <div className="w-9 h-9 rounded-xl bg-white/80 border border-current/15 flex items-center justify-center shrink-0">
                                  <Lightbulb className="w-5 h-5" />
                                </div>
                                <div className="space-y-1">
                                  <div className="text-xs font-extrabold uppercase tracking-wider opacity-90">
                                    {sec.title || 'Interviewer Pro-Tip'}
                                  </div>
                                  <p className="text-xs sm:text-sm leading-relaxed font-medium">
                                    {sec.content}
                                  </p>
                                </div>
                              </div>
                            );
                          }

                          if (sec.type === 'custom_field' && sec.content) {
                            return (
                              <div
                                key={sec.id || secIdx}
                                className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2"
                              >
                                <div className="text-xs font-extrabold uppercase tracking-wider text-[#0b5c39]">
                                  {sec.title}
                                </div>
                                {sec.customFieldType === 'url' ? (
                                  <a
                                    href={sec.content}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-sm font-semibold text-emerald-700 hover:underline break-all"
                                  >
                                    {sec.content}
                                  </a>
                                ) : sec.customFieldType === 'code' ? (
                                  <pre className="p-3.5 rounded-xl bg-slate-900 text-emerald-100 font-mono text-xs overflow-x-auto">
                                    <code>{sec.content}</code>
                                  </pre>
                                ) : sec.customFieldType === 'list' ? (
                                  <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                                    {sec.content
                                      .split('\n')
                                      .map((l) => l.trim())
                                      .filter(Boolean)
                                      .map((li, i) => (
                                        <li key={i}>{li}</li>
                                      ))}
                                  </ul>
                                ) : (
                                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                    {sec.content}
                                  </p>
                                )}
                              </div>
                            );
                          }

                          return null;
                        })
                      ) : (
                        /* Standard Fallback Rendering for Default Enrichment Chapters */
                        <>
                          {activeLesson.question.detailedExplanation &&
                            activeLesson.question.detailedExplanation.length > 0 && (
                              <div className="space-y-3">
                                <h2 className="text-lg font-extrabold text-slate-900">
                                  How It Works Under the Hood
                                </h2>
                                <div className="space-y-3">
                                  {activeLesson.question.detailedExplanation.map((para, i) => (
                                    <p
                                      key={i}
                                      className="text-sm sm:text-[15px] text-slate-600 leading-relaxed"
                                    >
                                      {para}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}

                          {activeLesson.question.codeExample && (
                            <NumberedCodeBlock
                              variant="production"
                              title={activeLesson.question.codeExample.title}
                              language={activeLesson.question.codeExample.language || 'sql'}
                              code={activeLesson.question.codeExample.code}
                              output={activeLesson.question.codeExample.output}
                            />
                          )}

                          {activeLesson.question.keyPoints &&
                            activeLesson.question.keyPoints.length > 0 && (
                              <div className="space-y-3.5">
                                <h2 className="text-lg font-extrabold text-slate-900">
                                  Key Technical Rules &amp; Takeaways
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                  {activeLesson.question.keyPoints.map((pt, idx) => (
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
                            )}

                          {activeLesson.question.interviewTip && (
                            <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-start gap-3.5">
                              <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                                <Lightbulb className="w-5 h-5" />
                              </div>
                              <div className="space-y-1">
                                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                                  Interviewer Pro-Tip
                                </div>
                                <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium">
                                  {activeLesson.question.interviewTip}
                                </p>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* ══ 5-Question Topic Mastery Verification Quiz Section (Always visible below tutorial or in Quiz tab) ══ */}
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
                                Topic Mastery Quiz ({quizQuestions.length} Questions)
                              </h2>
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Pass Criteria: {requiredCorrect}/{quizQuestions.length} Correct (
                                {passPercentageLabel}%)
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Answer at least {requiredCorrect} out of {quizQuestions.length} questions right to mark this topic as Completed.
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
                          className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-150 ${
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
                                  ? `🎉 Topic Mastery Verified! You scored ${correctCount} / ${quizQuestions.length} (${Math.round(
                                      (correctCount / Math.max(1, quizQuestions.length)) * 100,
                                    )}%)`
                                  : `You scored ${correctCount} / ${quizQuestions.length} — Need ${requiredCorrect} / ${quizQuestions.length} (${passPercentageLabel}%) to Complete`}
                              </div>
                              <p className="text-xs mt-0.5 opacity-90">
                                {quizPassed
                                  ? 'This topic has been marked as Completed in your Core CS curriculum.'
                                  : `Review the explanations below and click "Retry Quiz" to score at least ${requiredCorrect}/${quizQuestions.length}.`}
                              </p>
                            </div>
                          </div>

                          {quizPassed && nextLesson ? (
                            <button
                              type="button"
                              onClick={() => selectLesson(nextLesson.question.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                            >
                              <span>Next Chapter</span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          ) : !quizPassed ? (
                            <button
                              type="button"
                              onClick={handleRetryQuiz}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Retry Quiz</span>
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
                            Answered {answeredCount} of {quizQuestions.length} questions • Need{' '}
                            <strong className="text-emerald-700">
                              {requiredCorrect}/{quizQuestions.length} ({passPercentageLabel}%)
                            </strong>{' '}
                            correct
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
                                  ? 'Submit Quiz & Complete Topic'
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
                        <span>Prev: {prevLesson.question.title.slice(0, 30)}...</span>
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
                        <span>Next: {nextLesson.question.title.slice(0, 30)}...</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <Link
                        href="/dashboard/core"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs transition-all"
                      >
                        <span>Back to Core CS Hub</span>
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
