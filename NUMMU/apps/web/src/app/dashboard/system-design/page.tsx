'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SystemDesignPageSkeleton } from '@/components/practice/practice-skeletons';
import {
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Layers,
  Server,
  Database,
  Network,
  Cpu,
  BookOpen,
  ArrowRight,
  Sparkles,
  Search,
  Bookmark,
  Zap,
  ShieldCheck,
  RotateCcw,
  Eye,
  EyeOff,
  Clock,
  Lightbulb,
} from 'lucide-react';
import { practiceService } from '@/services';
import {
  SD_DIFF_CLS,
  SD_STORAGE_KEY,
  SYSTEM_DESIGN_TOPICS,
  categoryToSlug,
  mapBackendCategoryToLabel,
  getQuestionBlueprint,
  type SystemDesignQuestion,
  type SystemDesignTopic,
} from '@/lib/data/system-design-data';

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
        <span className="text-[9px] font-semibold text-slate-400 mt-0.5">ready</span>
      </div>
    </div>
  );
}

export default function SystemDesignPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [topics, setTopics] = useState<SystemDesignTopic[]>(SYSTEM_DESIGN_TOPICS);
  const [selectedCategory, setSelectedCategory] = useState<'All' | SystemDesignTopic['category']>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['q2', 'q12', 'q13']);
  const [openBlueprints, setOpenBlueprints] = useState<Record<string, boolean>>({ q1: true });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    'scalability-fundamentals': true,
    'real-world-hld-case-studies': true,
  });

  const [deckIdx, setDeckIdx] = useState(0);
  const [deckRevealed, setDeckRevealed] = useState(false);

  useEffect(() => {
    let mounted = true;
    practiceService
      .getSystemDesignTopics()
      .then((backendTopics) => {
        if (!mounted) return;
        if (!backendTopics || backendTopics.length === 0) {
          setLoading(false);
          return;
        }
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
            completed: false,
            duration: q.duration || '20 min',
            architectureUrl: q.architectureUrl || undefined,
            editorial: q.editorial || undefined,
          })),
        }));
        setTopics(mappedTopics);
        const firstSlug = mappedTopics[0]?.slug;
        if (firstSlug) {
          setExpandedTopics((prev) => ({ ...prev, [firstSlug]: true }));
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn('Failed to load system design topics from API', err);
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const toggleTopic = (slug: string) => {
    setExpandedTopics((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const toggleQuestionComplete = (topicId: string, qId: string) => {
    let becameCompleted = false;
    setTopics((prev) =>
      prev.map((t) =>
        t.id !== topicId
          ? t
          : {
              ...t,
              questions: t.questions.map((q) => {
                if (q.id === qId) {
                  becameCompleted = !q.completed;
                  return { ...q, completed: !q.completed };
                }
                return q;
              }),
            },
      ),
    );
    if (becameCompleted) {
      void practiceService.recordPracticeEvent({
        eventType: 'SYSDESIGN_TOPIC_COMPLETED',
        featureType: 'SYSTEM_DESIGN',
        entityId: qId,
        topicId,
        xpAmount: 25,
      });
    }
  };

  const toggleBookmark = (qId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  };

  const toggleBlueprint = (qId: string) => {
    setOpenBlueprints((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const allQuestionsFlat = useMemo(() => {
    const list: Array<SystemDesignQuestion & { topicId: string; category: string }> = [];
    topics.forEach((t) => {
      t.questions.forEach((q) => {
        list.push({ ...q, topicId: t.id, category: t.category });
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

  const activeDeckCard =
    allQuestionsFlat[deckIdx % Math.max(1, allQuestionsFlat.length)] || null;
  const activeDeckBlueprint = activeDeckCard
    ? getQuestionBlueprint(activeDeckCard, deckIdx)
    : null;

  const filteredTopics = useMemo(() => {
    return topics
      .filter((t) => (selectedCategory === 'All' ? true : t.category === selectedCategory))
      .map((t) => {
        const filteredQs = t.questions.filter((q) => {
          if (selectedDifficulty !== 'All' && q.difficulty !== selectedDifficulty) return false;
          if (showBookmarkedOnly && !bookmarkedIds.includes(q.id)) return false;
          if (searchQuery.trim()) {
            const qLower = searchQuery.toLowerCase();
            const bp = getQuestionBlueprint(q, 0);
            const inTitle = q.title.toLowerCase().includes(qLower);
            const inTags = bp.tags.some((tag) => tag.toLowerCase().includes(qLower));
            const inSummary = bp.summary.toLowerCase().includes(qLower);
            if (!inTitle && !inTags && !inSummary) return false;
          }
          return true;
        });
        return { ...t, questions: filteredQs };
      })
      .filter((t) => t.questions.length > 0);
  }, [topics, selectedCategory, selectedDifficulty, showBookmarkedOnly, bookmarkedIds, searchQuery]);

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

  const getCategoryStats = (cat: SystemDesignTopic['category']) => {
    const catTopics = topics.filter((t) => t.category === cat);
    const total = catTopics.reduce((acc, t) => acc + t.questions.length, 0);
    const solved = catTopics.reduce(
      (acc, t) => acc + t.questions.filter((q) => q.completed).length,
      0,
    );
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return { solved, total, pct };
  };

  const handleCategoryCardClick = (cat: SystemDesignTopic['category']) => {
    setSelectedCategory((prev) => (prev === cat ? 'All' : cat));
    const nextExpanded: Record<string, boolean> = { ...expandedTopics };
    topics
      .filter((t) => t.category === cat)
      .forEach((t) => {
        nextExpanded[t.slug] = true;
      });
    setExpandedTopics(nextExpanded);
  };

  if (loading) return <SystemDesignPageSkeleton />;

  const PILLAR_CARDS = [
    {
      cat: 'Fundamentals' as const,
      title: 'Scale & Fundamentals',
      subtitle: 'Load Balancing, Caching, Sharding & CAP',
      icon: Server,
      tags: ['Consistent Hash', 'Redis', 'CAP / PACELC'],
      accentBorder: 'border-emerald-400 ring-2 ring-emerald-500/10',
      hoverBorder: 'hover:border-emerald-300',
      iconCls: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      barCls: 'bg-emerald-500',
      topStrip: 'from-emerald-500 to-teal-400',
      stats: getCategoryStats('Fundamentals'),
    },
    {
      cat: 'HLD' as const,
      title: 'High-Level Design (HLD)',
      subtitle: 'Event Queues, Kafka & Microservices',
      icon: Network,
      tags: ['Apache Kafka', 'Idempotency', 'Outbox CDC'],
      accentBorder: 'border-blue-400 ring-2 ring-blue-500/10',
      hoverBorder: 'hover:border-blue-300',
      iconCls: 'bg-blue-50 border-blue-200 text-blue-700',
      badgeCls: 'bg-blue-50 text-blue-700 border-blue-200',
      barCls: 'bg-blue-500',
      topStrip: 'from-blue-500 to-cyan-400',
      stats: getCategoryStats('HLD'),
    },
    {
      cat: 'LLD' as const,
      title: 'Low-Level Design (LLD)',
      subtitle: 'SOLID, Design Patterns & Machine Coding',
      icon: Cpu,
      tags: ['SOLID', 'GoF Patterns', 'Concurrency'],
      accentBorder: 'border-amber-400 ring-2 ring-amber-500/10',
      hoverBorder: 'hover:border-amber-300',
      iconCls: 'bg-amber-50 border-amber-200 text-amber-700',
      badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
      barCls: 'bg-amber-500',
      topStrip: 'from-amber-500 to-orange-400',
      stats: getCategoryStats('LLD'),
    },
    {
      cat: 'Case Studies' as const,
      title: 'Production Case Studies',
      subtitle: 'TinyURL, WhatsApp Chat & Judge0 Sandbox',
      icon: Database,
      tags: ['100M DAU', 'WebSockets', 'Sandboxing'],
      accentBorder: 'border-purple-400 ring-2 ring-purple-500/10',
      hoverBorder: 'hover:border-purple-300',
      iconCls: 'bg-purple-50 border-purple-200 text-purple-700',
      badgeCls: 'bg-purple-50 text-purple-700 border-purple-200',
      barCls: 'bg-purple-500',
      topStrip: 'from-purple-500 to-indigo-400',
      stats: getCategoryStats('Case Studies'),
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
          <span className="text-slate-900 font-semibold">System Design</span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>SDE-2 &amp; Staff Architecture Track</span>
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

      {/* ══ ROW 1: Hero Banner (5 Cols) | Architecture Readiness (3 Cols) | Rapid Blueprint Deck (4 Cols) ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="col-span-1 lg:col-span-5 relative rounded-2xl overflow-hidden p-6 flex flex-col justify-between min-h-[230px] bg-[#06101c] shadow-sm border border-slate-200/80">
          <Image
            src="/assets/cards/sysdesign-hero-card.png"
            alt="System Design & Distributed Architecture"
            fill
            className="object-cover object-center block select-none pointer-events-none"
            priority
          />

          <div className="relative z-10 flex flex-col h-full justify-between max-w-[65%]">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-300 bg-white/10 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-full mb-3">
                <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>HLD • LLD • Distributed Scale</span>
              </span>
              <h1 className="text-xl font-extrabold text-white leading-snug tracking-tight">
                Architect Scalable Systems,{' '}
                <span className="text-emerald-400">From HLD to LLD.</span>
              </h1>
              <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                Master load balancing, sharding, CAP theorem, SOLID machine coding, and real-world production blueprints.
              </p>
            </div>

            <div className="flex items-center gap-2.5 mt-4">
              <Link
                href={"/dashboard/system-design/fundamentals?q=q1" as NextLinkHref}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-950/40 whitespace-nowrap"
              >
                <span>Open Tutorial</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  const nextOpen: Record<string, boolean> = {};
                  allQuestionsFlat.forEach((q) => {
                    nextOpen[q.id] = true;
                  });
                  setOpenBlueprints((prev) =>
                    Object.keys(prev).length >= allQuestionsFlat.length ? {} : nextOpen,
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-all backdrop-blur-md whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Toggle Blueprints</span>
              </button>
            </div>
          </div>
        </div>

        <div className="col-span-1 lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Design Readiness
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
              Starred Blueprints
            </span>
            <button
              type="button"
              onClick={() => setShowBookmarkedOnly((prev) => !prev)}
              className="font-extrabold text-emerald-700 hover:underline cursor-pointer"
            >
              {bookmarkedIds.length} Saved
            </button>
          </div>
        </div>

        <div className="col-span-1 lg:col-span-4 bg-gradient-to-br from-[#071526] via-[#0b1f33] to-[#081c18] text-white rounded-2xl border border-emerald-900/50 p-5 flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
              <Zap className="w-3 h-3 text-emerald-400" />
              Architecture Whiteboard Deck
            </span>
            <span className="text-[11px] font-bold text-slate-300 tabular-nums">
              Case {(deckIdx % Math.max(1, allQuestionsFlat.length)) + 1} of{' '}
              {allQuestionsFlat.length}
            </span>
          </div>

          {activeDeckCard && activeDeckBlueprint && (
            <div className="my-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 text-emerald-200">
                  {activeDeckCard.category}
                </span>
                <span className="text-[10px] font-semibold text-slate-300">
                  • {activeDeckCard.difficulty} • {activeDeckCard.duration}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-white leading-snug">
                {activeDeckCard.title}
              </h3>

              {deckRevealed ? (
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] text-emerald-100 leading-relaxed animate-in fade-in duration-150">
                  {activeDeckBlueprint.summary}
                </div>
              ) : (
                <p className="text-[11px] text-slate-300/80">
                  Outline the QPS capacity math, data model, and failure trade-offs, then reveal the blueprint.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setDeckRevealed((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition-all cursor-pointer"
            >
              {deckRevealed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide Blueprint</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal Blueprint</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDeckRevealed(false);
                  setDeckIdx(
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
                  setDeckRevealed(false);
                  setDeckIdx((p) => (p + 1) % Math.max(1, allQuestionsFlat.length));
                }}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-emerald-200 transition-colors cursor-pointer"
              >
                Next Case →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ══ ROW 2: 4 Interactive Architecture Pillar Cards ════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PILLAR_CARDS.map((card) => {
          const IconComponent = card.icon;
          const isSelected = selectedCategory === card.cat;
          return (
              <button
                key={card.cat}
                type="button"
                onClick={() => router.push(`/dashboard/system-design/${categoryToSlug(card.cat)}` as any)}
                className={`text-left bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between transition-all cursor-pointer relative overflow-hidden group ${
                  isSelected ? card.accentBorder : `border-slate-200/80 ${card.hoverBorder}`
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
                  <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors">
                    {card.title}
                  </h3>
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
            </button>
          );
        })}
      </div>

      {/* ══ ROW 3: System Design Interactive Curriculum & Blueprints ══════════ */}
      <div
        id="sysdesign-curriculum"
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
                  System Design (HLD &amp; LLD) Architecture Blueprints
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {completedQuestions} / {totalQuestions} Completed
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Click &ldquo;Blueprint&rdquo; on any design topic to inspect architecture layers, key bottlenecks, and trade-offs.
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
                placeholder="Search Kafka, Sharding, WhatsApp..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-800"
              />
            </div>

            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedDifficulty === diff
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
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                showBookmarkedOnly
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-500" />
              <span>Saved</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['All', 'Fundamentals', 'HLD', 'LLD', 'Case Studies'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-emerald-950 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {cat === 'All' ? 'All Modules' : cat}
              </button>
            ))}
          </div>

          {(selectedCategory !== 'All' ||
            selectedDifficulty !== 'All' ||
            showBookmarkedOnly ||
            searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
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

        {filteredTopics.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">No matching System Design modules found.</p>
            <p className="text-xs text-slate-400">
              Try clearing your search query or switching category/difficulty filters.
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
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isExpanded
                      ? 'border-emerald-300 bg-white shadow-xs'
                      : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTopic(topic.slug)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer group select-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isExpanded
                            ? 'rotate-90 text-emerald-600'
                            : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />
                      <span className="text-sm sm:text-[15px] font-extrabold text-slate-800 truncate">
                        {topic.name}
                      </span>
                      <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {topic.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="w-28 sm:w-48 h-1.5 bg-slate-200/90 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums min-w-[46px] text-right">
                        {solvedInTopic} / {totalInTopic}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-white px-4 sm:px-6 py-3 divide-y divide-slate-100">
                      {topic.questions.map((q, idx) => {
                        const bp = getQuestionBlueprint(q, idx);
                        const isBlueprintOpen = Boolean(openBlueprints[q.id]);
                        const isBookmarked = bookmarkedIds.includes(q.id);

                        return (
                          <div key={q.id} className="py-3.5 first:pt-2 last:pb-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 px-2.5 py-2 rounded-xl transition-colors">
                              <div className="flex items-start sm:items-center gap-3 min-w-0">
                                <span className="text-xs font-bold text-slate-400 w-5 text-right shrink-0 mt-0.5 sm:mt-0">
                                  {idx + 1}.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleQuestionComplete(topic.id, q.id)}
                                  className="cursor-pointer shrink-0 mt-0.5 sm:mt-0"
                                >
                                  {q.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  ) : (
                                    <span className="w-4 h-4 rounded-full border-2 border-slate-300 inline-block" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <Link
                                    href={`/dashboard/system-design/${categoryToSlug(topic.category)}?q=${encodeURIComponent(q.id)}` as NextLinkHref}
                                    className="text-left text-xs sm:text-sm font-bold text-slate-800 hover:text-emerald-700 transition-colors cursor-pointer block"
                                  >
                                    {q.title}
                                  </Link>
                                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                    {bp.tags.map((tag) => (
                                      <span
                                        key={tag}
                                        className="px-2 py-0.2 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold"
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium ml-1">
                                      <Clock className="w-2.5 h-2.5" />
                                      {q.duration}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(q.id)}
                                  title="Save blueprint"
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                    isBookmarked
                                      ? 'bg-amber-50 border-amber-200 text-amber-500'
                                      : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400' : ''}`}
                                  />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleBlueprint(q.id)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                    isBlueprintOpen
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Blueprint</span>
                                  <ChevronDown
                                    className={`w-3 h-3 transition-transform ${
                                      isBlueprintOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>

                                <span
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                    SD_DIFF_CLS[q.difficulty]
                                  }`}
                                >
                                  {q.difficulty}
                                </span>

                                <Link
                                  href={`/dashboard/system-design/${categoryToSlug(topic.category)}?q=${encodeURIComponent(q.id)}` as NextLinkHref}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] text-white text-xs font-bold transition-colors whitespace-nowrap"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Read Tutorial</span>
                                </Link>
                              </div>
                            </div>

                            {isBlueprintOpen && (
                              <div className="mt-2.5 ml-4 sm:ml-10 mr-2 p-4 rounded-2xl bg-slate-50/90 border border-emerald-200/80 space-y-3 animate-in fade-in duration-150">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <span>Architecture &amp; Scale Blueprint</span>
                                  </div>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                                    HLD / LLD Reference
                                  </span>
                                </div>

                                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                                  {bp.summary}
                                </p>

                                <ul className="space-y-1.5">
                                  {bp.keyPoints.map((pt, i) => (
                                    <li
                                      key={i}
                                      className="text-xs text-slate-600 flex items-start gap-2 leading-relaxed"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                      <span>{pt}</span>
                                    </li>
                                  ))}
                                </ul>

                                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-2.5">
                                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                  <div className="text-xs text-amber-900 leading-relaxed">
                                    <span className="font-extrabold">Staff Engineer Trade-Off: </span>
                                    {bp.tradeOffTip}
                                  </div>
                                </div>
                              </div>
                            )}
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
