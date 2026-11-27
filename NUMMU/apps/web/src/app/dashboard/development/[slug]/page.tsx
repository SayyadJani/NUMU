'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Monitor,
  Server,
  Database,
  Cloud,
  GitBranch,
  Clock,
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
  DEV_CURRICULUM_LESSONS,
  DEV_STORAGE_KEY,
  DEV_TRACK_META,
  extractLessonsFromBackendTracks,
  type DevLessonItem,
  type DevTrackSlug,
} from '@/data/development-mock';

type NextLinkHref = React.ComponentProps<typeof Link>['href'];

const TRACK_TABS: Array<{
  slug: DevTrackSlug;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { slug: 'track-fe', label: 'Frontend & UI', icon: Monitor },
  { slug: 'track-be', label: 'Backend & APIs', icon: Server },
  { slug: 'track-db', label: 'Databases', icon: Database },
  { slug: 'track-devops', label: 'DevOps & Cloud', icon: Cloud },
  { slug: 'track-sys', label: 'Fullstack Arch', icon: GitBranch },
];

const DIFF_BADGE_CLS: Record<DevLessonItem['difficulty'], string> = {
  Beginner: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Intermediate: 'text-amber-700 bg-amber-50 border-amber-200',
  Advanced: 'text-rose-700 bg-rose-50 border-rose-200',
};

