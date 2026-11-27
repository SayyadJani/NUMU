/**
 * System Design (HLD & LLD) Curriculum & Architecture Blueprints Data Layer
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides structured HLD/LLD modules, scenario questions, capacity estimation
 * notes, and Staff Engineer trade-off tips for `/dashboard/system-design`.
 */

export interface SystemDesignQuestion {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  completed: boolean;
  duration: string;
  architectureUrl?: string | undefined;
  editorial?: string | undefined;
}

export interface SystemDesignTopic {
  id: string;
  slug: string;
  name: string;
  category: 'Fundamentals' | 'HLD' | 'LLD' | 'Case Studies';
  questions: SystemDesignQuestion[];
}

export interface SystemDesignQuizMcq {
  id: string;
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
}

export interface SystemDesignCodeSnippet {
  title: string;
  language: string;
  code: string;
  output?: string | undefined;
}

export interface SystemDesignComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SystemDesignBlueprint {
  tags: string[];
  summary: string;
  detailedExplanation: string[];
  keyPoints: string[];
  tradeOffTip: string;
  comparisonTable: SystemDesignComparisonTable;
  codeSnippet: SystemDesignCodeSnippet;
  quizQuestions: SystemDesignQuizMcq[];
}

export type SystemDesignCategorySlug = 'fundamentals' | 'hld' | 'lld' | 'case-studies';

export const SD_STORAGE_KEY = 'numu_system_design_topics_v2';

export const SD_CATEGORY_META: Record<
  SystemDesignCategorySlug,
  { slug: SystemDesignCategorySlug; category: SystemDesignTopic['category']; label: string }
> = {
  fundamentals: {
    slug: 'fundamentals',
    category: 'Fundamentals',
    label: 'Scale & Fundamentals',
  },
  hld: {
    slug: 'hld',
    category: 'HLD',
    label: 'High-Level Design (HLD)',
  },
  lld: {
    slug: 'lld',
    category: 'LLD',
    label: 'Low-Level Design (LLD)',
  },
  'case-studies': {
    slug: 'case-studies',
    category: 'Case Studies',
    label: 'Production Case Studies',
  },
};

export function categoryToSlug(cat: SystemDesignTopic['category']): SystemDesignCategorySlug {
  if (cat === 'HLD') return 'hld';
  if (cat === 'LLD') return 'lld';
  if (cat === 'Case Studies') return 'case-studies';
  return 'fundamentals';
}

export function slugToCategory(slug: string): SystemDesignTopic['category'] {
  const clean = slug.toLowerCase();
  if (clean === 'hld') return 'HLD';
  if (clean === 'lld') return 'LLD';
  if (clean === 'case-studies' || clean === 'casestudies' || clean === 'case_studies') {
    return 'Case Studies';
  }
  return 'Fundamentals';
}

export const SD_DIFF_CLS: Record<string, string> = {
  Easy: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Medium: 'text-amber-700 bg-amber-50 border-amber-200',
  Hard: 'text-red-600 bg-red-50 border-red-200',
};

export const SD_BLUEPRINTS: Record<
  string,
  Pick<SystemDesignBlueprint, 'tags' | 'summary' | 'keyPoints' | 'tradeOffTip'>
