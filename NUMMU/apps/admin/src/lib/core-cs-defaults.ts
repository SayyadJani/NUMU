export interface AdminQuizMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type CoreCustomFieldType = 'text' | 'textarea' | 'list' | 'code' | 'key_value' | 'url';

export interface CoreCustomField {
  id: string;
  key: string;
  label: string;
  type: CoreCustomFieldType;
  value: string;
  language?: string;
}

export interface CoreCodeBlock {
  id?: string;
  title: string;
  language: string;
  code: string;
  output?: string;
}

export interface CoreComparisonTable {
  id: string;
  title: string;
  headers: string[];
  rows: string[][];
}

export type CoreSectionType =
  | 'explanation'
  | 'code'
  | 'key_points'
  | 'comparison_table'
  | 'callout'
  | 'custom_field';

export type CoreCalloutVariant = 'interview_tip' | 'note' | 'warning' | 'complexity';

export interface CoreContentSection {
  id: string;
  type: CoreSectionType;
  title: string;
  // For 'explanation' or 'callout' or 'custom_field'
  content?: string;
  paragraphs?: string[];
  // For 'key_points' or list 'custom_field'
  items?: string[];
  // For 'code'
  language?: string;
  code?: string;
  output?: string;
  // For 'comparison_table'
  headers?: string[];
  rows?: string[][];
  // For 'callout'
  calloutVariant?: CoreCalloutVariant;
  // For 'custom_field'
  fieldKey?: string;
  customFieldType?: CoreCustomFieldType;
}

export interface CoreTopicMetadata {
  description?: string;
  estimatedDuration?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  tags?: string[];
  prerequisites?: string[];
  learningOutcomes?: string[];
  customFields?: CoreCustomField[];
}

export interface CoreSubjectExtendedMeta {
  subtitle?: string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  tags?: string[];
  customFields?: CoreCustomField[];
  topicMeta?: Record<string, CoreTopicMetadata>;
}

export interface StructuredNotePayload {
  slug?: string;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  xpReward?: number;
  prerequisites?: string[];
  readTime: string;
  tags: string[];
  summary: string;
  detailedExplanation?: string[];
  keyPoints: string[];
  interviewTip: string;
  passThreshold: number;
  passPercentage: number;
  quizQuestions: AdminQuizMcq[];
  codeExample?: CoreCodeBlock;
  codeExamples?: CoreCodeBlock[];
  comparisonTables?: CoreComparisonTable[];
  customFields?: CoreCustomField[];
  contentSections?: CoreContentSection[];
}

const META_MARKER = '\n<!--NUMU_CORE_META:';
const META_END = '-->';

