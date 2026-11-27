'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Cpu,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  BookOpen,
  Network,
  Clock,
  Sparkles,
  ArrowLeft,
  Award,
  Code2,
  Table2,
  Search,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { adminApi, type Difficulty } from '@/lib/api';
import {
  PageHeader,
  StatCard,
  Button,
  Modal,
  ConfirmModal,
  FormField,
  Input,
  Textarea,
  EditableComparisonTable,
} from '@/components/ui/primitives';

interface SdQuizMcq {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface SdEditorialPayload {
  tags: string[];
  summary: string;
  detailedExplanation: string[];
  keyPoints: string[];
  tradeOffTip: string;
  comparisonTable: {
    title: string;
    headers: string[];
    rows: string[][];
  };
  codeSnippet: {
    title: string;
    language: string;
    code: string;
    output: string;
  };
  quizQuestions: SdQuizMcq[];
}

function buildDefaultSdQuiz(title: string): SdQuizMcq[] {
  return [
    {
      id: `sdq-${Date.now()}-1`,
      question: `What is the primary architectural objective of ${title}?`,
      options: [
        'Achieve horizontal scalability, high availability, and fault isolation under peak QPS',
        'Store all production traffic in a single unindexed local CSV file',
        'Disable replication and rely on manual restarts',
        'Force all services to share a single synchronous global lock',
      ],
      correctIndex: 0,
      explanation: `${title} focuses on horizontal scalability, fault isolation, and low-latency state partitioning.`,
    },
    {
      id: `sdq-${Date.now()}-2`,
      question: `Which metric combination should be estimated first when capacity-planning ${title}?`,
      options: [
        'Read/Write QPS, peak traffic multiplier, p99 latency SLA, and 5-year storage growth',
        'Only the CSS bundle size of the landing page',
        'Number of local git branches on developer laptops',
        'Font family used in the admin dashboard',
      ],
      correctIndex: 0,
      explanation: 'Capacity planning starts with Read/Write QPS, peak multiplier, p99 latency SLA, and storage growth.',
    },
  ];
}

function parseEditorialJson(raw: string | null | undefined, fallbackTitle: string): SdEditorialPayload {
  const defaultPayload: SdEditorialPayload = {
    tags: ['System Design', 'Scalability', 'HLD / LLD'],
    summary: `Production system design blueprint for ${fallbackTitle || 'this architecture'} covering capacity estimation, data partitioning, high availability, and bottleneck mitigation.`,
    detailedExplanation: [
      `In production distributed systems, ${fallbackTitle || 'this architecture'} requires balancing latency, throughput, fault isolation, and operational complexity.`,
      'Define functional & non-functional SLAs (p99 latency, availability 99.99%, QPS & storage growth over 5 years) before drawing component boxes.',
    ],
    keyPoints: [
      'Keep stateless API gateways decoupled from distributed caches (Redis) and sharded storage.',
      'Mitigate single points of failure (SPOFs) with multi-AZ replication, health checks, and circuit breakers.',
      'Use idempotent consumers and Dead Letter Queues (DLQs) for asynchronous event pipelines.',
    ],
    tradeOffTip:
      'Always drive the interview proactively: Requirements -> Back-of-Envelope Capacity Math -> High-Level Diagram -> Deep Dive Trade-Offs.',
    comparisonTable: {
      title: `Architecture Comparison & Trade-Off Matrix — ${fallbackTitle || 'Blueprint'}`,
      headers: ['Architecture Dimension', 'Naive / Anti-Pattern Approach', 'Production Scalable Pattern'],
      rows: [
        ['State & Compute Tier', 'Sticky local in-memory sessions on a single VM', 'Stateless horizontal workers + Redis / JWT session offload'],
        ['Data Partitioning & Caching', 'Unindexed direct DB queries on every read', 'Cache-Aside with Redis + Consistent Hashing / Sharded Storage'],
        ['Fault Tolerance & Retries', 'Synchronous blocking calls with no timeout', 'Idempotent consumers + Exponential Backoff + Dead Letter Queue'],
      ],
    },
    codeSnippet: {
      title: `Capacity Sizing & Blueprint Config — ${fallbackTitle || 'System'}`,
      language: 'typescript',
      code: `export function estimateClusterCapacity(readQps: number, writeQps: number) {\n  const peakRead = readQps * 3;\n  const cacheHitRatio = 0.85;\n  return {\n    statelessApiReplicas: Math.max(3, Math.ceil(peakRead / 2500)),\n    redisShards: Math.max(2, Math.ceil(peakRead / 50000)),\n    dbReadReplicas: Math.max(2, Math.ceil((peakRead * (1 - cacheHitRatio)) / 4000)),\n    dbWriteShards: Math.max(1, Math.ceil((writeQps * 3) / 2000)),\n  };\n}`,
      output: 'Stateless Replicas: 6 | Redis Shards: 2 | DB Read Replicas: 3 | p99 < 25ms',
    },
    quizQuestions: buildDefaultSdQuiz(fallbackTitle || 'this System Design blueprint'),
  };

  if (!raw || !raw.trim()) return defaultPayload;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : defaultPayload.tags,
        summary: parsed.summary || defaultPayload.summary,
        detailedExplanation:
          Array.isArray(parsed.detailedExplanation) && parsed.detailedExplanation.length > 0
            ? parsed.detailedExplanation
            : defaultPayload.detailedExplanation,
        keyPoints:
          Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0
            ? parsed.keyPoints
            : defaultPayload.keyPoints,
        tradeOffTip: parsed.tradeOffTip || defaultPayload.tradeOffTip,
        comparisonTable:
          parsed.comparisonTable &&
          Array.isArray(parsed.comparisonTable.headers) &&
          parsed.comparisonTable.headers.length > 0
            ? parsed.comparisonTable
            : defaultPayload.comparisonTable,
        codeSnippet:
          parsed.codeSnippet && parsed.codeSnippet.code
            ? parsed.codeSnippet
            : defaultPayload.codeSnippet,
        quizQuestions:
          Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
            ? parsed.quizQuestions
            : defaultPayload.quizQuestions,
      };
    }
  } catch {
    return {
      ...defaultPayload,
      summary: raw.trim(),
    };
  }
  return defaultPayload;
}