> = {
  q1: {
    tags: ['Stateless Tier', 'Auto-Scaling', 'Shared-Nothing'],
    summary:
      'Vertical scaling (scale-up) adds CPU/RAM to a single node with an upper hardware ceiling and SPOF, whereas horizontal scaling (scale-out) distributes traffic across stateless commodity nodes behind a load balancer.',
    keyPoints: [
      'Keep application servers completely stateless by offloading session state to Redis or signed JWTs.',
      'Use golden VM images or container orchestrators (Kubernetes HPA) to auto-scale replicas on CPU/RPS metrics.',
      'Shared-nothing architecture eliminates cross-node coordination bottlenecks in the compute tier.',
    ],
    tradeOffTip:
      'Always start with vertical scaling + read replicas for early simplicity, then transition to horizontal stateless tiers as QPS grows.',
  },
  q2: {
    tags: ['Consistent Hashing', 'Virtual Nodes', 'L4 vs L7'],
    summary:
      'Consistent hashing maps both servers and request keys onto a 0..(2^32 - 1) hash ring so adding or removing a node only remaps O(K/N) keys instead of invalidating the entire cache cluster.',
    keyPoints: [
      'Virtual nodes (vnodes) assign 100–200 ring positions per physical host to prevent hot-spot skew and ensure uniform load.',
      'L4 Load Balancers (AWS NLB, IPVS) route TCP/UDP packets via fast NAT/DSR without inspecting application payloads.',
      'L7 Load Balancers (NGINX, Envoy, ALB) terminate TLS and route by HTTP path, headers, cookies, or gRPC method.',
    ],
    tradeOffTip:
      'Mention Bounded-Load Consistent Hashing when asked how to protect a single hash ring shard from celebrity/hot-key traffic spikes.',
  },
  q3: {
    tags: ['Redis', 'Cache-Aside', 'Write-Back', 'Stampede'],
    summary:
      'Distributed caches (Redis, Memcached) reduce database read latency from ~15ms to sub-millisecond by keeping hot working sets in RAM.',
    keyPoints: [
      'Cache-Aside (Lazy Loading): App checks cache first; on miss, reads DB and populates cache with a TTL.',
      'Write-Through writes synchronously to cache and DB; Write-Back buffers writes in cache and flushes asynchronously in batches.',
      'Prevent Cache Stampede (Thundering Herd) on hot-key expiry using singleflight request coalescing or probabilistic early expiration.',
    ],
    tradeOffTip:
      'Never use Cache-Aside alone for strict financial balances—pair it with event-driven CDC invalidation (Debezium) or short TTL + versioned keys.',
  },
  q4: {
    tags: ['CAP Theorem', 'PACELC', 'Quorum'],
    summary:
      'During a network partition (P), a distributed data store must choose between linearizable Consistency (C) and 100% Availability (A). PACELC extends CAP by adding the Else (E) latency vs consistency trade-off during normal operation.',
    keyPoints: [
      'CP systems (ZooKeeper, etcd, Spanner) reject writes on minority partitions to prevent split-brain divergence.',
      'AP systems (DynamoDB, Cassandra) accept writes on all nodes using sloppy quorums, hinted handoff, and vector clocks / LWW.',
      'Strict Quorum math: R + W > N guarantees overlapping read/write node sets (e.g., N=3, W=2, R=2).',
    ],
    tradeOffTip:
      'Clarify that "P" is not optional—network partitions are a physical reality, so the real choice is CP vs AP when a partition occurs.',
  },
  q5: {
    tags: ['Replication', 'WAL', 'Read Replicas'],
    summary:
      'Leader-Follower replication directs all writes to a single primary node and streams Write-Ahead Log (WAL) changes to read replicas, while Multi-Leader allows writes across multiple data centers.',
    keyPoints: [
      'Synchronous replication guarantees zero data loss (RPO = 0) at the cost of higher write tail latency.',
      'Asynchronous replication offers low write latency but risks replication lag and stale reads.',
      'Read-your-own-writes consistency routes a user’s reads to the leader for a brief window after they perform a write.',
    ],
    tradeOffTip:
      'When proposing Multi-Leader replication across regions, immediately explain how write conflicts are resolved (CRDTs or Last-Write-Wins).',
  },
  q6: {
    tags: ['Database Sharding', 'Hot Partitions', 'Vitess'],
    summary:
      'Horizontal sharding splits a massive database table across independent shard servers so write throughput and storage scale linearly beyond a single machine.',
    keyPoints: [
      'Range Sharding supports efficient range queries but suffers from hot shards on monotonically increasing keys (e.g., timestamps).',
      'Hash Sharding distributes rows uniformly across shards using hash(shard_key) % N or consistent hashing, but scatter-gather is needed for range queries.',
      'Compound shard keys (e.g., tenant_id + created_at) balance tenant isolation with localized range scans.',
    ],
    tradeOffTip:
      'Avoid cross-shard distributed 2PC transactions whenever possible—co-locate related entities using the same root shard key.',
  },
  q7: {
    tags: ['Apache Kafka', 'RabbitMQ', 'Event-Driven'],
    summary:
      'Message queues decouple producers from consumers, absorb traffic bursts, and enable asynchronous fan-out across microservices.',
    keyPoints: [
      'Kafka is an append-only distributed commit log partitioned by key, supporting replayable streams and multiple consumer groups.',
      'RabbitMQ is a smart AMQP broker with flexible routing exchanges (direct, topic, fanout) and per-message acknowledgments.',
      'Ordering in Kafka is guaranteed strictly within a single partition—route related entity events using entity_id as the partition key.',
    ],
    tradeOffTip:
      'Choose Kafka for high-throughput event streaming, audit logs, and replayability; choose RabbitMQ/SQS for task queues with complex retry routing.',
  },
  q8: {
    tags: ['Idempotency', 'DLQ', 'Outbox Pattern'],
    summary:
      'Because distributed networks guarantee at-least-once delivery in practice, consumers must be idempotent and paired with Dead Letter Queues (DLQs) for poison messages.',
    keyPoints: [
      'Store an idempotency_key in a unique DB constraint or Redis atomic SETNX before executing side effects like charging a card.',
      'Transactional Outbox Pattern writes domain state and outbound events in the same local ACID transaction, then relays via CDC.',
      'Poison-pill messages that fail after N exponential backoff retries are moved to a DLQ with alerting for manual inspection.',
    ],
    tradeOffTip:
      'The Transactional Outbox Pattern is the gold-standard interview answer for solving dual-write bugs between Postgres and Kafka.',
  },
  q9: {
    tags: ['SOLID', 'Clean Architecture', 'Dependency Inversion'],
    summary:
      'SOLID principles guide object-oriented module design so systems remain testable, loosely coupled, and resilient to requirement changes.',
    keyPoints: [
      'Single Responsibility (SRP) & Open/Closed (OCP): Classes should have one reason to change and be extensible via polymorphism.',
      'Liskov Substitution (LSP) & Interface Segregation (ISP): Subtypes must honor base contracts; prefer focused role interfaces.',
      'Dependency Inversion (DIP): High-level domain policies depend on abstract interfaces, never on low-level SQL/HTTP adapters.',
    ],
    tradeOffTip:
      'Show how Dependency Inversion lets you swap a real Stripe Gateway with an InMemoryPaymentGateway in millisecond unit tests.',
  },
  q10: {
    tags: ['GoF Patterns', 'Strategy', 'Builder', 'Factory'],
    summary:
      'Gang of Four (GoF) design patterns solve recurring object creation, structural composition, and behavioral delegation problems in Low-Level Design interviews.',
    keyPoints: [
      'Strategy Pattern encapsulates interchangeable algorithms (e.g., DynamicPricingStrategy, SurgePricingStrategy) behind a common interface.',
      'Builder Pattern constructs complex immutable objects step-by-step without telescoping constructor anti-patterns.',
      'Observer / Pub-Sub decouples state emitters from downstream notification, analytics, and audit listeners.',
    ],
    tradeOffTip:
      'In machine coding rounds, Strategy + Factory is the cleanest way to eliminate giant switch/if-else chains.',
  },
  q11: {
    tags: ['Machine Coding', 'Concurrency', 'State Machine'],
    summary:
      'Classic LLD machine coding problems test entity modeling, extensible assignment algorithms, and thread-safe state transitions under concurrent requests.',
    keyPoints: [
      'Model core entities cleanly: ParkingLot -> ParkingFloor -> ParkingSpot (Compact, Large, EV) -> Ticket -> PaymentStrategy.',
      'Guard concurrent spot allocation using optimistic DB version checks or fine-grained per-floor mutex locks.',
      'For Elevator Control, use the SCAN / LOOK directional scheduling algorithm rather than naive FCFS.',
    ],
    tradeOffTip:
      'Always clarify concurrency requirements upfront: two gates assigning the same parking spot simultaneously is the #1 LLD follow-up question.',
  },
  q12: {
    tags: ['Base62', 'Snowflake ID', '302 vs 301', '100M DAU'],
    summary:
      'A high-scale URL shortener generates collision-free 7-character Base62 aliases (62^7 = 3.5 trillion URLs) and serves read-heavy redirects with <10ms latency.',
    keyPoints: [
      'Use a distributed 64-bit Snowflake ID generator or ZooKeeper-allocated counter ranges encoded into Base62.',
      'Return HTTP 302 (Temporary Redirect) when click analytics tracking is required, or HTTP 301 + CDN caching for pure offload.',
      'Cache the top 20% hot shortlinks in Redis (handling 80%+ of read traffic) backed by sharded NoSQL/Postgres storage.',
    ],
    tradeOffTip:
      'Always compute the 7-character Base62 capacity math (62^7 ≈ 3.52T) on the whiteboard before drawing boxes.',
  },
  q13: {
    tags: ['WebSockets', 'Presence', 'Cassandra', 'Fan-Out'],
    summary:
      'Real-time chat architectures maintain persistent stateful WebSocket connections through Chat Gateways while persisting ordered messages in wide-column stores.',
    keyPoints: [
      'Connection Registry in Redis maps each online user_id to their active WebSocket Gateway node for instant message routing.',
      '1:1 and small group chats (<200 members) use inbox fan-out; offline users receive push notifications via APNs/FCM queues.',
      'Store chat history in Cassandra partitioned by (channel_id) with a clustering key of (message_id / snowflake_timestamp).',
    ],
    tradeOffTip:
      'Explain how heartbeat debouncing (every 30s) prevents Presence fan-out storms when users have flaky mobile networks.',
  },
  q14: {
    tags: ['Judge0', 'cgroups', 'Seccomp', 'Worker Queue'],
    summary:
      'A remote code execution engine isolates untrusted user code inside ephemeral Linux sandboxes with strict CPU, memory, syscall, and network limits.',
    keyPoints: [
      'API tier enqueues submissions into Redis/Kafka; autoscaled worker nodes pull jobs and spin up isolated cgroup/Namespace containers.',
      'Enforce security via seccomp syscall whitelisting, read-only rootfs, disabled network namespace, and PID limits (fork-bomb protection).',
      'Stream compilation and test-case verdicts back to the client via SSE / WebSockets or short-interval status polling.',
    ],
    tradeOffTip:
      'Pre-warming a pool of paused sandbox containers eliminates cold-start container boot latency during coding contests.',
  },
};