export default function DevelopmentTutorialPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const quizSectionRef = useRef<HTMLDivElement | null>(null);

  const rawSlug = (params?.slug || 'track-fe').toLowerCase();
  const queryLessonId = searchParams.get('q') || '';

  const [lessons, setLessons] = useState<DevLessonItem[]>(DEV_CURRICULUM_LESSONS);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [activeViewTab, setActiveViewTab] = useState<'tutorial' | 'quiz' | 'notes'>('tutorial');

  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [savedNotesByLesson, setSavedNotesByLesson] = useState<Record<string, string>>({});

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    let mounted = true;
    let completedMap: Record<string, boolean> = {};
    if (typeof window !== 'undefined') {
      const cached = window.localStorage.getItem(DEV_STORAGE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as Record<string, boolean>;
          if (parsed && typeof parsed === 'object') {
            completedMap = parsed;
            setLessons((prev) =>
              prev.map((l) => (parsed[l.id] !== undefined ? { ...l, completed: parsed[l.id]! } : l)),
            );
          }
        } catch {
          // ignore
        }
      }
      const savedNotes = window.localStorage.getItem('numu_dev_notes_v1');
      if (savedNotes) {
        try {
          setSavedNotesByLesson(JSON.parse(savedNotes));
        } catch {
          // ignore
        }
      }
    }

    practiceService
      .getDevelopmentTracks()
      .then((backendTracks) => {
        if (!mounted || !backendTracks || backendTracks.length === 0) return;
        const mapped = extractLessonsFromBackendTracks(backendTracks, completedMap);
        if (mapped.length > 0) {
          setLessons(mapped);
        }
      })
      .catch(() => {
        // use local lessons
      });

    return () => {
      mounted = false;
    };
  }, []);

  const activeLessonIndex = useMemo(() => {
    if (queryLessonId) {
      const byQ = lessons.findIndex((l) => l.id.toLowerCase() === queryLessonId.toLowerCase());
      if (byQ >= 0) return byQ;
    }
    const byId = lessons.findIndex((l) => l.id.toLowerCase() === rawSlug);
    if (byId >= 0) return byId;

    const byModule = lessons.findIndex((l) => l.moduleId.toLowerCase() === rawSlug);
    if (byModule >= 0) return byModule;

    const byTrack = lessons.findIndex((l) => l.trackSlug.toLowerCase() === rawSlug);
    if (byTrack >= 0) return byTrack;

    return 0;
  }, [queryLessonId, rawSlug, lessons]);

  const activeLesson = lessons[activeLessonIndex] || lessons[0] || null;
  const activeTrackSlug: DevTrackSlug = activeLesson?.trackSlug || 'track-fe';
  const prevLesson = activeLessonIndex > 0 ? lessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex < lessons.length - 1 ? lessons[activeLessonIndex + 1] : null;

  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setActiveViewTab('tutorial');
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (activeLesson) {
      setNoteText(savedNotesByLesson[activeLesson.id] || '');
    }
  }, [activeLesson?.id, savedNotesByLesson]);

  const selectLesson = (lessonId: string) => {
    const target = lessons.find((l) => l.id === lessonId);
    const track = target?.trackSlug || activeTrackSlug;
    router.push(`/dashboard/development/${track}?q=${encodeURIComponent(lessonId)}` as any);
  };

  const markLessonCompleted = (lessonId: string) => {
    setLessons((prev) => {
      const next = prev.map((l) => (l.id === lessonId ? { ...l, completed: true } : l));
      if (typeof window !== 'undefined') {
        const map: Record<string, boolean> = {};
        next.forEach((l) => {
          map[l.id] = l.completed;
        });
        window.localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(map));
      }
      return next;
    });
  };

  const jumpToQuiz = () => {
    setActiveViewTab('quiz');
    setTimeout(() => {
      quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const quizQuestions = activeLesson?.quizQuestions || [];
  const requiredCorrect = Math.max(1, Math.ceil(quizQuestions.length * 0.67));
  const passPercentageLabel =
    quizQuestions.length > 0 ? Math.round((requiredCorrect / quizQuestions.length) * 100) : 67;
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
      markLessonCompleted(activeLesson.id);
      void practiceService.recordPracticeEvent({
        eventType: 'DEV_MILESTONE_COMPLETED',
        featureType: 'DEVELOPMENT',
        entityId: activeLesson.id,
        xpAmount: 25,
        metadata: {
          score,
          totalQuestions: quizQuestions.length,
          lessonTitle: activeLesson.title,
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
    setNoteSaving(true);
    const updatedMap = { ...savedNotesByLesson, [activeLesson.id]: noteText };
    setSavedNotesByLesson(updatedMap);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('numu_dev_notes_v1', JSON.stringify(updatedMap));
    }
    try {
      await notesService.createNote({
        title: `Development (${activeLesson.trackLabel}): ${activeLesson.title}`,
        content: noteText,
        category: 'web-dev',
        tags: ['Development', activeLesson.trackLabel, ...activeLesson.tags],
        isPinned: false,
        color: 'emerald',
        linkedProblem: {
          title: activeLesson.title,
          href: `/dashboard/development/${activeLesson.trackSlug}?q=${activeLesson.id}`,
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

  const sidebarGroups: TimelineTopicGroup[] = useMemo(() => {
    const groupMap = new Map<string, TimelineTopicGroup>();
    lessons.forEach((l) => {
      if (sidebarSearch.trim()) {
        const q = sidebarSearch.toLowerCase();
        const matches =
          l.title.toLowerCase().includes(q) ||
          l.moduleTitle.toLowerCase().includes(q) ||
          l.tags.some((t) => t.toLowerCase().includes(q));
        if (!matches) return;
      }
      const existing = groupMap.get(l.moduleId);
      const item = {
        id: l.id,
        title: l.title,
        duration: l.duration,
        difficulty: l.difficulty,
        completed: l.completed,
        kind: l.kind,
      };
      if (existing) {
        existing.items.push(item);
      } else {
        groupMap.set(l.moduleId, {
          id: l.moduleId,
          name: l.moduleTitle,
          items: [item],
        });
      }
    });
    return Array.from(groupMap.values());
  }, [lessons, sidebarSearch]);

  const completedCount = lessons.filter((l) => l.completed).length;
  const totalCount = lessons.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="h-screen max-h-screen overflow-hidden flex flex-col bg-white select-none">
      {/* ══ 1. Unified Top Tutorial Sub-Bar ══ */}
      <div className="h-12 bg-slate-50/90 border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/dashboard/development"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 text-xs font-bold transition-colors shrink-0 shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-emerald-700" />
            <span>Development Hub</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 mx-1 shrink-0" />

          {TRACK_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.slug === activeTrackSlug;
            const firstInTrack = lessons.find((l) => l.trackSlug === tab.slug) || lessons[0];
            return (
              <Link
                key={tab.slug}
                href={
                  `/dashboard/development/${tab.slug}?q=${firstInTrack?.id || 'fe-1'}` as NextLinkHref
                }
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
            <span className="font-semibold text-slate-500">Course Progress:</span>
            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-extrabold text-emerald-700 tabular-nums">
              {completedCount}/{totalCount} ({pct}%)
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden xl:block" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && selectLesson(prevLesson.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <span className="px-2 text-xs font-extrabold text-slate-600 tabular-nums">
              {activeLessonIndex + 1} / {lessons.length}
            </span>

            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && selectLesson(nextLesson.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ══ 2. Split Workspace: Left Progress Timeline Sidebar + Right Cheat Sheet & Practice Reader ══ */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <CourseTimelineSidebar
          trackTitle={DEV_TRACK_META[activeTrackSlug]?.label || 'Fullstack Development'}
          completedCount={completedCount}
          totalCount={totalCount}
          searchQuery={sidebarSearch}
          onSearchChange={setSidebarSearch}
          activeId={activeLesson?.id || ''}
          onSelect={(id) => selectLesson(id)}
          groups={sidebarGroups}
        />

        {/* Right Main Cheat Sheet & Code Reader */}
        <div className="flex-1 min-w-0 flex flex-col h-full bg-white overflow-hidden">
          {!activeLesson ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">No development lessons found.</p>
              <Link
                href="/dashboard/development"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] text-white text-xs font-bold"
              >
                Return to Development Hub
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
                    <span>Cheat Sheet &amp; Code Snippets</span>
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
                    <span>Coding Practice Quiz ({requiredCorrect}/{quizQuestions.length} to Pass)</span>
                    {activeLesson.completed && (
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
                  {activeLesson.completed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Session Completed ✓
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => markLessonCompleted(activeLesson.id)}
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

              {/* Scrollable Main Content */}
              <main
                ref={mainScrollRef}
                className="flex-1 overflow-y-auto no-scrollbar px-6 sm:px-10 lg:px-12 py-7 select-text"
              >
                <div className="max-w-4xl space-y-7 pb-10">
                  {/* Breadcrumb & Chapter Header (matches "Todos Application > On-Demand Session | Cheat Sheet") */}
                  <div className="space-y-3 border-b border-slate-200/80 pb-6">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 font-semibold">
                      <span>{activeLesson.trackLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span>{activeLesson.moduleTitle}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-emerald-700 font-bold">{activeLesson.title}</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
                        Session {activeLessonIndex + 1} of {lessons.length}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          DIFF_BADGE_CLS[activeLesson.difficulty]
                        }`}
                      >
                        {activeLesson.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {activeLesson.duration}
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-black text-[#122647] tracking-tight leading-tight">
                      {activeLesson.title}
                    </h1>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {activeLesson.tags.map((tag) => (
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
                            <span>Developer Cheat Sheet Note</span>
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Save your own code snippets or reminders for{' '}
                            <strong>{activeLesson.title}</strong>.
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
                        placeholder="Write your code notes, CLI commands, or pitfalls here..."
                        className="w-full p-4 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm leading-relaxed text-slate-800 focus:outline-none focus:border-amber-500"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveViewTab('tutorial')}
                          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Back to Cheat Sheet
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

                  {/* Cheat Sheet Tutorial Tab */}
                  {activeViewTab === 'tutorial' && (
                    <div className="space-y-8">
                      {/* Section 1: Most Commonly Made Mistakes */}
                      <div className="space-y-4">
                        <h2 className="text-xl font-black text-[#122647]">
                          1. Most Commonly Made Mistakes
                        </h2>

                        <h3 className="text-base font-extrabold text-[#122647]">
                          {activeLesson.commonMistakesTable.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {activeLesson.summary}
                        </p>

                        {/* Blue-Header Cheat Sheet Table (exact style from screenshot) */}
                        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs max-w-2xl">
                          <table className="w-full text-xs sm:text-[13px] border-collapse">
                            <thead>
                              <tr className="bg-[#185adb] text-white font-extrabold">
                                {activeLesson.commonMistakesTable.headers.map((h, hi) => (
                                  <th
                                    key={hi}
                                    className="px-4 py-3 text-center border-r border-blue-500 last:border-r-0"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-[#f4f8ff]">
                              {activeLesson.commonMistakesTable.rows.map((row, ri) => (
                                <tr key={ri} className="hover:bg-blue-50/70">
                                  {row.map((cell, ci) => (
                                    <td
                                      key={ci}
                                      className={`px-4 py-3 text-center border-r border-slate-200/80 last:border-r-0 ${
                                        ci === 0 || ci === 2
                                          ? 'font-mono text-slate-800 font-semibold'
                                          : 'text-slate-600'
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

                      {/* Section 1.2: Mistake vs Correct Code Block */}
                      <div className="space-y-5">
                        <h3 className="text-base font-extrabold text-[#122647]">
                          {activeLesson.mistakeVsCorrect.ruleTitle}
                        </h3>

                        {/* 1.2.1 Mistake Code Box (Dark Crimson with Line Numbers & Floating Language Pill) */}
                        <div className="space-y-3">
                          <div className="text-xs font-extrabold text-[#122647]">1.2.1 Mistake:</div>
                          <NumberedCodeBlock
                            variant="mistake"
                            code={activeLesson.mistakeVsCorrect.mistakeCode}
                            badgeLabel={activeLesson.mistakeVsCorrect.mistakeLabel}
                            language={activeLesson.mistakeVsCorrect.mistakeLanguage}
                          />
                        </div>

                        {/* 1.2.2 Correct Code Box (Dark Emerald with Line Numbers & Floating Language Pill) */}
                        <div className="space-y-3">
                          <div className="text-xs font-extrabold text-emerald-800">
                            1.2.2 Correct Implementation:
                          </div>
                          <NumberedCodeBlock
                            variant="correct"
                            code={activeLesson.mistakeVsCorrect.correctCode}
                            badgeLabel={activeLesson.mistakeVsCorrect.correctLabel}
                            language={activeLesson.mistakeVsCorrect.correctLanguage}
                          />
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                          {activeLesson.mistakeVsCorrect.explanation}
                        </p>
                      </div>

                      {/* Section 2: Production Implementation Snippet */}
                      <div className="space-y-3">
                        <h2 className="text-lg font-extrabold text-[#122647]">
                          2. Production Reference — {activeLesson.productionCode.title}
                        </h2>
                        <NumberedCodeBlock
                          variant="production"
                          title={activeLesson.productionCode.title}
                          language={activeLesson.productionCode.language}
                          code={activeLesson.productionCode.code}
                          output={activeLesson.productionCode.output}
                        />
                      </div>

                      {/* Section 3: Key Takeaways */}
                      <div className="space-y-3.5">
                        <h2 className="text-lg font-extrabold text-[#122647]">
                          3. Key Engineering Takeaways
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {activeLesson.keyTakeaways.map((pt, idx) => (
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

                      {/* Senior Engineer Tip */}
                      <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-start gap-3.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                          <Lightbulb className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                            Senior Engineer Code Review Tip
                          </div>
                          <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium">
                            {activeLesson.seniorTip}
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
                                Session Verification Quiz ({quizQuestions.length} Questions)
                              </h2>
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Pass Criteria: {requiredCorrect}/{quizQuestions.length} Correct (
                                {passPercentageLabel}%)
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Pass this quick check to mark the session green on your left progress timeline.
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
                                  ? `🎉 Session Completed! Score: ${correctCount}/${quizQuestions.length}`
                                  : `Score: ${correctCount}/${quizQuestions.length} — Need ${requiredCorrect}/${quizQuestions.length} to Complete`}
                              </div>
                              <p className="text-xs mt-0.5 opacity-90">
                                {quizPassed
                                  ? 'Your progress timeline on the left has been updated.'
                                  : 'Review the explanations below and retry.'}
                              </p>
                            </div>
                          </div>

                          {quizPassed && nextLesson ? (
                            <button
                              type="button"
                              onClick={() => selectLesson(nextLesson.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                            >
                              <span>Next Session</span>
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
                                  ? 'Submit Quiz & Complete Session'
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
                        onClick={() => selectLesson(prevLesson.id)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Prev: {prevLesson.title.slice(0, 32)}...</span>
                      </button>
                    ) : (
                      <div />
                    )}

                    {nextLesson ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(nextLesson.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                      >
                        <span>Next: {nextLesson.title.slice(0, 32)}...</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <Link
                        href="/dashboard/development"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold shadow-xs transition-all"
                      >
                        <span>Back to Development Hub</span>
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