export function SystemDesignPanel({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Topic Modal (Create / Edit)
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicSlug, setTopicSlug] = useState('');
  const [topicCategory, setTopicCategory] = useState<'FUNDAMENTALS' | 'HLD' | 'LLD' | 'CASE_STUDIES'>('FUNDAMENTALS');
  const [topicDesc, setTopicDesc] = useState('');

  // Full-Page Blueprint & Quiz Studio State
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'blueprint' | 'table_code' | 'quiz'>('blueprint');
  const [editingScenario, setEditingScenario] = useState<any | null>(null);
  const [savingScenario, setSavingScenario] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [scenarioTitle, setScenarioTitle] = useState('');
  const [scenarioDifficulty, setScenarioDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [scenarioDuration, setScenarioDuration] = useState('25 mins');
  const [scenarioArchitectureUrl, setScenarioArchitectureUrl] = useState('');

  // Rich Blueprint Fields inside Studio
  const [tagsText, setTagsText] = useState('Consistent Hashing, Redis, Load Balancing');
  const [summary, setSummary] = useState('');
  const [detailedText, setDetailedText] = useState('');
  const [keyPointsText, setKeyPointsText] = useState('');
  const [tradeOffTip, setTradeOffTip] = useState('');
  const [tableTitle, setTableTitle] = useState('');
  const [tableHeadersText, setTableHeadersText] = useState('Architecture Dimension | Naive Approach | Production Scalable Pattern');
  const [tableRowsText, setTableRowsText] = useState(
    'State & Compute Tier | Sticky local sessions on single VM | Stateless horizontal workers + Redis\nData Partitioning | Unindexed direct DB queries | Cache-Aside with Redis + Sharded Storage',
  );
  const [codeTitle, setCodeTitle] = useState('');
  const [codeLang, setCodeLang] = useState('typescript');
  const [codeBody, setCodeBody] = useState('');
  const [codeOutput, setCodeOutput] = useState('');
  const [quizList, setQuizList] = useState<SdQuizMcq[]>([]);

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'topic' | 'scenario'; item: any } | null>(null);

  const persistTopicsCache = (next: any[]) => {
    setTopics(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('numu_admin_sysdesign_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getSystemDesignTopics();
      const arr = Array.isArray(data) ? data : [];
      persistTopicsCache(arr);
      if (arr.length > 0 && !selectedTopicId) {
        setSelectedTopicId(arr[0].id);
      }
    } catch (err: any) {
      onNotify(err.message || 'Failed to load System Design topics', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify, selectedTopicId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ── Topic Create / Edit Handlers ──

  const openCreateTopic = () => {
    setEditingTopic(null);
    setTopicTitle('');
    setTopicSlug('');
    setTopicCategory('FUNDAMENTALS');
    setTopicDesc('');
    setTopicModalOpen(true);
  };

  const openEditTopic = (topic: any) => {
    setEditingTopic(topic);
    setTopicTitle(topic.title || '');
    setTopicSlug(topic.slug || '');
    setTopicCategory(topic.category || 'FUNDAMENTALS');
    setTopicDesc(topic.description || '');
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) return;
    const cleanSlug =
      topicSlug.trim() ||
      topicTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    try {
      setSavingTopic(true);
      if (editingTopic) {
        await adminApi.updateSystemDesignTopic(editingTopic.id, {
          title: topicTitle.trim(),
          category: topicCategory,
          description: topicDesc.trim(),
        });
        onNotify(`Topic "${topicTitle.trim()}" updated!`);
      } else {
        await adminApi.createSystemDesignTopic({
          title: topicTitle.trim(),
          slug: cleanSlug,
          category: topicCategory,
          description: topicDesc.trim(),
          order: topics.length + 1,
        });
        onNotify(`System Design topic "${topicTitle.trim()}" created!`);
      }
      setTopicModalOpen(false);
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save topic', 'error');
    } finally {
      setSavingTopic(false);
    }
  };

  // ── Full-Page Scenario Blueprint Studio Handlers ──

  const openScenarioStudio = (topicId: string, question?: any) => {
    const fallbackTopId = topicId || topics[0]?.id || '';
    setSelectedTopicId(fallbackTopId);
    setStudioTab('blueprint');

    if (question) {
      setEditingScenario(question);
      setScenarioTitle(question.title || '');
      setScenarioDifficulty((question.difficulty || 'MEDIUM').toUpperCase());
      setScenarioDuration(question.duration || '25 mins');
      setScenarioArchitectureUrl(question.architectureUrl || '');

      const parsed = parseEditorialJson(question.editorial, question.title || '');
      setTagsText(parsed.tags.join(', '));
      setSummary(parsed.summary);
      setDetailedText(parsed.detailedExplanation.join('\n\n'));
      setKeyPointsText(parsed.keyPoints.join('\n'));
      setTradeOffTip(parsed.tradeOffTip);
      setTableTitle(parsed.comparisonTable.title);
      setTableHeadersText(parsed.comparisonTable.headers.join(' | '));
      setTableRowsText(parsed.comparisonTable.rows.map((r) => r.join(' | ')).join('\n'));
      setCodeTitle(parsed.codeSnippet.title);
      setCodeLang(parsed.codeSnippet.language || 'typescript');
      setCodeBody(parsed.codeSnippet.code);
      setCodeOutput(parsed.codeSnippet.output || '');
      setQuizList(parsed.quizQuestions);
    } else {
      setEditingScenario(null);
      const defaultTitle = '';
      const parsed = parseEditorialJson(null, 'New Architecture Blueprint');
      setScenarioTitle(defaultTitle);
      setScenarioDifficulty('MEDIUM');
      setScenarioDuration('25 mins');
      setScenarioArchitectureUrl('');
      setTagsText(parsed.tags.join(', '));
      setSummary('');
      setDetailedText(parsed.detailedExplanation.join('\n\n'));
      setKeyPointsText(parsed.keyPoints.join('\n'));
      setTradeOffTip(parsed.tradeOffTip);
      setTableTitle('Architecture Comparison & Trade-Off Matrix');
      setTableHeadersText(parsed.comparisonTable.headers.join(' | '));
      setTableRowsText(parsed.comparisonTable.rows.map((r) => r.join(' | ')).join('\n'));
      setCodeTitle('Capacity Sizing & Production Blueprint Config');
      setCodeLang('typescript');
      setCodeBody(parsed.codeSnippet.code);
      setCodeOutput(parsed.codeSnippet.output);
      setQuizList(parsed.quizQuestions);
    }

    setStudioOpen(true);
  };

  const handleSaveScenarioStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenarioTitle.trim() || !selectedTopicId) {
      onNotify('Provide a scenario title and select a target topic', 'error');
      return;
    }

    const editorialPayload: SdEditorialPayload = {
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      summary:
        summary.trim() ||
        `Production system design blueprint for ${scenarioTitle.trim()} covering capacity math, partitioning, and fault tolerance.`,
      detailedExplanation: detailedText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
      keyPoints: keyPointsText
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean),
      tradeOffTip: tradeOffTip.trim(),
      comparisonTable: {
        title: tableTitle.trim() || `Architecture Trade-Off Matrix — ${scenarioTitle.trim()}`,
        headers: tableHeadersText
          .split('|')
          .map((h) => h.trim())
          .filter(Boolean),
        rows: tableRowsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => line.split('|').map((c) => c.trim())),
      },
      codeSnippet: {
        title: codeTitle.trim() || `Capacity & Architecture Config — ${scenarioTitle.trim()}`,
        language: codeLang.trim() || 'typescript',
        code: codeBody,
        output: codeOutput.trim(),
      },
      quizQuestions: quizList,
    };

    const serializedEditorial = JSON.stringify(editorialPayload);

    try {
      setSavingScenario(true);
      if (editingScenario) {
        await adminApi.updateSystemDesignQuestion(editingScenario.id, {
          title: scenarioTitle.trim(),
          difficulty: scenarioDifficulty as Difficulty,
          duration: scenarioDuration.trim() || '25 mins',
          architectureUrl: scenarioArchitectureUrl.trim() || undefined,
          editorial: serializedEditorial,
        });
        onNotify(`Updated System Design blueprint "${scenarioTitle.trim()}"!`);
      } else {
        await adminApi.createSystemDesignQuestion({
          topicId: selectedTopicId,
          title: scenarioTitle.trim(),
          difficulty: scenarioDifficulty as Difficulty,
          duration: scenarioDuration.trim() || '25 mins',
          architectureUrl: scenarioArchitectureUrl.trim() || undefined,
          editorial: serializedEditorial,
        });
        onNotify(`Created System Design blueprint "${scenarioTitle.trim()}"!`);
      }
      setStudioOpen(false);
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save scenario blueprint', 'error');
    } finally {
      setSavingScenario(false);
    }
  };

  const handleSeedDefault = async () => {
    try {
      setLoading(true);
      await adminApi.seedSystemDesignCurriculum();
      onNotify('Default System Design topics, blueprints & quizzes synced!');
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to seed curriculum', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'topic') {
        await adminApi.deleteSystemDesignTopic(deleteTarget.item.id);
        onNotify('System Design topic deleted');
      } else {
        await adminApi.deleteSystemDesignQuestion(deleteTarget.item.id);
        onNotify('Architecture blueprint deleted');
      }
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete', 'error');
    }
  };

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics
      .filter((t) => (categoryFilter === 'ALL' ? true : t.category === categoryFilter))
      .map((t) => {
        if (!q) return t;
        const matchTopic =
          (t.title || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q);
        if (matchTopic) return t;
        const matchingQs = (t.questions || []).filter((item: any) =>
          (item.title || '').toLowerCase().includes(q),
        );
        return { ...t, questions: matchingQs };
      })
      .filter((t) => !q || (t.questions && t.questions.length > 0) || (t.title || '').toLowerCase().includes(q));
  }, [topics, categoryFilter, searchQuery]);

  const totalQuestions = topics.reduce((acc, t) => acc + (t.questions?.length || 0), 0);

  // ══════════════════════════════════════════════════════════════════════════
  // FULL-PAGE SYSTEM DESIGN BLUEPRINT & QUIZ STUDIO VIEW
  // ══════════════════════════════════════════════════════════════════════════
  if (studioOpen) {
    return (
      <form onSubmit={handleSaveScenarioStudio} className="space-y-5">
        {/* Top Full-Page Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStudioOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to System Design Curriculum</span>
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                {editingScenario
                  ? `Edit System Design Blueprint: ${scenarioTitle}`
                  : 'Create New System Design Blueprint & Quiz'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Author the executive summary, comparison matrix, capacity code block, trade-off callout, and verification quiz shown in the student timeline reader.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => setStudioOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={CheckCircle2} loading={savingScenario}>
              {editingScenario ? 'Save Blueprint Changes' : 'Publish Blueprint & Quiz'}
            </Button>
          </div>
        </div>

        {/* Studio Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setStudioTab('blueprint')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studioTab === 'blueprint'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            1. Metadata, Summary &amp; Scaling Rules
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('table_code')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studioTab === 'table_code'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            2. Trade-Off Matrix Table &amp; Capacity Code
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('quiz')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studioTab === 'quiz'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            3. Verification Quiz ({quizList.length} Questions)
          </button>
        </div>

        {studioTab === 'blueprint' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label="Target Syllabus Topic" required>
                <select
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                  required
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.category})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Difficulty">
                <select
                  value={scenarioDifficulty}
                  onChange={(e) => setScenarioDifficulty(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </FormField>

              <FormField label="Estimated Read / Design Duration">
                <Input
                  value={scenarioDuration}
                  onChange={(e) => setScenarioDuration(e.target.value)}
                  placeholder="25 mins"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Blueprint / Case Study Title" required>
                <Input
                  value={scenarioTitle}
                  onChange={(e) => setScenarioTitle(e.target.value)}
                  placeholder="e.g. Design a Distributed URL Shortener (TinyURL) at 100M DAU"
                  required
                />
              </FormField>

              <FormField label="Architecture Tags (comma separated)">
                <Input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Base62, Snowflake ID, Redis Cache, 100M DAU"
                />
              </FormField>
            </div>

            <FormField label="1. Architecture Executive Summary (Highlighted Callout)" required>
              <Textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Concise 2-sentence executive summary of the architecture and primary scaling mechanism..."
                required
              />
            </FormField>

            <FormField
              label="1.1 Detailed Architecture Walkthrough (Separate paragraphs with a blank line)"
              hint="Rendered in section 1.1 of the student reader"
            >
              <Textarea
                rows={5}
                value={detailedText}
                onChange={(e) => setDetailedText(e.target.value)}
                placeholder="Paragraph 1: Traffic & SLA requirements...&#10;&#10;Paragraph 2: Partitioning, replication, and failure handling..."
              />
            </FormField>

            <FormField
              label="1.3 Key Design Invariants & Scaling Rules (One bullet point per line)"
              hint="Rendered as numbered rule cards in section 1.3"
            >
              <Textarea
                rows={4}
                value={keyPointsText}
                onChange={(e) => setKeyPointsText(e.target.value)}
                placeholder="Keep application servers stateless by offloading sessions to Redis.&#10;Use virtual nodes on the consistent hash ring to prevent hot-spot skew."
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Staff Engineer Interview Trade-Off Tip">
                <Textarea
                  rows={2}
                  value={tradeOffTip}
                  onChange={(e) => setTradeOffTip(e.target.value)}
                  placeholder="Always compute the 7-character Base62 capacity math (62^7 ≈ 3.52T) upfront..."
                />
              </FormField>

              <FormField label="Optional Reference Diagram URL">
                <Input
                  value={scenarioArchitectureUrl}
                  onChange={(e) => setScenarioArchitectureUrl(e.target.value)}
                  placeholder="https://excalidraw.com/..."
                />
              </FormField>
            </div>
          </div>
        )}

        {studioTab === 'table_code' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
            <div className="space-y-3 border-b border-slate-100 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Table2 className="w-4 h-4 text-emerald-700" />
                  <span>1.2 Architecture Comparison &amp; Trade-Off Matrix Table</span>
                </h3>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => {
                    const colCount = Math.max(
                      2,
                      tableHeadersText
                        .split('|')
                        .map((h) => h.trim())
                        .filter(Boolean).length,
                    );
                    const newRow = Array.from({ length: colCount }, (_, i) =>
                      i === 0 ? 'New Dimension' : i === 1 ? 'Anti-Pattern' : 'Production Pattern',
                    ).join(' | ');
                    setTableRowsText((prev) => (prev.trim() ? `${prev.trim()}\n${newRow}` : newRow));
                  }}
                >
                  Add Matrix Row
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Table Heading Title">
                  <Input
                    value={tableTitle}
                    onChange={(e) => setTableTitle(e.target.value)}
                    placeholder="Architecture Comparison & Trade-Off Matrix"
                  />
                </FormField>
                <FormField label="Column Headers (pipe | separated)">
                  <Input
                    value={tableHeadersText}
                    onChange={(e) => setTableHeadersText(e.target.value)}
                    placeholder="Architecture Dimension | Naive Approach | Production Scalable Pattern"
                  />
                </FormField>
              </div>

              {/* Shared Interactive Visual Table Grid Editor */}
              <EditableComparisonTable
                headersText={tableHeadersText}
                rowsText={tableRowsText}
                onRowsTextChange={setTableRowsText}
                theme="emerald"
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-700" />
                <span>1.4 Capacity Sizing / Architecture Reference Code Block</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Code Block Title">
                  <Input
                    value={codeTitle}
                    onChange={(e) => setCodeTitle(e.target.value)}
                    placeholder="Production Architecture Blueprint & Capacity Sizing"
                  />
                </FormField>
                <FormField label="Language Badge">
                  <Input
                    value={codeLang}
                    onChange={(e) => setCodeLang(e.target.value)}
                    placeholder="typescript / sql / yaml"
                  />
                </FormField>
              </div>
              <FormField label="Code Snippet">
                <Textarea
                  rows={8}
                  value={codeBody}
                  onChange={(e) => setCodeBody(e.target.value)}
                  className="font-mono text-xs bg-slate-950 text-emerald-200"
                />
              </FormField>
              <FormField label="Execution / Capacity Verification Output">
                <Input
                  value={codeOutput}
                  onChange={(e) => setCodeOutput(e.target.value)}
                  placeholder="Stateless Replicas: 6 | Redis Shards: 2 | DB Read Replicas: 3 | p99 < 25ms"
                  className="font-mono text-xs"
                />
              </FormField>
            </div>
          </div>
        )}

        {studioTab === 'quiz' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Architecture Verification Quiz Questions ({quizList.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Students must pass this quiz in the reader to mark the blueprint completed on their left progress timeline.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Plus}
                onClick={() =>
                  setQuizList((prev) => [
                    ...prev,
                    {
                      id: `sdq-${Date.now()}-${prev.length + 1}`,
                      question: '',
                      options: ['Option A', 'Option B', 'Option C', 'Option D'],
                      correctIndex: 0,
                      explanation: '',
                    },
                  ])
                }
              >
                Add Quiz Question
              </Button>
            </div>

            <div className="space-y-4">
              {quizList.map((mq, idx) => (
                <div key={mq.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                      Question #{idx + 1}
                    </span>
                    {quizList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuizList((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-600 hover:underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <Input
                    value={mq.question}
                    onChange={(e) =>
                      setQuizList((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item)),
                      )
                    }
                    placeholder="Enter question prompt..."
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {[0, 1, 2, 3].map((optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${mq.id}`}
                          checked={mq.correctIndex === optIdx}
                          onChange={() =>
                            setQuizList((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, correctIndex: optIdx } : item)),
                            )
                          }
                        />
                        <Input
                          value={mq.options[optIdx] || ''}
                          onChange={(e) =>
                            setQuizList((prev) =>
                              prev.map((item, i) => {
                                if (i !== idx) return item;
                                const nextOpts = [...item.options] as [string, string, string, string];
                                nextOpts[optIdx] = e.target.value;
                                return { ...item, options: nextOpts };
                              }),
                            )
                          }
                          placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                        />
                      </div>
                    ))}
                  </div>

                  <Input
                    value={mq.explanation}
                    onChange={(e) =>
                      setQuizList((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, explanation: e.target.value } : item)),
                      )
                    }
                    placeholder="Explanation shown after student submits..."
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Design (HLD & LLD) Curriculum Studio"
        subtitle="Manage distributed system blueprints, comparison tables, capacity sizing code, and verification quizzes for the /dashboard/system-design student timeline reader."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" icon={RotateCcw} onClick={handleSeedDefault}>
              Sync Default Blueprints
            </Button>
            <Button
              variant="secondary"
              icon={Plus}
              onClick={() => openScenarioStudio(topics[0]?.id || '')}
            >
              New Blueprint &amp; Quiz
            </Button>
            <Button icon={Plus} onClick={openCreateTopic}>
              New Topic
            </Button>
          </div>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Cpu}
          label="System Design Syllabi Topics"
          value={topics.length}
          sublabel="Fundamentals, HLD, LLD & Case Studies"
        />
        <StatCard
          icon={Network}
          label="Interactive Blueprints & Quizzes"
          value={totalQuestions}
          sublabel="Full-page timeline lessons in student app"
        />
        <StatCard
          icon={BookOpen}
          label="Production Case Studies"
          value={topics.filter((t) => t.category === 'CASE_STUDIES').length}
          sublabel="TinyURL, WhatsApp Chat, Judge0..."
        />
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {['ALL', 'FUNDAMENTALS', 'HLD', 'LLD', 'CASE_STUDIES'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#0b5c39] text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics or blueprints..."
            className="pl-8"
          />
        </div>
      </div>

      {/* Topics & Blueprints List */}
      <div className="space-y-4">
        {loading && topics.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
            Loading System Design curriculum...
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="p-12 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
            <div className="text-xs text-slate-500">
              No System Design topics found. Click &ldquo;Sync Default Blueprints&rdquo; or &ldquo;New Topic&rdquo; to populate.
            </div>
            <Button size="sm" icon={Sparkles} onClick={handleSeedDefault}>
              Seed Default System Design Curriculum
            </Button>
          </div>
        ) : (
          filteredTopics.map((topic) => (
            <div
              key={topic.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
            >
              {/* Topic Header Bar */}
              <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">
                    <Cpu className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-slate-900">{topic.title}</h4>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {(topic.category || 'FUNDAMENTALS').replace('_', ' ')}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">/{topic.slug}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {topic.description || 'System Design syllabus module'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                    {topic.questions?.length || 0} blueprints
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Edit3}
                    onClick={() => openEditTopic(topic)}
                  >
                    Edit Topic
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={() => openScenarioStudio(topic.id)}
                  >
                    Add Blueprint
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={Trash2}
                    onClick={() => setDeleteTarget({ type: 'topic', item: topic })}
                  />
                </div>
              </div>

              {/* Scenarios List */}
              <div className="divide-y divide-slate-100 p-2 sm:p-4 space-y-1">
                {!topic.questions || topic.questions.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No blueprints added to this topic yet. Click &ldquo;Add Blueprint&rdquo; above.
                  </div>
                ) : (
                  topic.questions.map((q: any, idx: number) => {
                    const parsed = parseEditorialJson(q.editorial, q.title);
                    return (
                      <div
                        key={q.id}
                        className="p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="text-xs font-mono font-bold text-slate-400 w-5 mt-0.5">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => openScenarioStudio(topic.id, q)}
                                className="text-xs font-bold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                              >
                                {q.title}
                              </button>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  q.difficulty === 'EASY'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : q.difficulty === 'MEDIUM'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {q.difficulty}
                              </span>
                              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5 text-slate-400" />
                                {q.duration || '25 mins'}
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                {parsed.quizQuestions.length} Quiz MCQs • Matrix &amp; Code ✓
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {parsed.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Edit3}
                            onClick={() => openScenarioStudio(topic.id, q)}
                          >
                            Blueprint Studio
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={ExternalLink}
                            onClick={() =>
                              window.open(
                                `http://localhost:3000/dashboard/system-design/fundamentals?q=${encodeURIComponent(q.id)}`,
                                '_blank',
                              )
                            }
                            title="Preview in Student Reader"
                          />
                          <Button
                            size="sm"
                            variant="danger"
                            icon={Trash2}
                            onClick={() => setDeleteTarget({ type: 'scenario', item: q })}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Modal: Create / Edit Topic ── */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopic ? 'Edit System Design Topic' : 'Create System Design Topic'}
        subtitle="Configure syllabus section for the left progress timeline"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <FormField label="Topic Title" required>
            <Input
              value={topicTitle}
              onChange={(e) => {
                setTopicTitle(e.target.value);
                if (!editingTopic) {
                  setTopicSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }
              }}
              placeholder="e.g. Distributed Consensus & Raft/Paxos"
              required
            />
          </FormField>

          <FormField label="URL Slug" required>
            <Input
              value={topicSlug}
              onChange={(e) => setTopicSlug(e.target.value)}
              placeholder="distributed-consensus"
              required
            />
          </FormField>

          <FormField label="Category" required>
            <select
              value={topicCategory}
              onChange={(e) => setTopicCategory(e.target.value as any)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
              required
            >
              <option value="FUNDAMENTALS">Fundamentals</option>
              <option value="HLD">High-Level Design (HLD)</option>
              <option value="LLD">Low-Level Design (LLD)</option>
              <option value="CASE_STUDIES">Real-World Case Studies</option>
            </select>
          </FormField>

          <FormField label="Description">
            <Textarea
              value={topicDesc}
              onChange={(e) => setTopicDesc(e.target.value)}
              rows={2}
              placeholder="Leader election, split-brain resolution, quorum writes..."
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingTopic}>
              {editingTopic ? 'Update Topic' : 'Create Topic'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteTarget?.type === 'topic' ? 'Topic' : 'Blueprint'}?`}
        description={`Are you sure you want to permanently delete "${deleteTarget?.item?.title}"?`}
      />
    </div>
  );
}