export const SYSTEM_DESIGN_TOPICS: SystemDesignTopic[] = [
  {
    id: 'sd-1',
    slug: 'scalability-fundamentals',
    name: '1. Scalability, Load Balancing & Caching',
    category: 'Fundamentals',
    questions: [
      { id: 'q1', title: 'Horizontal vs Vertical Scaling & Stateless Services', difficulty: 'Easy', completed: true, duration: '15 min' },
      { id: 'q2', title: 'Consistent Hashing & Load Balancer Algorithms (L4 vs L7)', difficulty: 'Medium', completed: true, duration: '25 min' },
      { id: 'q3', title: 'Distributed Caching Strategies (Write-Through, Write-Back, Eviction)', difficulty: 'Medium', completed: false, duration: '20 min' },
    ],
  },
  {
    id: 'sd-2',
    slug: 'databases-sharding-replication',
    name: '2. Database Sharding, Replication & CAP Theorem',
    category: 'Fundamentals',
    questions: [
      { id: 'q4', title: 'CAP Theorem, PACELC & Eventual Consistency', difficulty: 'Easy', completed: true, duration: '15 min' },
      { id: 'q5', title: 'Leader-Follower vs Multi-Leader Replication', difficulty: 'Medium', completed: false, duration: '20 min' },
      { id: 'q6', title: 'Range-Based vs Hash-Based Database Sharding', difficulty: 'Hard', completed: false, duration: '30 min' },
    ],
  },
  {
    id: 'sd-3',
    slug: 'message-queues-event-driven',
    name: '3. Message Queues, Kafka & Event-Driven Architecture',
    category: 'HLD',
    questions: [
      { id: 'q7', title: 'Pub/Sub vs Point-to-Point Queues (Kafka vs RabbitMQ)', difficulty: 'Medium', completed: false, duration: '25 min' },
      { id: 'q8', title: 'Idempotency, Dead Letter Queues & Exactly-Once Delivery', difficulty: 'Hard', completed: false, duration: '30 min' },
    ],
  },
  {
    id: 'sd-4',
    slug: 'lld-solid-design-patterns',
    name: '4. Low-Level Design (LLD): SOLID & GoF Design Patterns',
    category: 'LLD',
    questions: [
      { id: 'q9', title: 'SOLID Principles with Production TypeScript/Java Examples', difficulty: 'Easy', completed: true, duration: '20 min' },
      { id: 'q10', title: 'Factory, Builder, Singleton & Strategy Patterns', difficulty: 'Medium', completed: false, duration: '25 min' },
      { id: 'q11', title: 'Design a Parking Lot & Elevator Control System (LLD)', difficulty: 'Hard', completed: false, duration: '40 min' },
    ],
  },
  {
    id: 'sd-5',
    slug: 'real-world-hld-case-studies',
    name: '5. Real-World HLD Case Studies (URL Shortener, Chat, Feed)',
    category: 'Case Studies',
    questions: [
      { id: 'q12', title: 'Design a Distributed URL Shortener (TinyURL) at 100M DAU', difficulty: 'Medium', completed: false, duration: '35 min' },
      { id: 'q13', title: 'Design WhatsApp / Real-Time WebSocket Chat System', difficulty: 'Hard', completed: false, duration: '45 min' },
      { id: 'q14', title: 'Design a Code Execution Engine (Judge0 / LeetCode Sandbox)', difficulty: 'Hard', completed: false, duration: '45 min' },
    ],
  },
];

