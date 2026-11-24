'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { CoreCsPageSkeleton } from '@/components/practice/practice-skeletons';
import {
  ChevronRight,
  CheckCircle2,
  Database,
  Cpu,
  Network,
  Code2,
  Layers,
  ArrowRight,
  Sparkles,
  Search,
  Bookmark,
  BookOpen,
  Zap,
  ShieldCheck,
  RotateCcw,
  Eye,
  EyeOff,
  Clock,
} from 'lucide-react';
import { practiceService } from '@/services';
import {
  CORE_CS_TOPICS,
  CORE_STORAGE_KEY,
  DIFF_CLS,
  mapBackendSubjectsToCoreTopics,
  type CoreQuestion,
  type CoreSubjectSlug,
  type CoreTopic,
} from '@/lib/data/core-cs-data';

type NextLinkHref = React.ComponentProps<typeof Link>['href'];

function DonutRing({ solved, total }: { solved: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0;
  const r = 32;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
      <svg width={80} height={80} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={40} cy={40} r={r} fill="none" stroke="#e2e8f0" strokeWidth={7} />
        <circle
          cx={40}
          cy={40}
          r={r}
          fill="none"
          stroke="#10b981"
          strokeWidth={7}
          strokeDasharray={`${(pct / 100) * circ} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-extrabold text-slate-900 leading-none">{pct}%</span>
        <span className="text-[9px] font-semibold text-slate-400 mt-0.5">mastery</span>
      </div>
    </div>
  );
}

export default function CoreCsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [topics, setTopics] = useState<CoreTopic[]>(CORE_CS_TOPICS);
  const [selectedSubject, setSelectedSubject] = useState<'all' | CoreSubjectSlug>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['c2', 'c7', 'c11']);
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    dbms: true,
    'dbms-acid-indexing-sql': true,
    os: true,
    'os-processes-threads-memory': true,
  });

  // Rapid-Fire Flashcard Deck state
  const [flashcardIdx, setFlashcardIdx] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);

  const persistTopics = (nextTopics: CoreTopic[]) => {
    setTopics(nextTopics);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CORE_STORAGE_KEY, JSON.stringify(nextTopics));
      } catch {
        // ignore storage quota errors
      }
    }
  };

  useEffect(() => {
    let mounted = true;
    practiceService
      .getCoreSubjects()
      .then((subjects) => {
        if (!mounted) return;
        let completedSet = new Set<string>(['c1', 'c2', 'c5', 'c9', 'c12', 'c13']);
        if (typeof window !== 'undefined') {
          const cached = window.localStorage.getItem(CORE_STORAGE_KEY);
          if (cached) {
            try {
              const parsed = JSON.parse(cached) as CoreTopic[];
              if (Array.isArray(parsed)) {
                parsed.forEach((t) =>
                  (t.questions || []).forEach((q) => {
                    if (q.completed) completedSet.add(q.id);
                  }),
                );
              }
            } catch {
              // ignore
            }
          }
        }
        if (subjects && subjects.length > 0) {
          const mapped = mapBackendSubjectsToCoreTopics(subjects).map((t) => ({
            ...t,
            questions: t.questions.map((q) => ({
              ...q,
              completed: q.completed || completedSet.has(q.id),
            })),
          }));
          if (mapped.length > 0) {
            const firstSlug = mapped[0]?.slug;
            persistTopics(mapped);
            if (firstSlug) {
              setExpandedTopics((prev) => ({ ...prev, [firstSlug]: true }));
            }
            setLoading(false);
            return;
          }
        }
        if (typeof window !== 'undefined') {
          const cached = window.localStorage.getItem(CORE_STORAGE_KEY);
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setTopics(parsed);
              }
            } catch {
              // ignore
            }
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const subj = searchParams.get('subject');
    if (subj && (subj === 'dbms' || subj === 'os' || subj === 'cn' || subj === 'oops')) {
      setSelectedSubject(subj);
      const nextExp: Record<string, boolean> = { [subj]: true };
      topics
        .filter((t) => t.subject === subj)
        .forEach((t) => {
          nextExp[t.slug] = true;
        });
      setExpandedTopics((prev) => ({ ...prev, ...nextExp }));
    }
  }, [searchParams, topics]);

  const toggleTopic = (slug: string) => {
    setExpandedTopics((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const toggleComplete = (topicId: string, qId: string) => {
    persistTopics(
      topics.map((t) =>
        t.id !== topicId
          ? t
          : {
            ...t,
            questions: t.questions.map((q) =>
              q.id === qId ? { ...q, completed: !q.completed } : q,
            ),
          },
      ),
    );
  };

  const toggleBookmark = (qId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  };

  const allQuestionsFlat = useMemo(() => {
    const list: Array<CoreQuestion & { topicId: string; subjectLabel: string; subjectSlug: CoreSubjectSlug }> = [];
    topics.forEach((t) => {
      t.questions.forEach((q) => {
        list.push({
          ...q,
          topicId: t.id,
          subjectLabel: t.subjectLabel || t.slug.toUpperCase(),
          subjectSlug: t.subject,
        });
      });
    });
    return list;
  }, [topics]);

  const totalQuestions = allQuestionsFlat.length;
  const completedQuestions = allQuestionsFlat.filter((q) => q.completed).length;
  const overallPct =
    totalQuestions > 0 ? Math.round((completedQuestions / totalQuestions) * 100) : 0;

  const easyTotal = allQuestionsFlat.filter((q) => q.difficulty === 'Easy').length;
  const easySolved = allQuestionsFlat.filter((q) => q.difficulty === 'Easy' && q.completed).length;
  const medTotal = allQuestionsFlat.filter((q) => q.difficulty === 'Medium').length;
  const medSolved = allQuestionsFlat.filter((q) => q.difficulty === 'Medium' && q.completed).length;
  const hardTotal = allQuestionsFlat.filter((q) => q.difficulty === 'Hard').length;
  const hardSolved = allQuestionsFlat.filter((q) => q.difficulty === 'Hard' && q.completed).length;

  const activeFlashcard =
    allQuestionsFlat[flashcardIdx % Math.max(1, allQuestionsFlat.length)] || null;

  const filteredTopics = useMemo(() => {
    return topics
      .filter((t) =>
        selectedSubject === 'all'
          ? true
          : t.subject === selectedSubject || t.slug === selectedSubject,
      )
      .map((t) => {
        const filteredQs = t.questions.filter((q) => {
          if (selectedDifficulty !== 'All' && q.difficulty !== selectedDifficulty) return false;
          if (showBookmarkedOnly && !bookmarkedIds.includes(q.id)) return false;
          if (searchQuery.trim()) {
            const qLower = searchQuery.toLowerCase();
            const inTitle = q.title.toLowerCase().includes(qLower);
            const inTags = (q.tags || []).some((tag) => tag.toLowerCase().includes(qLower));
            const inSummary = (q.summary || '').toLowerCase().includes(qLower);
            if (!inTitle && !inTags && !inSummary) return false;
          }
          return true;
        });
        return { ...t, questions: filteredQs };
      })
      .filter((t) => t.questions.length > 0);
  }, [topics, selectedSubject, selectedDifficulty, showBookmarkedOnly, bookmarkedIds, searchQuery]);

  const allExpanded =
    filteredTopics.length > 0 && filteredTopics.every((t) => expandedTopics[t.slug]);

  const toggleAllTopics = () => {
    if (allExpanded) {
      setExpandedTopics({});
    } else {
      const next: Record<string, boolean> = {};
      filteredTopics.forEach((t) => {
        next[t.slug] = true;
      });
      setExpandedTopics(next);
    }
  };

  const getSubjectStats = (subjSlug: CoreSubjectSlug) => {
    const subjTopics = topics.filter((t) => t.subject === subjSlug || t.slug === subjSlug);
    const total = subjTopics.reduce((acc, t) => acc + t.questions.length, 0);
    const solved = subjTopics.reduce(
      (acc, t) => acc + t.questions.filter((q) => q.completed).length,
      0,
    );
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return { solved, total, pct };
  };

  if (loading) return <CoreCsPageSkeleton />;

  const SUBJECT_CARDS = [
    {
      slug: 'dbms' as const,
      title: 'DBMS & SQL Engine',
      subtitle: 'Indexing, ACID, MVCC & Query Plans',
      icon: Database,
      tags: ['B+ Trees', 'ACID', 'Window SQL'],
      accentBorder: 'border-emerald-400 ring-2 ring-emerald-500/10',
      hoverBorder: 'hover:border-emerald-300',
      iconCls: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      barCls: 'bg-emerald-500',
      topStrip: 'from-emerald-500 to-teal-400',
      stats: getSubjectStats('dbms'),
    },
    {
      slug: 'os' as const,
      title: 'Operating Systems',
      subtitle: 'Threads, Virtual Memory & Deadlocks',
      icon: Cpu,
      tags: ['CFS Scheduler', 'Paging & TLB', 'Mutex'],
      accentBorder: 'border-blue-400 ring-2 ring-blue-500/10',
      hoverBorder: 'hover:border-blue-300',
      iconCls: 'bg-blue-50 border-blue-200 text-blue-700',
      badgeCls: 'bg-blue-50 text-blue-700 border-blue-200',
      barCls: 'bg-blue-500',
      topStrip: 'from-blue-500 to-cyan-400',
      stats: getSubjectStats('os'),
    },
    {
      slug: 'cn' as const,
      title: 'Computer Networks',
      subtitle: 'TCP/IP, TLS 1.3, DNS & HTTP/3 QUIC',
      icon: Network,
      tags: ['3-Way Handshake', 'DNS & TLS', 'OSI Layers'],
      accentBorder: 'border-amber-400 ring-2 ring-amber-500/10',
      hoverBorder: 'hover:border-amber-300',
      iconCls: 'bg-amber-50 border-amber-200 text-amber-700',
      badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
      barCls: 'bg-amber-500',
      topStrip: 'from-amber-500 to-orange-400',
      stats: getSubjectStats('cn'),
    },
    {
      slug: 'oops' as const,
      title: 'OOPs & Low-Level CS',
      subtitle: 'Polymorphism, VTables & SOLID Design',
      icon: Code2,
      tags: ['vtable & vptr', 'SOLID', 'Composition'],
      accentBorder: 'border-purple-400 ring-2 ring-purple-500/10',
      hoverBorder: 'hover:border-purple-300',
      iconCls: 'bg-purple-50 border-purple-200 text-purple-700',
      badgeCls: 'bg-purple-50 text-purple-700 border-purple-200',
      barCls: 'bg-purple-500',
      topStrip: 'from-purple-500 to-indigo-400',
      stats: getSubjectStats('oops'),
    },
  ];

  return (
    <div className="p-5 space-y-5">
      {/* ══ Breadcrumb & Status Header ══════════════════════════════════════ */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <Link href="/dashboard" className="hover:text-emerald-700 transition-colors">
            Dashboard
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-semibold">Core CS Hub</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>FAANG &amp; Placement Core CS</span>
          </span>

          <button
            type="button"
            onClick={toggleAllTopics}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
          </button>
        </div>
      </div>

      {/* ══ ROW 1: Hero Banner (5 Cols) | Readiness Donut (3 Cols) | Interactive Flashcard Deck (4 Cols) ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 1. Hero Banner Card (5 Cols) */}
        <div className="col-span-1 lg:col-span-5 relative rounded-2xl overflow-hidden p-6 flex flex-col justify-between min-h-[230px] bg-[#051411] shadow-sm border border-slate-200/80">
          <Image
            src="/assets/cards/core-hero-card.png"
            alt="Core CS Fundamentals (DBMS, OS, CN, OOPs)"
            fill
            className="object-cover object-center block select-none pointer-events-none"
            priority
          />

          <div className="relative z-10 flex flex-col h-full justify-between max-w-[65%]">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-300 bg-white/10 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-full mb-3">
                <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>DBMS • OS • Networks • OOPs</span>
              </span>
              <h1 className="text-xl font-extrabold text-white leading-snug tracking-tight">
                Master Core CS,{' '}
                <span className="text-emerald-400">From Kernel to SQL.</span>
              </h1>
              <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                Click any subject or topic to open its interactive W3Schools-style tutorial with code examples and sidebar navigation.
              </p>
            </div>

            <div className="flex items-center gap-2.5 mt-4">
              <Link
                href="/dashboard/core/dbms?q=c1"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-950/40 whitespace-nowrap"
              >
                <span>Open Tutorial</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
              <a
                href="#core-cs-curriculum"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-all backdrop-blur-md whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Browse Syllabus</span>
              </a>
            </div>
          </div>
        </div>

        {/* 2. Core Readiness & Difficulty Breakdown (3 Cols) */}
        <div className="col-span-1 lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Core CS Readiness
            </span>
            <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {completedQuestions}/{totalQuestions} Done
            </span>
          </div>

          <div className="flex items-center gap-4 my-2">
            <DonutRing solved={completedQuestions} total={totalQuestions} />
            <div className="space-y-1.5 flex-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Easy
                </span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {easySolved}/{easyTotal}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  Medium
                </span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {medSolved}/{medTotal}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  Hard
                </span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {hardSolved}/{hardTotal}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              Saved for Revision
            </span>
            <button
              type="button"
              onClick={() => setShowBookmarkedOnly((prev) => !prev)}
              className="font-extrabold text-emerald-700 hover:underline cursor-pointer"
            >
              {bookmarkedIds.length} Bookmarked
            </button>
          </div>
        </div>

        {/* 3. Interactive Rapid-Fire Flashcard Deck (4 Cols) */}
        <div className="col-span-1 lg:col-span-4 bg-gradient-to-br from-[#071f18] via-[#0a2722] to-[#0f172a] text-white rounded-2xl border border-emerald-900/50 p-5 flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
              <Zap className="w-3 h-3 text-emerald-400" />
              Rapid Interview Flashcard
            </span>
            <span className="text-[11px] font-bold text-slate-300 tabular-nums">
              Card {allQuestionsFlat.length > 0 ? (flashcardIdx % allQuestionsFlat.length) + 1 : 0}{' '}
              of {allQuestionsFlat.length}
            </span>
          </div>

          {activeFlashcard ? (
            <div className="my-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 text-emerald-200">
                  {activeFlashcard.subjectLabel}
                </span>
                <span className="text-[10px] font-semibold text-slate-300">
                  • {activeFlashcard.difficulty}
                </span>
              </div>
              <Link
                href={
                  `/dashboard/core/${activeFlashcard.subjectSlug}?q=${activeFlashcard.id}` as NextLinkHref
                }
                className="block text-sm font-extrabold text-white hover:text-emerald-300 leading-snug transition-colors"
              >
                {activeFlashcard.title}
              </Link>

              {flashcardRevealed ? (
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] text-emerald-100 leading-relaxed animate-in fade-in duration-150">
                  {activeFlashcard.summary}
                </div>
              ) : (
                <p className="text-[11px] text-slate-300/80">
                  Think through your structured 60-second explanation, or click the title to open the full tutorial.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-300 my-4">No questions available.</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setFlashcardRevealed((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition-all cursor-pointer"
            >
              {flashcardRevealed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide Answer</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal Answer</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFlashcardRevealed(false);
                  setFlashcardIdx(
                    (p) =>
                      (p - 1 + Math.max(1, allQuestionsFlat.length)) %
                      Math.max(1, allQuestionsFlat.length),
                  );
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlashcardRevealed(false);
                  setFlashcardIdx((p) => (p + 1) % Math.max(1, allQuestionsFlat.length));
                }}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-emerald-200 transition-colors cursor-pointer"
              >
                Next Card →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ══ ROW 2: 4 Interactive Core Subject Pillar Cards (Click to Open Tutorial) ══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SUBJECT_CARDS.map((card) => {
          const IconComponent = card.icon;
          const isSelected = selectedSubject === card.slug;
          return (
            <div
              key={card.slug}
              onClick={() => router.push(`/dashboard/core/${card.slug}` as any)}
              className={`text-left bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between transition-all cursor-pointer relative overflow-hidden group ${isSelected ? card.accentBorder : `border-slate-200/80 ${card.hoverBorder}`
                }`}
            >
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.topStrip}`} />

              <div>
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.iconCls}`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${card.badgeCls}`}
                  >
                    {card.stats.solved} / {card.stats.total} ({card.stats.pct}%)
                  </span>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors">
                      {card.title}
                    </h3>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{card.subtitle}</p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap mt-3">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${card.barCls}`}
                  style={{ width: `${card.stats.pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ══ ROW 3: Core CS Interactive Curriculum (Click any Question to Open W3Schools Tutorial) ══ */}
      <div
        id="core-cs-curriculum"
        className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0">
              <Layers className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Core CS Syllabus &amp; Interactive Tutorials
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {completedQuestions} / {totalQuestions} Completed ({overallPct}%)
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any topic or question below to open its full explanation page with sidebar chapters and code examples.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:flex-initial sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ACID, TLB, TCP, vtable..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-800"
              />
            </div>

            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${selectedDifficulty === diff
                  ? 'bg-[#0b5c39] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
              >
                {diff}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowBookmarkedOnly((p) => !p)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${showBookmarkedOnly
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-500" />
              <span>Saved</span>
            </button>
          </div>
        </div>

        {/* Subject Filter Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'All Subjects' },
                { id: 'dbms', label: 'DBMS & SQL' },
                { id: 'os', label: 'Operating Systems' },
                { id: 'cn', label: 'Computer Networks' },
                { id: 'oops', label: 'OOPs Concepts' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSubject(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${selectedSubject === tab.id
                  ? 'bg-emerald-950 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(selectedSubject !== 'all' ||
            selectedDifficulty !== 'All' ||
            showBookmarkedOnly ||
            searchQuery.trim() !== '') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('all');
                  setSelectedDifficulty('All');
                  setShowBookmarkedOnly(false);
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset filters</span>
              </button>
            )}
        </div>

        {/* Accordions */}
        {filteredTopics.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">No matching Core CS topics found.</p>
            <p className="text-xs text-slate-400">
              Try clearing your search query or switching subject/difficulty filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTopics.map((topic) => {
              const isExpanded = Boolean(expandedTopics[topic.slug]);
              const solvedInTopic = topic.questions.filter((q) => q.completed).length;
              const totalInTopic = topic.questions.length;
              const pct = totalInTopic > 0 ? Math.round((solvedInTopic / totalInTopic) * 100) : 0;

              return (
                <div
                  key={topic.id}
                  className={`rounded-2xl border transition-all overflow-hidden ${isExpanded
                    ? 'border-emerald-300 bg-white shadow-xs'
                    : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70'
                    }`}
                >
                  <div className="w-full px-5 py-4 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => toggleTopic(topic.slug)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group select-none"
                    >
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isExpanded
                          ? 'rotate-90 text-emerald-600'
                          : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                      />
                      <span className="text-sm sm:text-[15px] font-extrabold text-slate-800 truncate">
                        {topic.name}
                      </span>
                      <span className="hidden md:inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {topic.subjectLabel}
                      </span>
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <Link
                        href={
                          `/dashboard/core/${topic.subject}?q=${topic.questions[0]?.id || ''}` as NextLinkHref
                        }
                        className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Open Chapter</span>
                      </Link>
                      <div className="w-24 sm:w-44 h-1.5 bg-slate-200/90 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums min-w-[46px] text-right">
                        {solvedInTopic} / {totalInTopic}
                      </span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-white px-4 sm:px-6 py-3 divide-y divide-slate-100">
                      {topic.questions.map((q, idx) => {
                        const isBookmarked = bookmarkedIds.includes(q.id);
                        const tutorialHref =
                          `/dashboard/core/${topic.subject}?q=${encodeURIComponent(q.id)}` as NextLinkHref;

                        return (
                          <div
                            key={q.id}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 px-2.5 rounded-xl transition-colors"
                          >
                            <div className="flex items-start sm:items-center gap-3 min-w-0">
                              <span className="text-xs font-bold text-slate-400 w-5 text-right shrink-0 mt-0.5 sm:mt-0">
                                {idx + 1}.
                              </span>
                              <Link
                                href={tutorialHref}
                                title={
                                  q.completed
                                    ? 'Quiz Passed — Completed'
                                    : `Pass ${q.passThreshold || 4}/${q.quizQuestions?.length || 5} Quiz to Complete`
                                }
                                className="cursor-pointer shrink-0 mt-0.5 sm:mt-0"
                              >
                                {q.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <span className="w-4 h-4 rounded-full border-2 border-slate-300 inline-block hover:border-emerald-500" />
                                )}
                              </Link>
                              <div className="min-w-0">
                                <Link
                                  href={tutorialHref}
                                  className="text-xs sm:text-sm font-bold text-slate-800 hover:text-emerald-700 transition-colors block truncate"
                                >
                                  {q.title}
                                </Link>
                                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                  {(q.tags || []).map((tag) => (
                                    <span
                                      key={tag}
                                      className="px-2 py-0.2 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                  <span className="px-2 py-0.2 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                    Quiz: {q.passThreshold || 4}/{q.quizQuestions?.length || 5} to Pass
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium ml-1">
                                    <Clock className="w-2.5 h-2.5" />
                                    {q.readTime || '5 min'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => toggleBookmark(q.id)}
                                title="Bookmark for revision"
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${isBookmarked
                                  ? 'bg-amber-50 border-amber-200 text-amber-500'
                                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                                  }`}
                              >
                                <Bookmark
                                  className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`}
                                />
                              </button>

                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${DIFF_CLS[q.difficulty]
                                  }`}
                              >
                                {q.difficulty}
                              </span>

                              <Link
                                href={tutorialHref}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold transition-colors whitespace-nowrap"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Read Tutorial</span>
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
