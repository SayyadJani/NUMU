import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  Difficulty,
  SystemDesignCategory,
  CoreSubjectType,
  ContentStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  extractDocxBufferServer,
  extractLegacyDocBufferServer,
  extractPdfBufferServer,
  hydrateSubjectForResponse,
  parseSubjectMeta,
  serializeSubjectMeta,
  type BackendTopicMetadata,
} from './core-cs-bulk.helper';

@Injectable()
export class AdminPracticeService {
  constructor(private readonly prisma: PrismaService) {}

  // ════════════════════════════════════════════════════════════════════════════
  // 1. DEVELOPMENT TRACKS & CAPSTONE PROJECTS
  // ════════════════════════════════════════════════════════════════════════════

  async getDevTracks() {
    const count = await this.prisma.devTrack.count();
    if (count === 0) {
      return this.ensureDevSeeded(false);
    }
    return this.prisma.devTrack.findMany({
      include: {
        projects: {
          include: {
            milestones: {
              orderBy: { order: 'asc' },
            },
          },
        },
        modules: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { order: 'asc' },
    });
  }

  async ensureDevSeeded(force = false) {
    const existing = await this.prisma.devTrack.count();
    if (existing > 0 && !force) {
      return this.getDevTracks();
    }

    const defaultTracks = [
      {
        slug: 'track-fe',
        title: 'Frontend & UI Engineering',
        description: 'React, Next.js 15, TypeScript, DOM APIs, RSC & performance',
        icon: 'Monitor',
        colorTone: 'blue',
        order: 1,
        modules: [
          {
            title: 'Module 1: DOM, React & Next.js Fundamentals',
            duration: '60 mins',
            difficulty: Difficulty.EASY,
            totalLessons: 2,
            order: 1,
            tags: [
              'React',
              'Next.js',
              'DOM API',
              '__NUMU_LESSONS__:' +
                JSON.stringify([
                  {
                    id: 'fe-1',
                    title: 'On-Demand Session | DOM & camelCase Cheat Sheet',
                    duration: '15 mins',
                    difficulty: 'Beginner',
                    kind: 'cheat_sheet',
                    tags: ['DOM API', 'camelCase', 'HTML IDs', 'JavaScript'],
                    summary:
                      'Most JavaScript DOM properties and methods use camelCase naming, and element IDs in HTML and document.getElementById() must match character-for-character.',
                  },
                  {
                    id: 'fe-2',
                    title: 'React Server Components (RSC) & Client Boundary Cheat Sheet',
                    duration: '25 mins',
                    difficulty: 'Advanced',
                    kind: 'cheat_sheet',
                    tags: ['Next.js 15', 'RSC', 'use client', 'Hydration'],
                    summary:
                      'Next.js App Router components are React Server Components by default—they run exclusively on the server unless marked with "use client".',
                  },
                ]),
            ],
          },
        ],
      },
      {
        slug: 'track-be',
        title: 'Backend & APIs Engineering',
        description: 'Node.js, NestJS, REST, JWT Refresh Token Rotation & RBAC',
        icon: 'Server',
        colorTone: 'emerald',
        order: 2,
        modules: [
          {
            title: 'Module 2: Backend APIs, JWT Auth & Security',
            duration: '45 mins',
            difficulty: Difficulty.MEDIUM,
            totalLessons: 1,
            order: 1,
            tags: [
              'Node.js',
              'JWT',
              'Security',
              '__NUMU_LESSONS__:' +
                JSON.stringify([
                  {
                    id: 'be-1',
                    title: 'JWT Auth & Refresh Token Rotation | Cheat Sheet',
                    duration: '20 mins',
                    difficulty: 'Intermediate',
                    kind: 'cheat_sheet',
                    tags: ['JWT', 'Refresh Token', 'HttpOnly Cookie', 'RBAC'],
                    summary:
                      'Production auth pairs a short-lived stateless JWT access token (15m) with a rotating 7-day refresh token stored in an HttpOnly cookie.',
                  },
                ]),
            ],
          },
        ],
      },
      {
        slug: 'track-db',
        title: 'Databases & ORM Performance',
        description: 'PostgreSQL, Prisma ORM, Redis caching & query optimization',
        icon: 'Database',
        colorTone: 'purple',
        order: 3,
        modules: [
          {
            title: 'Module 3: PostgreSQL, Prisma & Redis Caching',
            duration: '40 mins',
            difficulty: Difficulty.MEDIUM,
            totalLessons: 1,
            order: 1,
            tags: [
              'PostgreSQL',
              'Prisma',
              '__NUMU_LESSONS__:' +
                JSON.stringify([
                  {
                    id: 'db-1',
                    title: 'PostgreSQL Indexing, N+1 Queries & Prisma Transactions',
                    duration: '25 mins',
                    difficulty: 'Intermediate',
                    kind: 'practice',
                    tags: ['PostgreSQL', 'Prisma ORM', 'N+1 Problem', 'B+ Tree'],
                    summary:
                      'Eliminate N+1 query bottlenecks by batching relational lookups with Prisma include / in clauses.',
                  },
                ]),
            ],
          },
        ],
      },
      {
        slug: 'track-devops',
        title: 'DevOps, Docker & Cloud',
        description: 'Multi-stage Dockerfiles, CI/CD pipelines, healthchecks & AWS',
        icon: 'Cloud',
        colorTone: 'orange',
        order: 4,
        modules: [
          {
            title: 'Module 4: Docker, CI/CD & Production Deployment',
            duration: '35 mins',
            difficulty: Difficulty.EASY,
            totalLessons: 1,
            order: 1,
            tags: [
              'Docker',
              'DevOps',
              '__NUMU_LESSONS__:' +
                JSON.stringify([
                  {
                    id: 'do-1',
                    title: 'Multi-Stage Dockerfiles & Zero-Downtime CI/CD Cheat Sheet',
                    duration: '20 mins',
                    difficulty: 'Beginner',
                    kind: 'cheat_sheet',
                    tags: ['Docker', 'Multi-Stage Build', 'CI/CD', 'Healthcheck'],
                    summary:
                      'Multi-stage Docker builds separate the build environment from the minimal production runtime image.',
                  },
                ]),
            ],
          },
        ],
      },
    ];

    for (const t of defaultTracks) {
      const upserted = await this.prisma.devTrack.upsert({
        where: { slug: t.slug },
        create: {
          slug: t.slug,
          title: t.title,
          description: t.description,
          icon: t.icon,
          colorTone: t.colorTone,
          order: t.order,
        },
        update: {
          title: t.title,
          description: t.description,
          icon: t.icon,
          colorTone: t.colorTone,
          order: t.order,
        },
      });

      const existingMods = await this.prisma.devModule.count({ where: { trackId: upserted.id } });
      if (existingMods === 0) {
        for (const m of t.modules) {
          await this.prisma.devModule.create({
            data: {
              trackId: upserted.id,
              title: m.title,
              duration: m.duration,
              difficulty: m.difficulty,
              totalLessons: m.totalLessons,
              order: m.order,
              tags: m.tags,
            },
          });
        }
      }
    }

    const existingProjs = await this.prisma.devProject.count();
    if (existingProjs === 0) {
      const feTrack = await this.prisma.devTrack.findUnique({ where: { slug: 'track-fe' } });
      await this.createDevProject({
        slug: 'fullstack-expense-budget-saas',
        title: 'Fullstack Expense & Budget SaaS',
        description:
          'Production-grade Next.js 15 SaaS with Server Actions, PostgreSQL, Prisma ORM, Stripe billing, and JWT auth.',
        trackId: feTrack?.id,
        stage: 'building',
        totalSprints: 5,
        techStack: ['Next.js 15', 'TypeScript', 'PostgreSQL', 'Prisma', 'Tailwind'],
        starterRepoUrl: 'https://github.com/numu-org/expense-tracker',
        demoUrl: 'https://expense-tracker-demo.vercel.app',
        xpReward: 500,
        milestones: [
          'Refresh token rotation middleware',
          'Stripe webhook integration',
          'Final code review sign-off',
        ],
      });
    }

    return this.prisma.devTrack.findMany({
      include: {
        projects: { include: { milestones: { orderBy: { order: 'asc' } } } },
        modules: { orderBy: { order: 'asc' } },
      },
      orderBy: { order: 'asc' },
    });
  }

  async createDevTrack(data: {
    slug: string;
    title: string;
    description?: string;
    icon?: string;
    colorTone?: string;
    order?: number;
  }) {
    return this.prisma.devTrack.create({
      data: {
        slug: data.slug,
        title: data.title,
        description: data.description,
        icon: data.icon ?? 'Monitor',
        colorTone: data.colorTone ?? 'emerald',
        order: data.order ?? 0,
      },
    });
  }

  async updateDevTrack(
    id: string,
    data: {
      slug?: string;
      title?: string;
      description?: string;
      icon?: string;
      colorTone?: string;
      order?: number;
    },
  ) {
    return this.prisma.devTrack.update({
      where: { id },
      data,
    });
  }

  async deleteDevTrack(id: string) {
    return this.prisma.devTrack.delete({
      where: { id },
    });
  }

  async getDevProjects() {
    return this.prisma.devProject.findMany({
      include: {
        track: true,
        milestones: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createDevProject(data: {
    slug: string;
    title: string;
    description: string;
    trackId?: string;
    stage?: string;
    totalSprints?: number;
    techStack?: string[];
    starterRepoUrl?: string;
    demoUrl?: string;
    xpReward?: number;
    isOfficial?: boolean;
    status?: ContentStatus;
    milestones?: string[];
  }) {
    return this.prisma.devProject.create({
      data: {
        slug: data.slug,
        title: data.title,
        description: data.description,
        trackId: data.trackId,
        stage: data.stage ?? 'planning',
        totalSprints: data.totalSprints ?? 5,
        techStack: data.techStack ?? [],
        starterRepoUrl: data.starterRepoUrl,
        demoUrl: data.demoUrl,
        xpReward: data.xpReward ?? 400,
        isOfficial: data.isOfficial ?? true,
        status: data.status ?? ContentStatus.PUBLISHED,
        milestones: data.milestones?.length
          ? {
              create: data.milestones.map((m, idx) => ({
                title: m,
                order: idx + 1,
              })),
            }
          : undefined,
      },
      include: {
        track: true,
        milestones: true,
      },
    });
  }

  async updateDevProject(
    id: string,
    data: {
      title?: string;
      description?: string;
      trackId?: string;
      stage?: string;
      totalSprints?: number;
      techStack?: string[];
      starterRepoUrl?: string;
      demoUrl?: string;
      xpReward?: number;
      isOfficial?: boolean;
      status?: ContentStatus;
    },
  ) {
    return this.prisma.devProject.update({
      where: { id },
      data,
      include: {
        track: true,
        milestones: true,
      },
    });
  }

  async deleteDevProject(id: string) {
    return this.prisma.devProject.delete({
      where: { id },
    });
  }

  async addDevMilestone(projectId: string, title: string, order?: number) {
    const project = await this.prisma.devProject.findUnique({
      where: { id: projectId },
      include: { milestones: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.devMilestone.create({
      data: {
        projectId,
        title,
        order: order ?? project.milestones.length + 1,
      },
    });
  }

  async deleteDevMilestone(id: string) {
    return this.prisma.devMilestone.delete({
      where: { id },
    });
  }

  async createDevModule(data: {
    trackId: string;
    title: string;
    duration?: string;
    difficulty?: Difficulty;
    tags?: string[];
    totalLessons?: number;
    order?: number;
  }) {
    return this.prisma.devModule.create({
      data: {
        trackId: data.trackId,
        title: data.title,
        duration: data.duration ?? '2 hrs',
        difficulty: data.difficulty ?? Difficulty.MEDIUM,
        tags: data.tags ?? [],
        totalLessons: data.totalLessons ?? 5,
        order: data.order ?? 0,
      },
    });
  }

  async updateDevModule(
    id: string,
    data: {
      trackId?: string;
      title?: string;
      duration?: string;
      difficulty?: Difficulty;
      tags?: string[];
      totalLessons?: number;
      order?: number;
    },
  ) {
    return this.prisma.devModule.update({
      where: { id },
      data,
    });
  }

  async deleteDevModule(id: string) {
    return this.prisma.devModule.delete({
      where: { id },
    });
  }

  // ════════════════════════════════════════════════════════════════════════════
  // 2. SYSTEM DESIGN TRACK
  // ════════════════════════════════════════════════════════════════════════════

  async getSystemDesignTopics() {
    const count = await this.prisma.systemDesignTopic.count();
    if (count === 0) {
      return this.ensureSystemDesignSeeded(false);
    }
    return this.prisma.systemDesignTopic.findMany({
      include: {
        questions: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: [{ category: 'asc' }, { order: 'asc' }],
    });
  }

  async ensureSystemDesignSeeded(force = false) {
    const count = await this.prisma.systemDesignTopic.count();
    if (count > 0 && !force) {
      return this.getSystemDesignTopics();
    }

    const defaults: Array<{
      slug: string;
      title: string;
      category: SystemDesignCategory;
      description: string;
      order: number;
      questions: Array<{
        title: string;
        difficulty: Difficulty;
        duration: string;
        editorial: string;
        order: number;
      }>;
    }> = [
      {
        slug: 'scalability-fundamentals',
        title: '1. Scalability, Load Balancing & Caching',
        category: SystemDesignCategory.FUNDAMENTALS,
        description: 'Horizontal vs Vertical scaling, L4/L7 load balancing, consistent hashing & Redis caching.',
        order: 1,
        questions: [
          {
            title: 'Horizontal vs Vertical Scaling & Stateless Services',
            difficulty: Difficulty.EASY,
            duration: '15 min',
            order: 1,
            editorial: JSON.stringify({
              tags: ['Stateless Tier', 'Auto-Scaling', 'Shared-Nothing'],
              summary:
                'Vertical scaling adds CPU/RAM to a single node with an upper hardware ceiling and SPOF, whereas horizontal scaling distributes traffic across stateless nodes behind a load balancer.',
              keyPoints: [
                'Keep application servers completely stateless by offloading session state to Redis or signed JWTs.',
                'Use container orchestrators (Kubernetes HPA) to auto-scale replicas on CPU/RPS metrics.',
                'Shared-nothing architecture eliminates cross-node coordination bottlenecks in the compute tier.',
              ],
              tradeOffTip:
                'Always start with vertical scaling + read replicas for early simplicity, then transition to horizontal stateless tiers as QPS grows.',
            }),
          },
          {
            title: 'Consistent Hashing & Load Balancer Algorithms (L4 vs L7)',
            difficulty: Difficulty.MEDIUM,
            duration: '25 min',
            order: 2,
            editorial: JSON.stringify({
              tags: ['Consistent Hashing', 'Virtual Nodes', 'L4 vs L7'],
              summary:
                'Consistent hashing maps both servers and request keys onto a hash ring so adding or removing a node only remaps O(K/N) keys instead of invalidating the entire cache cluster.',
              keyPoints: [
                'Virtual nodes (vnodes) assign 100–200 ring positions per physical host to prevent hot-spot skew.',
                'L4 Load Balancers route TCP/UDP packets via fast NAT/DSR without inspecting application payloads.',
                'L7 Load Balancers terminate TLS and route by HTTP path, headers, cookies, or gRPC method.',
              ],
              tradeOffTip:
                'Mention Bounded-Load Consistent Hashing when asked how to protect a single hash ring shard from celebrity/hot-key traffic spikes.',
            }),
          },
        ],
      },
      {
        slug: 'message-queues-event-driven',
        title: '2. Message Queues, Kafka & Event-Driven Architecture',
        category: SystemDesignCategory.HLD,
        description: 'Apache Kafka vs RabbitMQ, idempotency, Dead Letter Queues & Transactional Outbox.',
        order: 2,
        questions: [
          {
            title: 'Pub/Sub vs Point-to-Point Queues (Kafka vs RabbitMQ)',
            difficulty: Difficulty.MEDIUM,
            duration: '25 min',
            order: 1,
            editorial: JSON.stringify({
              tags: ['Apache Kafka', 'RabbitMQ', 'Event-Driven'],
              summary:
                'Message queues decouple producers from consumers, absorb traffic bursts, and enable asynchronous fan-out across microservices.',
              keyPoints: [
                'Kafka is an append-only distributed commit log partitioned by key, supporting replayable streams.',
                'RabbitMQ is a smart AMQP broker with flexible routing exchanges and per-message acknowledgments.',
                'Ordering in Kafka is guaranteed strictly within a single partition.',
              ],
              tradeOffTip:
                'Choose Kafka for high-throughput event streaming and replayability; choose RabbitMQ/SQS for task queues with complex retry routing.',
            }),
          },
        ],
      },
      {
        slug: 'lld-solid-design-patterns',
        title: '3. Low-Level Design (LLD): SOLID & GoF Design Patterns',
        category: SystemDesignCategory.LLD,
        description: 'SOLID principles, Strategy/Factory/Builder patterns & thread-safe machine coding.',
        order: 3,
        questions: [
          {
            title: 'SOLID Principles with Production TypeScript/Java Examples',
            difficulty: Difficulty.EASY,
            duration: '20 min',
            order: 1,
            editorial: JSON.stringify({
              tags: ['SOLID', 'Clean Architecture', 'Dependency Inversion'],
              summary:
                'SOLID principles guide object-oriented module design so systems remain testable, loosely coupled, and resilient to requirement changes.',
              keyPoints: [
                'Single Responsibility (SRP) & Open/Closed (OCP): Classes should have one reason to change.',
                'Liskov Substitution (LSP) & Interface Segregation (ISP): Subtypes must honor base contracts.',
                'Dependency Inversion (DIP): High-level domain policies depend on abstract interfaces.',
              ],
              tradeOffTip:
                'Show how Dependency Inversion lets you swap a real Stripe Gateway with an InMemoryPaymentGateway in millisecond unit tests.',
            }),
          },
        ],
      },
      {
        slug: 'real-world-hld-case-studies',
        title: '4. Real-World HLD Case Studies (URL Shortener, Chat, Judge0)',
        category: SystemDesignCategory.CASE_STUDIES,
        description: 'End-to-end production system blueprints at 100M+ DAU scale.',
        order: 4,
        questions: [
          {
            title: 'Design a Distributed URL Shortener (TinyURL) at 100M DAU',
            difficulty: Difficulty.MEDIUM,
            duration: '35 min',
            order: 1,
            editorial: JSON.stringify({
              tags: ['Base62', 'Snowflake ID', '302 vs 301', '100M DAU'],
              summary:
                'A high-scale URL shortener generates collision-free 7-character Base62 aliases (62^7 = 3.5 trillion URLs) and serves read-heavy redirects with <10ms latency.',
              keyPoints: [
                'Use a distributed 64-bit Snowflake ID generator encoded into Base62.',
                'Return HTTP 302 when click analytics tracking is required, or HTTP 301 + CDN caching for pure offload.',
                'Cache the top 20% hot shortlinks in Redis backed by sharded NoSQL/Postgres storage.',
              ],
              tradeOffTip:
                'Always compute the 7-character Base62 capacity math (62^7 ≈ 3.52T) on the whiteboard before drawing boxes.',
            }),
          },
        ],
      },
    ];

    for (const top of defaults) {
      const upserted = await this.prisma.systemDesignTopic.upsert({
        where: { slug: top.slug },
        create: {
          slug: top.slug,
          title: top.title,
          category: top.category,
          description: top.description,
          order: top.order,
        },
        update: {
          title: top.title,
          category: top.category,
          description: top.description,
          order: top.order,
        },
      });

      const qCount = await this.prisma.systemDesignQuestion.count({ where: { topicId: upserted.id } });
      if (qCount === 0) {
        for (const q of top.questions) {
          await this.prisma.systemDesignQuestion.create({
            data: {
              topicId: upserted.id,
              title: q.title,
              difficulty: q.difficulty,
              duration: q.duration,
              editorial: q.editorial,
              order: q.order,
            },
          });
        }
      }
    }

    return this.prisma.systemDesignTopic.findMany({
      include: { questions: { orderBy: { order: 'asc' } } },
      orderBy: [{ category: 'asc' }, { order: 'asc' }],
    });
  }

  async createSystemDesignTopic(data: {
    slug: string;
    title: string;
    category: SystemDesignCategory;
    description?: string;
    order?: number;
  }) {
    return this.prisma.systemDesignTopic.create({
      data: {
        slug: data.slug,
        title: data.title,
        category: data.category,
        description: data.description,
        order: data.order ?? 0,
      },
    });
  }

  async updateSystemDesignTopic(
    id: string,
    data: {
      title?: string;
      category?: SystemDesignCategory;
      description?: string;
      order?: number;
    },
  ) {
    return this.prisma.systemDesignTopic.update({
      where: { id },
      data,
    });
  }

  async deleteSystemDesignTopic(id: string) {
    return this.prisma.systemDesignTopic.delete({
      where: { id },
    });
  }

  async createSystemDesignQuestion(data: {
    topicId: string;
    title: string;
    difficulty?: Difficulty;
    duration?: string;
    architectureUrl?: string;
    editorial?: string;
    order?: number;
  }) {
    return this.prisma.systemDesignQuestion.create({
      data: {
        topicId: data.topicId,
        title: data.title,
        difficulty: data.difficulty ?? Difficulty.MEDIUM,
        duration: data.duration ?? '30 min',
        architectureUrl: data.architectureUrl,
        editorial: data.editorial,
        order: data.order ?? 0,
      },
    });
  }

  async updateSystemDesignQuestion(
    id: string,
    data: {
      title?: string;
      difficulty?: Difficulty;
      duration?: string;
      architectureUrl?: string;
      editorial?: string;
      order?: number;
    },
  ) {
    return this.prisma.systemDesignQuestion.update({
      where: { id },
      data,
    });
  }

  async deleteSystemDesignQuestion(id: string) {
    return this.prisma.systemDesignQuestion.delete({
      where: { id },
    });
  }

  // ════════════════════════════════════════════════════════════════════════════
  // 3. CORE CS TRACK (DBMS, OS, CN, OOPS)
  // ════════════════════════════════════════════════════════════════════════════

  async ensureCoreSeeded(forceRestore = false) {
    const existingCount = await this.prisma.coreSubject.count();
    if (existingCount > 0 && !forceRestore) {
      return this.findAllCoreSubjects();
    }

    const defaultSubjects: Array<{
      slug: string;
      type: CoreSubjectType;
      title: string;
      description: string;
      icon: string;
      order: number;
      topics: Array<{
        slug: string;
        title: string;
        order: number;
        questions: Array<{
          title: string;
          difficulty: Difficulty;
          explanation: string;
          order: number;
        }>;
      }>;
    }> = [
      {
        slug: 'dbms',
        type: CoreSubjectType.DBMS,
        title: 'DBMS & SQL Engine',
        description: 'Indexing, ACID transactions, MVCC concurrency, normalization & SQL query execution plans.',
        icon: 'Database',
        order: 1,
        topics: [
          {
            slug: 'dbms-acid-indexing-sql',
            title: '1. DBMS & SQL (Indexing, ACID, Normalization & Joins)',
            order: 1,
            questions: [
              {
                title: 'ACID Properties, Isolation Levels & Concurrency Control',
                difficulty: Difficulty.EASY,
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
                  interviewTip:
                    'Always contrast pessimistic locking (SELECT FOR UPDATE) with optimistic concurrency control (version columns) when asked about high-contention rows.',
                }),
              },
              {
                title: 'B-Trees vs B+ Trees Indexing & Query Execution Plans',
                difficulty: Difficulty.MEDIUM,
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
                title: '1NF, 2NF, 3NF & BCNF Database Normalization',
                difficulty: Difficulty.MEDIUM,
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
                title: 'SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK)',
                difficulty: Difficulty.MEDIUM,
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
        slug: 'os',
        type: CoreSubjectType.OS,
        title: 'Operating Systems',
        description: 'Processes, threads, CPU scheduling algorithms, virtual memory paging, TLB & deadlock prevention.',
        icon: 'Cpu',
        order: 2,
        topics: [
          {
            slug: 'os-processes-threads-memory',
            title: '2. Operating Systems (Processes, Threads, Deadlocks & Memory)',
            order: 1,
            questions: [
              {
                title: 'Process vs Thread, Context Switching & PCB',
                difficulty: Difficulty.EASY,
                order: 1,
                explanation: JSON.stringify({
                  readTime: '4 min',
                  tags: ['Processes', 'Threads', 'PCB'],
                  summary:
                    'A Process is an isolated execution instance with its own virtual address space, whereas Threads within a process share heap, code, and file descriptors while maintaining separate stacks and registers.',
                  keyPoints: [
                    'Process Control Block (PCB) stores PID, CPU registers, program counter, page table pointers, and open file descriptors.',
                    'Thread context switching is significantly faster because the MMU page table and TLB cache do not need to be flushed.',
                    'Coroutines / user-space fibers (e.g., Go goroutines) multiplex M user threads onto N kernel threads (M:N scheduler).',
                  ],
                  interviewTip:
                    'Highlight TLB shootdowns and CPU cache pollution as the primary hidden costs of inter-process context switching.',
                }),
              },
              {
                title: 'CPU Scheduling Algorithms (FCFS, SJF, Round Robin, Priority)',
                difficulty: Difficulty.MEDIUM,
                order: 2,
                explanation: JSON.stringify({
                  readTime: '5 min',
                  tags: ['CPU Scheduling', 'Round Robin', 'CFS'],
                  summary:
                    'CPU schedulers balance throughput, turnaround time, and response latency across runnable processes in the ready queue.',
                  keyPoints: [
                    'FCFS suffers from the Convoy Effect; SJF / SRTF minimizes average waiting time but risks starvation of long jobs.',
                    'Round Robin uses a fixed time quantum (e.g., 4–10ms) to guarantee fair response times for interactive tasks.',
                    'Linux Completely Fair Scheduler (CFS) tracks virtual runtime (vruntime) in a Red-Black Tree to pick the task with the smallest CPU time.',
                  ],
                  interviewTip:
                    'Mention Multilevel Feedback Queue (MLFQ) and Priority Aging as the practical way OS kernels prevent starvation.',
                }),
              },
              {
                title: 'Deadlock Conditions, Banker’s Algorithm & Semaphores/Mutex',
                difficulty: Difficulty.HARD,
                order: 3,
                explanation: JSON.stringify({
                  readTime: '7 min',
                  tags: ['Deadlocks', 'Mutex', 'Semaphores'],
                  summary:
                    'A deadlock occurs when threads permanently block each other while holding and waiting for cyclic resource locks.',
                  keyPoints: [
                    '4 Coffman Conditions: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
                    'Breaking Circular Wait by enforcing a strict global lock acquisition ordering is the most practical production prevention strategy.',
                    'A Mutex enforces ownership (only the locking thread can unlock), whereas a Semaphore is a generalized signaling counter.',
                  ],
                  interviewTip:
                    'Be ready to explain Priority Inversion and how Priority Inheritance Protocol resolves it in real-time kernels.',
                }),
              },
              {
                title: 'Virtual Memory, Paging, TLB & Page Replacement (LRU, Optimal)',
                difficulty: Difficulty.MEDIUM,
                order: 4,
                explanation: JSON.stringify({
                  readTime: '6 min',
                  tags: ['Virtual Memory', 'Paging', 'TLB'],
                  summary:
                    'Virtual memory maps per-process logical addresses to physical RAM frames via multi-level page tables cached by the hardware TLB.',
                  keyPoints: [
                    'Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations in fast associative hardware.',
                    'Page fault handling loads missing 4KB/2MB pages from disk swap into physical frames via an OS trap handler.',
                    'LRU page replacement evicts the least recently used page; Clock / Second-Chance approximates LRU using hardware reference bits.',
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
        slug: 'cn',
        type: CoreSubjectType.CN,
        title: 'Computer Networks',
        description: 'OSI & TCP/IP protocol stacks, 3-way handshake, congestion control, DNS resolution, TLS 1.3 & HTTP/3 QUIC.',
        icon: 'Network',
        order: 3,
        topics: [
          {
            slug: 'cn-osi-tcp-http-dns',
            title: '3. Computer Networks (OSI, TCP/IP, HTTP/3, DNS & TLS)',
            order: 1,
            questions: [
              {
                title: 'OSI 7-Layer Model vs TCP/IP Protocol Suite',
                difficulty: Difficulty.EASY,
                order: 1,
                explanation: JSON.stringify({
                  readTime: '4 min',
                  tags: ['OSI Model', 'TCP/IP', 'Encapsulation'],
                  summary:
                    'The 7-layer OSI conceptual model and 4-layer TCP/IP stack standardize network packet encapsulation from physical bitstreams up to application protocols.',
                  keyPoints: [
                    'L7 Application (HTTP, DNS, gRPC), L4 Transport (TCP, UDP, QUIC), L3 Network (IP, ICMP, BGP), L2 Data Link (Ethernet, ARP, MAC).',
                    'Each layer prepends its own header (PDU encapsulation): Application Data -> TCP Segment -> IP Packet -> Ethernet Frame.',
                    'Switches operate at L2 (MAC forwarding tables), Routers at L3 (IP routing tables), and Reverse Proxies / Load Balancers at L4 or L7.',
                  ],
                  interviewTip:
                    'Contrast L4 load balancing (fast NAT/TCP passthrough) with L7 load balancing (TLS termination, path/cookie routing).',
                }),
              },
              {
                title: 'TCP 3-Way Handshake, Flow Control & Congestion Control',
                difficulty: Difficulty.MEDIUM,
                order: 2,
                explanation: JSON.stringify({
                  readTime: '6 min',
                  tags: ['TCP', '3-Way Handshake', 'Congestion Control'],
                  summary:
                    'TCP provides reliable, ordered, byte-stream delivery over unreliable IP networks via sequence numbers, ACKs, sliding windows, and congestion control.',
                  keyPoints: [
                    '3-Way Handshake: SYN (seq=x) -> SYN-ACK (seq=y, ack=x+1) -> ACK (ack=y+1) synchronizes sequence numbers.',
                    'Flow Control uses the receiver’s advertised Window Size (rwnd) to prevent overwhelming the receiver buffer.',
                    'Congestion Control (Slow Start, Congestion Avoidance, Fast Retransmit, BBR/CUBIC) adapts cwnd to network link capacity.',
                  ],
                  interviewTip:
                    'Know why TIME_WAIT lasts 2×MSL on connection teardown: to allow stray duplicate packets to expire in the network.',
                }),
              },
              {
                title: 'What Happens When You Type a URL in the Browser (DNS + TLS + HTTP)',
                difficulty: Difficulty.MEDIUM,
                order: 3,
                explanation: JSON.stringify({
                  readTime: '6 min',
                  tags: ['DNS', 'TLS 1.3', 'HTTP/3'],
                  summary:
                    'End-to-end lifecycle of a web request: browser DNS cache lookup, recursive DNS resolution, TCP + TLS 1.3 handshake (or QUIC 0-RTT), HTTP request, and Critical Rendering Path.',
                  keyPoints: [
                    'DNS resolution checks Browser Cache -> OS hosts/cache -> Local Resolver -> Root -> TLD (.com) -> Authoritative Nameserver.',
                    'TLS 1.3 completes key exchange (ECDHE) and cipher negotiation in a single 1-RTT handshake (or 0-RTT resumption).',
                    'HTTP/3 replaces TCP with QUIC over UDP to eliminate TCP Head-of-Line (HoL) blocking across multiplexed streams.',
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
        slug: 'oops',
        type: CoreSubjectType.OOPS,
        title: 'OOPs & Low-Level CS',
        description: 'Encapsulation, abstraction, polymorphism, virtual method tables (vtable/vptr), SOLID & composition.',
        icon: 'Code2',
        order: 4,
        topics: [
          {
            slug: 'oops-pillars-vtables-solid',
            title: '4. Object-Oriented Programming (Encapsulation, Polymorphism & VTables)',
            order: 1,
            questions: [
              {
                title: '4 Pillars of OOP: Encapsulation, Abstraction, Inheritance, Polymorphism',
                difficulty: Difficulty.EASY,
                order: 1,
                explanation: JSON.stringify({
                  readTime: '4 min',
                  tags: ['Encapsulation', 'Abstraction', 'Polymorphism'],
                  summary:
                    'The four pillars of Object-Oriented Programming organize complex software systems into modular, extensible, and maintainable domain boundaries.',
                  keyPoints: [
                    'Encapsulation bundles state and invariants inside a class while restricting direct external mutation via access modifiers.',
                    'Abstraction exposes high-level behavioral contracts (interfaces) while hiding underlying implementation details.',
                    'Inheritance enables code reuse (IS-A), while Polymorphism allows uniform invocation across distinct concrete subtypes.',
                  ],
                  interviewTip:
                    'Pair every pillar with a concrete production example (e.g., PaymentGateway interface implemented by StripeAdapter and RazorpayAdapter).',
                }),
              },
              {
                title: 'Compile-Time vs Run-Time Polymorphism & Virtual Tables (vtable)',
                difficulty: Difficulty.MEDIUM,
                order: 2,
                explanation: JSON.stringify({
                  readTime: '5 min',
                  tags: ['vtable', 'vptr', 'Dynamic Dispatch'],
                  summary:
                    'Run-time polymorphism (method overriding) is implemented by compilers using a per-class Virtual Method Table (vtable) and a hidden per-object pointer (vptr).',
                  keyPoints: [
                    'Compile-time polymorphism resolves overloaded functions and templates statically during compilation with zero runtime overhead.',
                    'Every class with virtual methods owns a static vtable array of function pointers; each instance carries an 8-byte vptr.',
                    'Virtual destructors are mandatory in C++ base classes to prevent memory leaks when deleting derived objects via base pointers.',
                  ],
                  interviewTip:
                    'Mention that virtual calls prevent compiler inlining and can cause CPU branch predictor misses in tight loops.',
                }),
              },
              {
                title: 'Abstract Classes vs Interfaces & Composition over Inheritance',
                difficulty: Difficulty.EASY,
                order: 3,
                explanation: JSON.stringify({
                  readTime: '5 min',
                  tags: ['Interfaces', 'Composition', 'SOLID'],
                  summary:
                    'Favoring object composition (HAS-A) over deep class inheritance (IS-A) prevents fragile base class coupling and enables runtime behavior swapping.',
                  keyPoints: [
                    'Abstract classes can hold shared mutable state and constructors; interfaces define pure behavioral contracts (multiple implementation allowed).',
                    'Deep inheritance hierarchies violate encapsulation when subclass behavior breaks after base class changes.',
                    'Composition + Dependency Injection powers the Strategy and Decorator patterns for clean, testable architecture.',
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

    for (const subj of defaultSubjects) {
      const upsertedSubj = await this.prisma.coreSubject.upsert({
        where: { type: subj.type },
        update: {
          title: subj.title,
          description: subj.description,
          icon: subj.icon,
          order: subj.order,
        },
        create: {
          slug: subj.slug,
          type: subj.type,
          title: subj.title,
          description: subj.description,
          icon: subj.icon,
          order: subj.order,
        },
      });

      for (const top of subj.topics) {
        const existingTopic = await this.prisma.coreTopic.findUnique({
          where: { slug: top.slug },
          include: { questions: true },
        });

        if (!existingTopic) {
          await this.prisma.coreTopic.create({
            data: {
              subjectId: upsertedSubj.id,
              slug: top.slug,
              title: top.title,
              order: top.order,
              questions: {
                create: top.questions,
              },
            },
          });
        }
      }
    }

    return this.findAllCoreSubjects();
  }

  private async findAllCoreSubjects() {
    const rawList = await this.prisma.coreSubject.findMany({
      include: {
        topics: {
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { order: 'asc' },
    });
    return rawList.map((s) => hydrateSubjectForResponse(s));
  }

  async getCoreSubjects() {
    const count = await this.prisma.coreSubject.count();
    if (count === 0) {
      return this.ensureCoreSeeded(false);
    }
    return this.findAllCoreSubjects();
  }

  async createCoreSubject(data: {
    slug: string;
    type: CoreSubjectType;
    title: string;
    subtitle?: string;
    description?: string;
    icon?: string;
    order?: number;
    status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
    tags?: string[];
    customFields?: any[];
  }) {
    const existing = await this.prisma.coreSubject.findUnique({
      where: { type: data.type },
    });
    const prevMeta = parseSubjectMeta(existing?.description).meta;
    const encodedDesc = serializeSubjectMeta(data.description || '', {
      ...prevMeta,
      subtitle: data.subtitle ?? prevMeta.subtitle,
      status: data.status ?? prevMeta.status ?? 'PUBLISHED',
      tags: data.tags ?? prevMeta.tags,
      customFields: data.customFields ?? prevMeta.customFields,
    });

    const saved = await this.prisma.coreSubject.upsert({
      where: { type: data.type },
      update: {
        slug: data.slug,
        title: data.title,
        description: encodedDesc,
        icon: data.icon ?? 'Database',
        order: data.order ?? 0,
      },
      create: {
        slug: data.slug,
        type: data.type,
        title: data.title,
        description: encodedDesc,
        icon: data.icon ?? 'Database',
        order: data.order ?? 0,
      },
      include: {
        topics: { include: { questions: true } },
      },
    });
    return hydrateSubjectForResponse(saved);
  }

  async updateCoreSubject(
    id: string,
    data: {
      slug?: string;
      title?: string;
      subtitle?: string;
      description?: string;
      icon?: string;
      order?: number;
      status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
      tags?: string[];
      customFields?: any[];
    },
  ) {
    const existing = await this.prisma.coreSubject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Core CS Subject not found');

    const { cleanDescription: prevClean, meta: prevMeta } = parseSubjectMeta(existing.description);
    const nextClean =
      data.description !== undefined
        ? parseSubjectMeta(data.description).cleanDescription
        : prevClean;

    const nextDesc = serializeSubjectMeta(nextClean, {
      ...prevMeta,
      ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.tags !== undefined ? { tags: data.tags } : {}),
      ...(data.customFields !== undefined ? { customFields: data.customFields } : {}),
    });

    const updated = await this.prisma.coreSubject.update({
      where: { id },
      data: {
        ...(data.slug ? { slug: data.slug } : {}),
        ...(data.title ? { title: data.title } : {}),
        description: nextDesc,
        ...(data.icon ? { icon: data.icon } : {}),
        ...(data.order !== undefined ? { order: data.order } : {}),
      },
      include: {
        topics: { include: { questions: { orderBy: { order: 'asc' } } }, orderBy: { order: 'asc' } },
      },
    });
    return hydrateSubjectForResponse(updated);
  }

  async deleteCoreSubject(id: string) {
    return this.prisma.coreSubject.delete({
      where: { id },
    });
  }

  private async saveTopicMetaInSubject(
    subjectId: string,
    topicSlug: string,
    metaPatch: BackendTopicMetadata,
    oldSlug?: string,
  ) {
    const subj = await this.prisma.coreSubject.findUnique({ where: { id: subjectId } });
    if (!subj) return;
    const { cleanDescription, meta } = parseSubjectMeta(subj.description);
    const topicMeta = { ...(meta.topicMeta || {}) };
    const existingTm =
      (oldSlug ? topicMeta[oldSlug] : undefined) || topicMeta[topicSlug] || {};
    if (oldSlug && oldSlug !== topicSlug) {
      delete topicMeta[oldSlug];
    }
    topicMeta[topicSlug] = {
      ...existingTm,
      ...(metaPatch.description !== undefined ? { description: metaPatch.description } : {}),
      ...(metaPatch.estimatedDuration !== undefined
        ? { estimatedDuration: metaPatch.estimatedDuration }
        : {}),
      ...(metaPatch.difficulty !== undefined ? { difficulty: metaPatch.difficulty } : {}),
      ...(metaPatch.status !== undefined ? { status: metaPatch.status } : {}),
      ...(metaPatch.tags !== undefined ? { tags: metaPatch.tags } : {}),
      ...(metaPatch.prerequisites !== undefined ? { prerequisites: metaPatch.prerequisites } : {}),
      ...(metaPatch.learningOutcomes !== undefined
        ? { learningOutcomes: metaPatch.learningOutcomes }
        : {}),
      ...(metaPatch.customFields !== undefined ? { customFields: metaPatch.customFields } : {}),
    };

    const nextDesc = serializeSubjectMeta(cleanDescription, { ...meta, topicMeta });
    await this.prisma.coreSubject.update({
      where: { id: subjectId },
      data: { description: nextDesc },
    });
  }

  async createCoreTopic(data: {
    subjectId: string;
    slug: string;
    title: string;
    order?: number;
    description?: string;
    estimatedDuration?: string;
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
    status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
    tags?: string[];
    prerequisites?: string[];
    learningOutcomes?: string[];
    customFields?: any[];
  }) {
    const created = await this.prisma.coreTopic.create({
      data: {
        subjectId: data.subjectId,
        slug: data.slug,
        title: data.title,
        order: data.order ?? 0,
      },
      include: {
        questions: true,
      },
    });

    await this.saveTopicMetaInSubject(data.subjectId, created.slug, {
      description: data.description,
      estimatedDuration: data.estimatedDuration,
      difficulty: data.difficulty,
      status: data.status,
      tags: data.tags,
      prerequisites: data.prerequisites,
      learningOutcomes: data.learningOutcomes,
      customFields: data.customFields,
    });

    return {
      ...created,
      description: data.description || '',
      estimatedDuration: data.estimatedDuration || '30 min',
      difficulty: data.difficulty || 'MIXED',
      status: data.status || 'PUBLISHED',
      tags: data.tags || [],
      prerequisites: data.prerequisites || [],
      learningOutcomes: data.learningOutcomes || [],
      customFields: data.customFields || [],
    };
  }

  async updateCoreTopic(
    id: string,
    data: {
      title?: string;
      slug?: string;
      subjectId?: string;
      order?: number;
      description?: string;
      estimatedDuration?: string;
      difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
      status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
      tags?: string[];
      prerequisites?: string[];
      learningOutcomes?: string[];
      customFields?: any[];
    },
  ) {
    const existing = await this.prisma.coreTopic.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Core CS Topic not found');

    const updated = await this.prisma.coreTopic.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.subjectId !== undefined ? { subjectId: data.subjectId } : {}),
        ...(data.order !== undefined ? { order: data.order } : {}),
      },
      include: {
        questions: {
          orderBy: { order: 'asc' },
        },
      },
    });

    await this.saveTopicMetaInSubject(
      updated.subjectId,
      updated.slug,
      {
        description: data.description,
        estimatedDuration: data.estimatedDuration,
        difficulty: data.difficulty,
        status: data.status,
        tags: data.tags,
        prerequisites: data.prerequisites,
        learningOutcomes: data.learningOutcomes,
        customFields: data.customFields,
      },
      existing.slug,
    );

    return {
      ...updated,
      description: data.description ?? '',
      estimatedDuration: data.estimatedDuration ?? '30 min',
      difficulty: data.difficulty ?? 'MIXED',
      status: data.status ?? 'PUBLISHED',
      tags: data.tags ?? [],
      prerequisites: data.prerequisites ?? [],
      learningOutcomes: data.learningOutcomes ?? [],
      customFields: data.customFields ?? [],
    };
  }

  async deleteCoreTopic(id: string) {
    return this.prisma.coreTopic.delete({
      where: { id },
    });
  }

  async createCoreQuestion(data: {
    topicId: string;
    title: string;
    difficulty?: Difficulty;
    explanation?: string;
    order?: number;
  }) {
    return this.prisma.coreQuestion.create({
      data: {
        topicId: data.topicId,
        title: data.title,
        difficulty: data.difficulty ?? Difficulty.EASY,
        explanation: data.explanation,
        order: data.order ?? 0,
      },
    });
  }

  async updateCoreQuestion(
    id: string,
    data: {
      topicId?: string;
      title?: string;
      difficulty?: Difficulty;
      explanation?: string;
      order?: number;
    },
  ) {
    return this.prisma.coreQuestion.update({
      where: { id },
      data,
    });
  }

  async deleteCoreQuestion(id: string) {
    return this.prisma.coreQuestion.delete({
      where: { id },
    });
  }

  async parseCoreDocument(payload: {
    fileName: string;
    mimeType?: string;
    base64Content: string;
  }) {
    if (!payload?.base64Content) {
      throw new BadRequestException('Missing base64Content for document parsing');
    }
    const buf = Buffer.from(payload.base64Content, 'base64');
    const lower = (payload.fileName || '').toLowerCase();

    let extractedText = '';
    let sourceFormat: 'JSON' | 'DOCX' | 'DOC' | 'PDF' | 'MARKDOWN' | 'TEXT' = 'TEXT';

    if (lower.endsWith('.json')) {
      extractedText = buf.toString('utf8');
      sourceFormat = 'JSON';
    } else if (lower.endsWith('.docx')) {
      extractedText = extractDocxBufferServer(buf);
      sourceFormat = 'DOCX';
    } else if (lower.endsWith('.doc') || lower.endsWith('.rtf')) {
      extractedText = extractLegacyDocBufferServer(buf);
      sourceFormat = 'DOC';
    } else if (lower.endsWith('.pdf')) {
      extractedText = extractPdfBufferServer(buf);
      sourceFormat = 'PDF';
    } else if (lower.endsWith('.md')) {
      extractedText = buf.toString('utf8');
      sourceFormat = 'MARKDOWN';
    } else {
      extractedText = buf.toString('utf8');
      sourceFormat = 'TEXT';
    }

    return {
      fileName: payload.fileName,
      sourceFormat,
      extractedText,
      characterCount: extractedText.length,
    };
  }

  async bulkImportCoreItems(
    items: Array<{
      subjectType: CoreSubjectType;
      subjectTitle?: string;
      topicId?: string;
      topicSlug: string;
      topicTitle: string;
      topicDescription?: string;
      existingQuestionId?: string;
      title: string;
      difficulty: Difficulty;
      explanation: string;
      order?: number;
    }>,
    duplicateMode: 'update' | 'skip' | 'create_copy' = 'update',
  ) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('No Core CS items provided for bulk import');
    }

    const defaultMetaByType: Record<
      CoreSubjectType,
      { slug: string; title: string; icon: string; order: number }
    > = {
      DBMS: { slug: 'dbms', title: 'DBMS & SQL Engine', icon: 'Database', order: 1 },
      OS: { slug: 'os', title: 'Operating Systems', icon: 'Cpu', order: 2 },
      CN: { slug: 'cn', title: 'Computer Networks', icon: 'Network', order: 3 },
      OOPS: { slug: 'oops', title: 'OOPs & Low-Level CS', icon: 'Code2', order: 4 },
    };

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let createdTopicsCount = 0;

    for (let i = 0; i < items.length; i++) {
      const row = items[i]!;
      const subjType = row.subjectType || CoreSubjectType.DBMS;
      const subjDefaults = defaultMetaByType[subjType];

      // 1. Resolve or upsert Subject
      let subject = await this.prisma.coreSubject.findUnique({
        where: { type: subjType },
      });
      if (!subject) {
        subject = await this.prisma.coreSubject.create({
          data: {
            slug: subjDefaults.slug,
            type: subjType,
            title: row.subjectTitle || subjDefaults.title,
            icon: subjDefaults.icon,
            order: subjDefaults.order,
          },
        });
      }

      // 2. Resolve or create Syllabus Topic
      let topic = row.topicId
        ? await this.prisma.coreTopic.findUnique({ where: { id: row.topicId } })
        : null;

      const cleanTopicSlug = (
        row.topicSlug ||
        row.topicTitle ||
        `${subjDefaults.slug}-module`
      )
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      if (!topic) {
        topic = await this.prisma.coreTopic.findUnique({ where: { slug: cleanTopicSlug } });
      }
      if (!topic) {
        topic = await this.prisma.coreTopic.findFirst({
          where: {
            subjectId: subject.id,
            title: { equals: row.topicTitle, mode: 'insensitive' },
          },
        });
      }
      if (!topic) {
        const topicCount = await this.prisma.coreTopic.count({
          where: { subjectId: subject.id },
        });
        topic = await this.prisma.coreTopic.create({
          data: {
            subjectId: subject.id,
            slug: `${cleanTopicSlug}-${Date.now().toString().slice(-4)}`,
            title: row.topicTitle || `${subject.title} Module`,
            order: topicCount + 1,
          },
        });
        createdTopicsCount++;
        if (row.topicDescription) {
          await this.saveTopicMetaInSubject(subject.id, topic.slug, {
            description: row.topicDescription,
          });
        }
      }

      // 3. Check duplicate or existingQuestionId
      const existingById = row.existingQuestionId
        ? await this.prisma.coreQuestion.findUnique({ where: { id: row.existingQuestionId } })
        : null;
      const existingByTitle = !existingById
        ? await this.prisma.coreQuestion.findFirst({
            where: {
              topicId: topic.id,
              title: { equals: row.title, mode: 'insensitive' },
            },
          })
        : null;

      const targetExisting = existingById || existingByTitle;

      if (targetExisting) {
        if (duplicateMode === 'skip' && !existingById) {
          skippedCount++;
          continue;
        }
        if (duplicateMode === 'update' || existingById) {
          await this.prisma.coreQuestion.update({
            where: { id: targetExisting.id },
            data: {
              topicId: topic.id,
              title: row.title,
              difficulty: row.difficulty || Difficulty.MEDIUM,
              explanation: row.explanation,
              ...(row.order !== undefined ? { order: row.order } : {}),
            },
          });
          updatedCount++;
          continue;
        }
      }

      const existingCountInTopic = await this.prisma.coreQuestion.count({
        where: { topicId: topic.id },
      });
      await this.prisma.coreQuestion.create({
        data: {
          topicId: topic.id,
          title:
            targetExisting && duplicateMode === 'create_copy'
              ? `${row.title} (Copy)`
              : row.title,
          difficulty: row.difficulty || Difficulty.MEDIUM,
          explanation: row.explanation,
          order: row.order ?? existingCountInTopic + 1,
        },
      });
      importedCount++;
    }

    const subjects = await this.findAllCoreSubjects();
    return {
      importedCount,
      updatedCount,
      skippedCount,
      createdTopicsCount,
      totalProcessed: items.length,
      subjects,
    };
  }

  async reorderCoreStructure(payload: {
    topics?: Array<{ id: string; subjectId?: string; order?: number; title?: string; slug?: string }>;
    questions?: Array<{
      id: string;
      topicId?: string;
      order?: number;
      difficulty?: Difficulty;
      title?: string;
      explanation?: string;
    }>;
  }) {
    if (Array.isArray(payload.topics)) {
      for (const t of payload.topics) {
        if (!t?.id) continue;
        await this.prisma.coreTopic
          .update({
            where: { id: t.id },
            data: {
              ...(t.subjectId ? { subjectId: t.subjectId } : {}),
              ...(t.order !== undefined ? { order: t.order } : {}),
              ...(t.title ? { title: t.title } : {}),
              ...(t.slug ? { slug: t.slug } : {}),
            },
          })
          .catch(() => null);
      }
    }

    if (Array.isArray(payload.questions)) {
      for (const q of payload.questions) {
        if (!q?.id) continue;
        await this.prisma.coreQuestion
          .update({
            where: { id: q.id },
            data: {
              ...(q.topicId ? { topicId: q.topicId } : {}),
              ...(q.order !== undefined ? { order: q.order } : {}),
              ...(q.difficulty ? { difficulty: q.difficulty } : {}),
              ...(q.title ? { title: q.title } : {}),
              ...(q.explanation !== undefined ? { explanation: q.explanation } : {}),
            },
          })
          .catch(() => null);
      }
    }

    return this.findAllCoreSubjects();
  }
}