export function buildDefaultSystemDesignQuiz(title: string, summary: string, keyPoints: string[]): SystemDesignQuizMcq[] {
  const p0 = keyPoints[0] || `Isolate stateless services and partition state cleanly for ${title}.`;
  const p1 = keyPoints[1] || `Eliminate single points of failure with multi-AZ replication and health checks.`;
  return [
    {
      id: `${title}-sdq1`,
      question: `What is the primary architectural objective of ${title}?`,
      options: [
        summary.slice(0, 140),
        'Store all production traffic in a single unindexed local CSV file',
        'Disable replication and rely on manual restarts during peak load',
        'Force all microservices to share a single synchronous global lock',
      ],
      correctIndex: 0,
      explanation: summary,
    },
    {
      id: `${title}-sdq2`,
      question: `Which design rule is essential when implementing ${title} in production?`,
      options: [
        'Hardcode server IP addresses inside client mobile apps',
        p0,
        'Run all background jobs synchronously on the main UI thread',
        'Bypass load balancers and connect clients directly to database replicas',
      ],
      correctIndex: 1,
      explanation: p0,
    },
    {
      id: `${title}-sdq3`,
      question: `How does a Staff-level architecture ensure fault tolerance for ${title}?`,
      options: [
        'Ignore network timeouts and retry infinitely without backoff',
        'Drop all failed requests silently without logging or DLQs',
        p1,
        'Use a single database instance with no backups',
      ],
      correctIndex: 2,
      explanation: p1,
    },
    {
      id: `${title}-sdq4`,
      question: `When capacity-planning ${title}, which metric combination should be estimated first?`,
      options: [
        'Read/Write QPS, peak traffic multiplier, p99 latency SLA, and 5-year storage growth',
        'Only the CSS bundle size of the landing page',
        'Number of local git branches on developer laptops',
        'Font family used in the admin dashboard',
      ],
      correctIndex: 0,
      explanation:
        'Back-of-the-envelope capacity planning always starts with Read/Write QPS, peak traffic factor, latency SLAs, and storage/bandwidth growth.',
    },
  ];
}