export function slugifyCoreText(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Parses clean description + extended subject/topic metadata envelope from CoreSubject.description
 */
export function parseSubjectDescriptionEnvelope(rawDesc?: string | null): {
  cleanDescription: string;
  meta: CoreSubjectExtendedMeta;
} {
  if (!rawDesc) {
    return { cleanDescription: '', meta: {} };
  }
  const idx = rawDesc.indexOf(META_MARKER);
  if (idx === -1) {
    return { cleanDescription: rawDesc, meta: {} };
  }
  const cleanDescription = rawDesc.slice(0, idx).trim();
  const after = rawDesc.slice(idx + META_MARKER.length);
  const endIdx = after.lastIndexOf(META_END);
  const jsonPart = (endIdx >= 0 ? after.slice(0, endIdx) : after).trim();
  try {
    const parsed = JSON.parse(jsonPart);
    return {
      cleanDescription,
      meta: parsed && typeof parsed === 'object' ? (parsed as CoreSubjectExtendedMeta) : {},
    };
  } catch {
    return { cleanDescription, meta: {} };
  }
}

export function serializeSubjectDescriptionEnvelope(
  cleanDescription: string,
  meta?: CoreSubjectExtendedMeta,
): string {
  const base = (cleanDescription || '').trim();
  if (!meta) return base;
  const hasContent =
    Boolean(meta.subtitle) ||
    (meta.status && meta.status !== 'PUBLISHED') ||
    (Array.isArray(meta.tags) && meta.tags.length > 0) ||
    (Array.isArray(meta.customFields) && meta.customFields.length > 0) ||
    (meta.topicMeta && Object.keys(meta.topicMeta).length > 0);
  if (!hasContent) return base;
  return `${base}${META_MARKER}${JSON.stringify(meta)}${META_END}`;
}

export function hydrateSubjectWithMeta(subject: any): any {
  const { cleanDescription, meta } = parseSubjectDescriptionEnvelope(subject?.description);
  const topicMetaMap = meta.topicMeta || {};
  const hydratedTopics = (subject?.topics || []).map((t: any) => {
    const tm: CoreTopicMetadata = {
      ...(topicMetaMap[t.slug] || {}),
      ...(topicMetaMap[t.id] || {}),
      ...(t.description !== undefined ? { description: t.description } : {}),
      ...(t.estimatedDuration !== undefined ? { estimatedDuration: t.estimatedDuration } : {}),
      ...(t.difficulty !== undefined ? { difficulty: t.difficulty } : {}),
      ...(t.status !== undefined ? { status: t.status } : {}),
      ...(Array.isArray(t.tags) ? { tags: t.tags } : {}),
      ...(Array.isArray(t.prerequisites) ? { prerequisites: t.prerequisites } : {}),
      ...(Array.isArray(t.learningOutcomes) ? { learningOutcomes: t.learningOutcomes } : {}),
      ...(Array.isArray(t.customFields) ? { customFields: t.customFields } : {}),
    };
    return {
      ...t,
      description: tm.description || '',
      estimatedDuration: tm.estimatedDuration || '30 min',
      difficulty: tm.difficulty || 'MIXED',
      status: tm.status || 'PUBLISHED',
      tags: tm.tags || [],
      prerequisites: tm.prerequisites || [],
      learningOutcomes: tm.learningOutcomes || [],
      customFields: tm.customFields || [],
    };
  });

  return {
    ...subject,
    description: cleanDescription,
    subtitle: subject?.subtitle ?? meta.subtitle ?? '',
    status: subject?.status ?? meta.status ?? 'PUBLISHED',
    tags: subject?.tags ?? meta.tags ?? [],
    customFields: subject?.customFields ?? meta.customFields ?? [],
    _metaEnvelope: meta,
    topics: hydratedTopics,
  };
}

export function buildSubjectDescriptionWithTopicMeta(subject: any): string {
  const topicMeta: Record<string, CoreTopicMetadata> = {};
  (subject?.topics || []).forEach((t: any) => {
    const key = t.slug || t.id;
    if (!key) return;
    topicMeta[key] = {
      ...(t.description ? { description: t.description } : {}),
      ...(t.estimatedDuration ? { estimatedDuration: t.estimatedDuration } : {}),
      ...(t.difficulty ? { difficulty: t.difficulty } : {}),
      ...(t.status ? { status: t.status } : {}),
      ...(Array.isArray(t.tags) && t.tags.length > 0 ? { tags: t.tags } : {}),
      ...(Array.isArray(t.prerequisites) && t.prerequisites.length > 0
        ? { prerequisites: t.prerequisites }
        : {}),
      ...(Array.isArray(t.learningOutcomes) && t.learningOutcomes.length > 0
        ? { learningOutcomes: t.learningOutcomes }
        : {}),
      ...(Array.isArray(t.customFields) && t.customFields.length > 0
        ? { customFields: t.customFields }
        : {}),
    };
  });

  const cleanDesc = parseSubjectDescriptionEnvelope(subject?.description).cleanDescription;
  return serializeSubjectDescriptionEnvelope(cleanDesc, {
    subtitle: subject?.subtitle || undefined,
    status: subject?.status || 'PUBLISHED',
    tags: Array.isArray(subject?.tags) ? subject.tags : undefined,
    customFields: Array.isArray(subject?.customFields) ? subject.customFields : undefined,
    topicMeta,
  });
}

export function buildDefaultAdminQuiz(title = 'this topic'): AdminQuizMcq[] {
  const baseTs = Date.now();
  return [
    {
      id: `q-${baseTs}-1`,
      question: `What is the primary architectural guarantee of ${title}?`,
      options: [
        'Correctness, low latency, and safe concurrency under production load',
        'Disabling multi-user access',
        'Storing all data in CPU registers only',
        'Bypassing OS kernel protection',
      ],
      correctIndex: 0,
      explanation: `${title} ensures correctness, predictable latency, and safe concurrency in production systems.`,
    },
    {
      id: `q-${baseTs}-2`,
      question: `Which engineering trade-off is most important when designing ${title}?`,
      options: [
        'Throughput & tail latency vs memory overhead and consistency guarantees',
        'Font size vs button color',
        'Screen resolution vs mouse DPI',
        'Variable name character length',
      ],
      correctIndex: 0,
      explanation:
        'Evaluating latency, throughput, memory footprint, and consistency trade-offs is key in systems interviews.',
    },
    {
      id: `q-${baseTs}-3`,
      question: `How does ${title} maintain stability under high concurrent contention?`,
      options: [
        'Through synchronization primitives, snapshots/indexing, or bounded queues',
        'By crashing the worker process immediately',
        'By dropping all database tables',
        'By disabling network interfaces',
      ],
      correctIndex: 0,
      explanation:
        'Production systems use MVCC snapshots, indexing, or synchronization locks to coordinate concurrent access.',
    },
    {
      id: `q-${baseTs}-4`,
      question: `Which metric best validates the efficiency of ${title} in production?`,
      options: [
        'Execution plans, cache/TLB hit ratios, and p99 response latency',
        'Number of comments in the source file',
        'Length of the README file',
        'Color of the terminal background',
      ],
      correctIndex: 0,
      explanation:
        'Profiling execution plans, cache hit ratios, and p99 latency verifies real-world system efficiency.',
    },
    {
      id: `q-${baseTs}-5`,
      question: `What is the recommended way to explain ${title} in a technical interview?`,
      options: [
        'Define the core concept, walk through an internal example, and contrast key trade-offs',
        'State a single acronym without context',
        'Skip directly to unrelated topics',
        'Avoid concrete production examples',
      ],
      correctIndex: 0,
      explanation:
        'A structured definition -> internal mechanics -> concrete example -> trade-offs demonstrates mastery.',
    },
  ];
}

/**
 * Converts legacy flat StructuredNotePayload fields into ordered modular CoreContentSection[]
 * when `contentSections` is not yet populated.
 */
export function buildSectionsFromPayload(
  payload: Partial<StructuredNotePayload>,
  fallbackTitle = '',
): CoreContentSection[] {
  if (Array.isArray(payload.contentSections) && payload.contentSections.length > 0) {
    return payload.contentSections;
  }

  const sections: CoreContentSection[] = [];
  let idx = 1;

  if (Array.isArray(payload.detailedExplanation) && payload.detailedExplanation.length > 0) {
    sections.push({
      id: `sec-exp-${idx++}`,
      type: 'explanation',
      title: 'How It Works Under the Hood',
      paragraphs: payload.detailedExplanation,
      content: payload.detailedExplanation.join('\n\n'),
    });
  }

  const codeBlocks: CoreCodeBlock[] =
    Array.isArray(payload.codeExamples) && payload.codeExamples.length > 0
      ? payload.codeExamples
      : payload.codeExample?.code
        ? [payload.codeExample]
        : [];

  codeBlocks.forEach((cb) => {
    if (cb && cb.code) {
      sections.push({
        id: cb.id || `sec-code-${idx++}`,
        type: 'code',
        title: cb.title || `Example: ${fallbackTitle || 'Technical Walkthrough'}`,
        language: cb.language || 'sql',
        code: cb.code,
        output: cb.output || '',
      });
    }
  });

  if (Array.isArray(payload.comparisonTables)) {
    payload.comparisonTables.forEach((tbl) => {
      if (tbl && Array.isArray(tbl.headers) && tbl.headers.length > 0) {
        sections.push({
          id: tbl.id || `sec-tbl-${idx++}`,
          type: 'comparison_table',
          title: tbl.title || 'Technical Comparison',
          headers: tbl.headers,
          rows: tbl.rows || [],
        });
      }
    });
  }

  if (Array.isArray(payload.keyPoints) && payload.keyPoints.length > 0) {
    sections.push({
      id: `sec-kp-${idx++}`,
      type: 'key_points',
      title: 'Key Technical Rules & Takeaways',
      items: payload.keyPoints,
    });
  }

  if (payload.interviewTip && payload.interviewTip.trim()) {
    sections.push({
      id: `sec-tip-${idx++}`,
      type: 'callout',
      calloutVariant: 'interview_tip',
      title: 'Interviewer Pro-Tip',
      content: payload.interviewTip.trim(),
    });
  }

  if (Array.isArray(payload.customFields)) {
    payload.customFields.forEach((cf) => {
      if (cf && (cf.label || cf.value)) {
        sections.push({
          id: cf.id || `sec-cf-${idx++}`,
          type: 'custom_field',
          title: cf.label || cf.key || 'Additional Section',
          fieldKey: cf.key || slugifyCoreText(cf.label || 'field'),
          customFieldType: cf.type || 'text',
          content: cf.value || '',
          language: cf.language || 'text',
        });
      }
    });
  }

  return sections;
}

/**
 * Synchronizes modular `contentSections` back into canonical fields (`detailedExplanation`,
 * `keyPoints`, `codeExample`, `codeExamples`, `comparisonTables`, `interviewTip`, `customFields`)
 * so both new modular views and legacy views stay 100% consistent.
 */
export function serializeStructuredNote(
  input: Partial<StructuredNotePayload> & { title?: string },
): string {
  const title = input.title || 'Core CS Concept';
  const quizQuestions =
    Array.isArray(input.quizQuestions) && input.quizQuestions.length > 0
      ? input.quizQuestions
      : buildDefaultAdminQuiz(title);

  const passThreshold = Math.max(
    1,
    Math.min(quizQuestions.length, Number(input.passThreshold) || 4),
  );
  const passPercentage = Math.round((passThreshold / Math.max(1, quizQuestions.length)) * 100);

  const sections = Array.isArray(input.contentSections)
    ? input.contentSections
    : buildSectionsFromPayload(input, title);

  const detailedExplanation: string[] = [];
  const keyPoints: string[] = [];
  const codeExamples: CoreCodeBlock[] = [];
  const comparisonTables: CoreComparisonTable[] = [];
  const customFieldsFromSections: CoreCustomField[] = [];
  let interviewTip = input.interviewTip?.trim() || '';

  sections.forEach((sec) => {
    if (sec.type === 'explanation') {
      const paras =
        Array.isArray(sec.paragraphs) && sec.paragraphs.length > 0
          ? sec.paragraphs
          : (sec.content || '')
              .split(/\n\s*\n/)
              .map((p) => p.trim())
              .filter(Boolean);
      detailedExplanation.push(...paras);
    } else if (sec.type === 'key_points') {
      const pts =
        Array.isArray(sec.items) && sec.items.length > 0
          ? sec.items
          : (sec.content || '')
              .split('\n')
              .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
              .filter(Boolean);
      keyPoints.push(...pts);
    } else if (sec.type === 'code' && (sec.code || '').trim()) {
      codeExamples.push({
        id: sec.id,
        title: sec.title || `Example: ${title}`,
        language: sec.language || 'sql',
        code: (sec.code || '').trim(),
        ...(sec.output?.trim() ? { output: sec.output.trim() } : {}),
      });
    } else if (sec.type === 'comparison_table' && Array.isArray(sec.headers) && sec.headers.length > 0) {
      comparisonTables.push({
        id: sec.id,
        title: sec.title || 'Comparison Table',
        headers: sec.headers,
        rows: Array.isArray(sec.rows) ? sec.rows : [],
      });
    } else if (sec.type === 'callout') {
      if ((sec.calloutVariant === 'interview_tip' || !sec.calloutVariant) && sec.content?.trim()) {
        if (!interviewTip) interviewTip = sec.content.trim();
      }
    } else if (sec.type === 'custom_field' && (sec.content?.trim() || (sec.items && sec.items.length > 0))) {
      customFieldsFromSections.push({
        id: sec.id,
        key: sec.fieldKey || slugifyCoreText(sec.title || 'custom'),
        label: sec.title || 'Custom Field',
        type: sec.customFieldType || 'text',
        value:
          sec.customFieldType === 'list' && Array.isArray(sec.items)
            ? sec.items.join('\n')
            : sec.content || '',
        ...(sec.language ? { language: sec.language } : {}),
      });
    }
  });

  // Merge explicit standalone customFields (avoiding duplicate IDs)
  const mergedCustomFields: CoreCustomField[] = [...customFieldsFromSections];
  if (Array.isArray(input.customFields)) {
    input.customFields.forEach((cf) => {
      if (cf && (cf.label || cf.value) && !mergedCustomFields.some((m) => m.id === cf.id)) {
        mergedCustomFields.push(cf);
      }
    });
  }

  const finalDetailed =
    detailedExplanation.length > 0
      ? detailedExplanation
      : Array.isArray(input.detailedExplanation)
        ? input.detailedExplanation
        : [];
  const finalKeyPoints =
    keyPoints.length > 0 ? keyPoints : Array.isArray(input.keyPoints) ? input.keyPoints : [];
  const finalCodeExamples =
    codeExamples.length > 0
      ? codeExamples
      : Array.isArray(input.codeExamples) && input.codeExamples.length > 0
        ? input.codeExamples
        : input.codeExample?.code
          ? [input.codeExample]
          : [];

  const payload: StructuredNotePayload = {
    slug: input.slug || slugifyCoreText(title),
    status: input.status || 'PUBLISHED',
    xpReward: typeof input.xpReward === 'number' ? input.xpReward : 20,
    prerequisites: Array.isArray(input.prerequisites) ? input.prerequisites : [],
    readTime: input.readTime?.trim() || '5 min',
    tags:
      Array.isArray(input.tags) && input.tags.length > 0 ? input.tags : ['Core CS', 'Interview'],
    summary: input.summary?.trim() || '',
    detailedExplanation: finalDetailed,
    keyPoints: finalKeyPoints,
    ...(finalCodeExamples[0] ? { codeExample: finalCodeExamples[0] } : {}),
    ...(finalCodeExamples.length > 0 ? { codeExamples: finalCodeExamples } : {}),
    ...(comparisonTables.length > 0 ? { comparisonTables } : {}),
    ...(mergedCustomFields.length > 0 ? { customFields: mergedCustomFields } : {}),
    contentSections: sections,
    interviewTip,
    passThreshold,
    passPercentage,
    quizQuestions,
  };

  return JSON.stringify(payload);
}

export function parseQuestionExplanation(
  rawExplanation: string | null | undefined,
  fallbackTitle = '',
): StructuredNotePayload {
  const defaultQuiz = buildDefaultAdminQuiz(fallbackTitle || 'Core CS Concept');

  if (!rawExplanation) {
    const empty: StructuredNotePayload = {
      slug: slugifyCoreText(fallbackTitle),
      status: 'PUBLISHED',
      xpReward: 20,
      prerequisites: [],
      readTime: '5 min',
      tags: ['Core CS'],
      summary: fallbackTitle
        ? `Core computer science concept covering ${fallbackTitle} and its production trade-offs.`
        : '',
      detailedExplanation: [],
      keyPoints: [],
      interviewTip: '',
      passThreshold: 4,
      passPercentage: 80,
      quizQuestions: defaultQuiz,
      contentSections: [],
    };
    return empty;
  }
  try {
    const parsed = JSON.parse(rawExplanation);
    if (
      parsed &&
      typeof parsed === 'object' &&
      ('summary' in parsed ||
        'keyPoints' in parsed ||
        'quizQuestions' in parsed ||
        'contentSections' in parsed)
    ) {
      const quizList =
        Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
          ? (parsed.quizQuestions as AdminQuizMcq[])
          : defaultQuiz;
      const threshold =
        typeof parsed.passThreshold === 'number' && parsed.passThreshold >= 1
          ? parsed.passThreshold
          : 4;
      const pct =
        typeof parsed.passPercentage === 'number' && parsed.passPercentage >= 1
          ? parsed.passPercentage
          : Math.round((threshold / Math.max(1, quizList.length)) * 100);

      const codeExamples: CoreCodeBlock[] =
        Array.isArray(parsed.codeExamples) && parsed.codeExamples.length > 0
          ? parsed.codeExamples
          : parsed.codeExample && typeof parsed.codeExample === 'object' && parsed.codeExample.code
            ? [parsed.codeExample]
            : [];

      const basePayload: StructuredNotePayload = {
        slug:
          typeof parsed.slug === 'string' && parsed.slug
            ? parsed.slug
            : slugifyCoreText(fallbackTitle),
        status:
          parsed.status === 'DRAFT' || parsed.status === 'ARCHIVED' ? parsed.status : 'PUBLISHED',
        xpReward: typeof parsed.xpReward === 'number' ? parsed.xpReward : 20,
        prerequisites: Array.isArray(parsed.prerequisites) ? parsed.prerequisites : [],
        readTime:
          typeof parsed.readTime === 'string' && parsed.readTime ? parsed.readTime : '5 min',
        tags: Array.isArray(parsed.tags) ? parsed.tags : ['Core CS'],
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        detailedExplanation: Array.isArray(parsed.detailedExplanation)
          ? parsed.detailedExplanation.filter((p: unknown) => typeof p === 'string')
          : [],
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        interviewTip: typeof parsed.interviewTip === 'string' ? parsed.interviewTip : '',
        passThreshold: threshold,
        passPercentage: pct,
        quizQuestions: quizList,
        ...(codeExamples[0] ? { codeExample: codeExamples[0] } : {}),
        ...(codeExamples.length > 0 ? { codeExamples } : {}),
        ...(Array.isArray(parsed.comparisonTables)
          ? { comparisonTables: parsed.comparisonTables }
          : {}),
        ...(Array.isArray(parsed.customFields) ? { customFields: parsed.customFields } : {}),
        ...(Array.isArray(parsed.contentSections)
          ? { contentSections: parsed.contentSections }
          : {}),
      };

      if (!basePayload.contentSections || basePayload.contentSections.length === 0) {
        basePayload.contentSections = buildSectionsFromPayload(basePayload, fallbackTitle);
      }
      return basePayload;
    }
  } catch {
    // Plain text explanation fallback
  }
  const lines = rawExplanation
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const plainPayload: StructuredNotePayload = {
    slug: slugifyCoreText(fallbackTitle),
    status: 'PUBLISHED',
    xpReward: 20,
    prerequisites: [],
    readTime: '5 min',
    tags: ['Core CS'],
    summary: lines[0] || rawExplanation,
    detailedExplanation: lines.length > 1 ? lines.slice(1) : [],
    keyPoints: lines.slice(1).map((l) => l.replace(/^[-•*]\s*/, '')),
    interviewTip: '',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: defaultQuiz,
  };
  plainPayload.contentSections = buildSectionsFromPayload(plainPayload, fallbackTitle);
  return plainPayload;
}

export const LOCAL_CORE_CACHE_KEY = 'numu_core_cs_subjects_v1';

export const DEFAULT_FALLBACK_SUBJECTS = [
  {
    id: 'subj-dbms',
    slug: 'dbms',
    type: 'DBMS',
    title: 'DBMS & SQL Engine',
    description:
      'Indexing, ACID transactions, MVCC concurrency, normalization & SQL query execution plans.',
    icon: 'Database',
    order: 1,
    status: 'PUBLISHED',
    topics: [
      {
        id: 'core-dbms',
        subjectId: 'subj-dbms',
        slug: 'dbms-acid-indexing-sql',
        title: 'Transactions, Indexing, Normalization & SQL Analytics',
        description:
          'Foundational relational storage internals, B+ Tree indexes, ACID isolation levels, schema normalization, and window queries.',
        estimatedDuration: '45 min',
        difficulty: 'MIXED',
        status: 'PUBLISHED',
        tags: ['ACID', 'B+ Trees', 'Normalization', 'Window SQL'],
        order: 1,
        questions: [
          {
            id: 'c1',
            topicId: 'core-dbms',
            title: 'ACID Properties, Isolation Levels & Concurrency Control',
            difficulty: 'EASY',
            order: 1,
            explanation: JSON.stringify({
              readTime: '5 min',
              tags: ['ACID', 'MVCC', 'Transactions'],
              summary:
                'ACID guarantees reliable database transactions through Atomicity (all-or-nothing), Consistency (valid state transitions), Isolation (concurrent execution safety), and Durability (WAL persistence).',
              keyPoints: [
                'Read Uncommitted allows dirty reads; Read Committed prevents dirty reads using row-level snapshots.',
                'Repeatable Read prevents non-repeatable reads; Serializable prevents phantom reads via range locks or SSI.',
                'PostgreSQL & MySQL InnoDB use MVCC (Multi-Version Concurrency Control) so readers never block writers.',
              ],
              codeExample: {
                title: 'SQL Example: Atomic Bank Transfer with Serializable Isolation',
                language: 'sql',
                code: 'BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;\nUPDATE accounts SET balance = balance - 500 WHERE account_id = 101;\nUPDATE accounts SET balance = balance + 500 WHERE account_id = 202;\nCOMMIT;',
                output: 'COMMIT -- Both updates succeed atomically.',
              },
              interviewTip:
                'Always contrast pessimistic locking (SELECT FOR UPDATE) with optimistic concurrency control (version columns) when asked about high-contention rows.',
            }),
          },
          {
            id: 'c2',
            topicId: 'core-dbms',
            title: 'B-Trees vs B+ Trees Indexing & Query Execution Plans',
            difficulty: 'MEDIUM',
            order: 2,
            explanation: JSON.stringify({
              readTime: '6 min',
              tags: ['B+ Tree', 'Indexing', 'EXPLAIN'],
              summary:
                'B+ Trees store all data pointers exclusively in leaf nodes linked sequentially, enabling O(log N) point lookups and fast sequential range scans on disk pages.',
              keyPoints: [
                'Internal B+ Tree nodes store only routing keys, maximizing fan-out (typically 100–500 children per 16KB page).',
                'Clustered index defines physical row order on disk (e.g., InnoDB PRIMARY KEY); secondary indexes store primary key pointers.',
                'Composite indexes follow the Leftmost Prefix Rule: INDEX(a, b, c) accelerates (a), (a, b), and (a, b, c) queries.',
              ],
              interviewTip:
                'Mention covering indexes (INCLUDE columns) that satisfy queries directly from the index without a heap/table lookup.',
            }),
          },
          {
            id: 'c3',
            topicId: 'core-dbms',
            title: '1NF, 2NF, 3NF & BCNF Database Normalization',
            difficulty: 'MEDIUM',
            order: 3,
            explanation: JSON.stringify({
              readTime: '5 min',
              tags: ['Normalization', 'BCNF', 'Schema Design'],
              summary:
                'Normalization eliminates update, insertion, and deletion anomalies by decomposing functional dependencies across relational tables.',
              keyPoints: [
                '1NF: Atomic column values; 2NF: No partial dependency on a composite primary key.',
                '3NF: No transitive dependency (non-key attribute depending on another non-key attribute).',
                'BCNF: Every non-trivial functional dependency X -> Y must have X as a superkey.',
              ],
              interviewTip:
                'Explain when to intentionally denormalize in production: read-heavy OLAP workloads or avoiding expensive multi-table joins at scale.',
            }),
          },
          {
            id: 'c4',
            topicId: 'core-dbms',
            title: 'SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK)',
            difficulty: 'MEDIUM',
            order: 4,
            explanation: JSON.stringify({
              readTime: '4 min',
              tags: ['SQL', 'Window Functions', 'Analytics'],
              summary:
                'Window functions compute aggregates or rankings across a sliding partition of rows (OVER PARTITION BY ... ORDER BY ...) without collapsing rows like GROUP BY.',
              keyPoints: [
                'ROW_NUMBER() assigns unique sequential integers (1, 2, 3, 4) even on ties.',
                'RANK() leaves gaps after ties (1, 2, 2, 4); DENSE_RANK() preserves contiguous ranks without gaps (1, 2, 2, 3).',
                'LEAD() and LAG() access subsequent or preceding rows within the same partition without a self-join.',
              ],
              interviewTip:
                'Top-N-per-group queries (e.g., top 3 earners per department) should always be written with DENSE_RANK() inside a CTE.',
            }),
          },
        ],
      },
    ],
  },
  {
    id: 'subj-os',
    slug: 'os',
    type: 'OS',
    title: 'Operating Systems',
    description:
      'Processes, threads, CPU scheduling algorithms, virtual memory paging, TLB & deadlock prevention.',
    icon: 'Cpu',
    order: 2,
    status: 'PUBLISHED',
    topics: [
      {
        id: 'core-os',
        subjectId: 'subj-os',
        slug: 'os-processes-threads-memory',
        title: 'Processes, Threads, CPU Scheduling, Deadlocks & Virtual Memory',
        description:
          'Kernel process management, CFS thread scheduling, mutex/semaphore synchronization, and virtual memory paging.',
        estimatedDuration: '45 min',
        difficulty: 'MIXED',
        status: 'PUBLISHED',
        tags: ['Processes', 'CFS', 'Deadlocks', 'TLB'],
        order: 1,
        questions: [
          {
            id: 'c5',
            topicId: 'core-os',
            title: 'Process vs Thread, Context Switching & PCB',
            difficulty: 'EASY',
            order: 1,
            explanation: JSON.stringify({
              readTime: '4 min',
              tags: ['Processes', 'Threads', 'PCB'],
              summary:
                'A Process is an isolated execution instance with its own virtual address space, whereas Threads within a process share heap, code, and file descriptors while maintaining separate stacks and registers.',
              keyPoints: [
                'Process Control Block (PCB) stores PID, CPU registers, program counter, page table pointers, and open file descriptors.',
                'Thread context switching is significantly faster because the MMU page table and TLB cache do not need to be flushed.',
              ],
              interviewTip:
                'Highlight TLB shootdowns and CPU cache pollution as the primary hidden costs of inter-process context switching.',
            }),
          },
          {
            id: 'c6',
            topicId: 'core-os',
            title: 'CPU Scheduling Algorithms (FCFS, SJF, Round Robin, Priority)',
            difficulty: 'MEDIUM',
            order: 2,
            explanation: JSON.stringify({
              readTime: '5 min',
              tags: ['CPU Scheduling', 'Round Robin', 'CFS'],
              summary:
                'CPU schedulers balance throughput, turnaround time, and response latency across runnable processes in the ready queue.',
              keyPoints: [
                'FCFS suffers from the Convoy Effect; SJF / SRTF minimizes average waiting time but risks starvation of long jobs.',
                'Linux Completely Fair Scheduler (CFS) tracks virtual runtime (vruntime) in a Red-Black Tree.',
              ],
              interviewTip:
                'Mention Multilevel Feedback Queue (MLFQ) and Priority Aging as the practical way OS kernels prevent starvation.',
            }),
          },
          {
            id: 'c7',
            topicId: 'core-os',
            title: 'Deadlock Conditions, Banker’s Algorithm & Semaphores/Mutex',
            difficulty: 'HARD',
            order: 3,
            explanation: JSON.stringify({
              readTime: '7 min',
              tags: ['Deadlocks', 'Mutex', 'Semaphores'],
              summary:
                'A deadlock occurs when threads permanently block each other while holding and waiting for cyclic resource locks.',
              keyPoints: [
                '4 Coffman Conditions: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
                'Breaking Circular Wait by enforcing a strict global lock acquisition ordering is the most practical production prevention strategy.',
              ],
              interviewTip:
                'Be ready to explain Priority Inversion and how Priority Inheritance Protocol resolves it in real-time kernels.',
            }),
          },
          {
            id: 'c8',
            topicId: 'core-os',
            title: 'Virtual Memory, Paging, TLB & Page Replacement (LRU, Optimal)',
            difficulty: 'MEDIUM',
            order: 4,
            explanation: JSON.stringify({
              readTime: '6 min',
              tags: ['Virtual Memory', 'Paging', 'TLB'],
              summary:
                'Virtual memory maps per-process logical addresses to physical RAM frames via multi-level page tables cached by the hardware TLB.',
              keyPoints: [
                'Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations in fast associative hardware.',
                'LRU page replacement evicts the least recently used page; Clock approximates LRU using hardware reference bits.',
              ],
              interviewTip:
                'Explain Thrashing (when working set exceeds physical RAM) and how the OS uses working-set tracking to suspend processes.',
            }),
          },
        ],
      },
    ],
  },
  {
    id: 'subj-cn',
    slug: 'cn',
    type: 'CN',
    title: 'Computer Networks',
    description:
      'OSI & TCP/IP protocol stacks, 3-way handshake, congestion control, DNS resolution, TLS 1.3 & HTTP/3 QUIC.',
    icon: 'Network',
    order: 3,
    status: 'PUBLISHED',
    topics: [
      {
        id: 'core-cn',
        subjectId: 'subj-cn',
        slug: 'cn-osi-tcp-http-dns',
        title: 'OSI Layers, TCP/IP Reliability, DNS, TLS 1.3 & HTTP/3',
        description:
          'End-to-end networking protocols from Ethernet frames and TCP congestion control up to DNS, TLS 1.3, and QUIC.',
        estimatedDuration: '35 min',
        difficulty: 'MIXED',
        status: 'PUBLISHED',
        tags: ['OSI', 'TCP/IP', 'TLS 1.3', 'HTTP/3'],
        order: 1,
        questions: [
          {
            id: 'c9',
            topicId: 'core-cn',
            title: 'OSI 7-Layer Model vs TCP/IP Protocol Suite',
            difficulty: 'EASY',
            order: 1,
            explanation: JSON.stringify({
              readTime: '4 min',
              tags: ['OSI Model', 'TCP/IP', 'Encapsulation'],
              summary:
                'The 7-layer OSI conceptual model and 4-layer TCP/IP stack standardize network packet encapsulation from physical bitstreams up to application protocols.',
              keyPoints: [
                'L7 Application (HTTP, DNS, gRPC), L4 Transport (TCP, UDP, QUIC), L3 Network (IP, ICMP, BGP), L2 Data Link (Ethernet, ARP, MAC).',
              ],
              interviewTip:
                'Contrast L4 load balancing (fast NAT/TCP passthrough) with L7 load balancing (TLS termination, path/cookie routing).',
            }),
          },
          {
            id: 'c10',
            topicId: 'core-cn',
            title: 'TCP 3-Way Handshake, Flow Control & Congestion Control',
            difficulty: 'MEDIUM',
            order: 2,
            explanation: JSON.stringify({
              readTime: '6 min',
              tags: ['TCP', '3-Way Handshake', 'Congestion Control'],
              summary:
                'TCP provides reliable, ordered, byte-stream delivery over unreliable IP networks via sequence numbers, ACKs, sliding windows, and congestion control.',
              keyPoints: [
                '3-Way Handshake: SYN (seq=x) -> SYN-ACK (seq=y, ack=x+1) -> ACK (ack=y+1) synchronizes sequence numbers.',
              ],
              interviewTip:
                'Know why TIME_WAIT lasts 2×MSL on connection teardown: to allow stray duplicate packets to expire in the network.',
            }),
          },
          {
            id: 'c11',
            topicId: 'core-cn',
            title: 'What Happens When You Type a URL in the Browser (DNS + TLS + HTTP)',
            difficulty: 'MEDIUM',
            order: 3,
            explanation: JSON.stringify({
              readTime: '6 min',
              tags: ['DNS', 'TLS 1.3', 'HTTP/3'],
              summary:
                'End-to-end lifecycle of a web request: browser DNS cache lookup, recursive DNS resolution, TCP + TLS 1.3 handshake (or QUIC 0-RTT), HTTP request, and Critical Rendering Path.',
              keyPoints: [
                'DNS resolution checks Browser Cache -> OS hosts/cache -> Local Resolver -> Root -> TLD (.com) -> Authoritative Nameserver.',
                'HTTP/3 replaces TCP with QUIC over UDP to eliminate TCP Head-of-Line (HoL) blocking.',
              ],
              interviewTip:
                'Structure your answer chronologically by network layer so the interviewer sees both breadth and deep systems mastery.',
            }),
          },
        ],
      },
    ],
  },
  {
    id: 'subj-oops',
    slug: 'oops',
    type: 'OOPS',
    title: 'OOPs & Low-Level CS',
    description:
      'Encapsulation, abstraction, polymorphism, virtual method tables (vtable/vptr), SOLID & composition.',
    icon: 'Code2',
    order: 4,
    status: 'PUBLISHED',
    topics: [
      {
        id: 'core-oops',
        subjectId: 'subj-oops',
        slug: 'oops-pillars-vtables-solid',
        title: 'OOP Pillars, Virtual Method Tables (vtable) & SOLID Principles',
        description:
          'Object-oriented memory layout, dynamic dispatch via vtables, abstract contracts, and SOLID architecture.',
        estimatedDuration: '30 min',
        difficulty: 'MIXED',
        status: 'PUBLISHED',
        tags: ['OOP', 'vtable', 'SOLID', 'Composition'],
        order: 1,
        questions: [
          {
            id: 'c12',
            topicId: 'core-oops',
            title: '4 Pillars of OOP: Encapsulation, Abstraction, Inheritance, Polymorphism',
            difficulty: 'EASY',
            order: 1,
            explanation: JSON.stringify({
              readTime: '4 min',
              tags: ['Encapsulation', 'Abstraction', 'Polymorphism'],
              summary:
                'The four pillars of Object-Oriented Programming organize complex software systems into modular, extensible, and maintainable domain boundaries.',
              keyPoints: [
                'Encapsulation bundles state and invariants inside a class while restricting direct external mutation.',
                'Abstraction exposes high-level behavioral contracts (interfaces) while hiding implementation details.',
              ],
              interviewTip:
                'Pair every pillar with a concrete production example (e.g., PaymentGateway interface implemented by StripeAdapter).',
            }),
          },
          {
            id: 'c13',
            topicId: 'core-oops',
            title: 'Compile-Time vs Run-Time Polymorphism & Virtual Tables (vtable)',
            difficulty: 'MEDIUM',
            order: 2,
            explanation: JSON.stringify({
              readTime: '5 min',
              tags: ['vtable', 'vptr', 'Dynamic Dispatch'],
              summary:
                'Run-time polymorphism (method overriding) is implemented by compilers using a per-class Virtual Method Table (vtable) and a hidden per-object pointer (vptr).',
              keyPoints: [
                'Every class with virtual methods owns a static vtable array of function pointers; each instance carries an 8-byte vptr.',
                'Virtual destructors are mandatory in C++ base classes to prevent memory leaks.',
              ],
              interviewTip:
                'Mention that virtual calls prevent compiler inlining and can cause CPU branch predictor misses in tight loops.',
            }),
          },
          {
            id: 'c14',
            topicId: 'core-oops',
            title: 'Abstract Classes vs Interfaces & Composition over Inheritance',
            difficulty: 'EASY',
            order: 3,
            explanation: JSON.stringify({
              readTime: '5 min',
              tags: ['Interfaces', 'Composition', 'SOLID'],
              summary:
                'Favoring object composition (HAS-A) over deep class inheritance (IS-A) prevents fragile base class coupling and enables runtime behavior swapping.',
              keyPoints: [
                'Abstract classes can hold shared mutable state and constructors; interfaces define pure behavioral contracts.',
                'Composition + Dependency Injection powers the Strategy and Decorator patterns.',
              ],
              interviewTip:
                'Connect Composition over Inheritance directly to the Liskov Substitution Principle (LSP) and Open/Closed Principle (OCP).',
            }),
          },
        ],
      },
    ],
  },
];