export function mapBackendCategoryToLabel(rawCat?: string): SystemDesignTopic['category'] {
  const upper = (rawCat || '').toUpperCase().replace(/\s+/g, '_');
  if (upper === 'HLD') return 'HLD';
  if (upper === 'LLD') return 'LLD';
  if (upper === 'CASE_STUDIES' || upper === 'CASESTUDIES') return 'Case Studies';
  if (rawCat === 'Case Studies') return 'Case Studies';
  return 'Fundamentals';
}

export function getQuestionBlueprint(
  q: SystemDesignQuestion,
  idx: number,
): SystemDesignBlueprint {
  let parsedEditorial: Partial<SystemDesignBlueprint> | null = null;
  if (q.editorial && q.editorial.trim()) {
    try {
      const raw = JSON.parse(q.editorial);
      if (raw && typeof raw === 'object') {
        parsedEditorial = raw;
      }
    } catch {
      parsedEditorial = {
        summary: q.editorial.trim(),
      };
    }
  }

  const preset = SD_BLUEPRINTS[q.id];
  const baseSummary =
    parsedEditorial?.summary ||
    preset?.summary ||
    `Production system design blueprint for ${q.title} covering capacity estimation, data partitioning, high availability, and bottleneck mitigation.`;
  const basePoints =
    (Array.isArray(parsedEditorial?.keyPoints) && parsedEditorial!.keyPoints.length > 0
      ? parsedEditorial!.keyPoints
      : preset?.keyPoints) || [
      'Define functional & non-functional SLAs (p99 latency, availability 99.99%, QPS & storage growth over 5 years).',
      'Decouple stateless API gateways, distributed caches (Redis), message brokers (Kafka), and sharded persistence.',
      'Identify single points of failure (SPOFs) and mitigate with multi-AZ replication, circuit breakers, and rate limiting.',
    ];
  const baseTip =
    parsedEditorial?.tradeOffTip ||
    preset?.tradeOffTip ||
    'Always drive the conversation proactively: Requirements -> Back-of-Envelope Math -> High-Level Diagram -> Deep Dive Trade-Offs.';
  const baseTags =
    (Array.isArray(parsedEditorial?.tags) && parsedEditorial!.tags.length > 0
      ? parsedEditorial!.tags
      : preset?.tags) || ['Architecture', q.difficulty, `Design #${idx + 1}`];

  const customDetailed =
    Array.isArray(parsedEditorial?.detailedExplanation) &&
    parsedEditorial!.detailedExplanation.length > 0
      ? parsedEditorial!.detailedExplanation
      : [
          baseSummary,
          `In production distributed systems, ${q.title} requires balancing latency, throughput, fault isolation, and operational complexity. Engineers must evaluate how the system behaves under 10x traffic spikes, node failures, and network partitions.`,
          basePoints.join(' '),
        ];

  const customTable =
    parsedEditorial?.comparisonTable &&
    Array.isArray(parsedEditorial.comparisonTable.headers) &&
    parsedEditorial.comparisonTable.headers.length > 0
      ? parsedEditorial.comparisonTable
      : {
          title: `Architecture Comparison & Trade-Off Matrix — ${q.title}`,
          headers: ['Architecture Dimension', 'Naive / Anti-Pattern Approach', 'Production Scalable Pattern'],
          rows: [
            ['State & Compute Tier', 'Sticky local in-memory sessions on a single VM', 'Stateless horizontal workers + Redis / JWT session offload'],
            ['Data Partitioning & Caching', 'Unindexed direct DB queries on every read', 'Cache-Aside with Redis + Consistent Hashing / Sharded Storage'],
            ['Fault Tolerance & Retries', 'Synchronous blocking calls with no timeout', 'Idempotent consumers + Exponential Backoff + Dead Letter Queue'],
            ['Observability & SLAs', 'No p99 latency tracking or circuit breaker', 'OpenTelemetry tracing + Rate Limiting + Multi-AZ Failover'],
          ],
        };

  const customSnippet =
    parsedEditorial?.codeSnippet && parsedEditorial.codeSnippet.code
      ? parsedEditorial.codeSnippet
      : {
          title: `Production Architecture Blueprint & Config — ${q.title}`,
          language: 'typescript',
          code: `// Architecture Blueprint: ${q.title}
// Key Focus: ${baseTags.join(' • ')}

export interface CapacityPlan {
  dailyActiveUsers: number;
  readQps: number;
  writeQps: number;
  peakMultiplier: number;
  p99LatencyTargetMs: number;
}

export function computeClusterSizing(plan: CapacityPlan) {
  const peakReadQps = plan.readQps * plan.peakMultiplier;
  const peakWriteQps = plan.writeQps * plan.peakMultiplier;
  const cacheHitRatio = 0.85; // 85% offloaded via Redis cluster
  const dbReadQps = Math.ceil(peakReadQps * (1 - cacheHitRatio));

  return {
    statelessApiReplicas: Math.max(3, Math.ceil(peakReadQps / 2500)),
    redisClusterShards: Math.max(2, Math.ceil(peakReadQps / 50000)),
    dbReadReplicas: Math.max(2, Math.ceil(dbReadQps / 4000)),
    dbWriteShards: Math.max(1, Math.ceil(peakWriteQps / 2000)),
  };
}`,
          output: `Cluster Sizing Verified -> Stateless Replicas: 6 | Redis Shards: 2 | DB Read Replicas: 3 | p99 < 25ms`,
        };

  const customQuiz =
    Array.isArray(parsedEditorial?.quizQuestions) && parsedEditorial!.quizQuestions.length > 0
      ? parsedEditorial!.quizQuestions
      : buildDefaultSystemDesignQuiz(q.title, baseSummary, basePoints);

  return {
    tags: baseTags,
    summary: baseSummary,
    detailedExplanation: customDetailed,
    keyPoints: basePoints,
    tradeOffTip: baseTip,
    comparisonTable: customTable,
    codeSnippet: customSnippet,
    quizQuestions: customQuiz,
  };
}
