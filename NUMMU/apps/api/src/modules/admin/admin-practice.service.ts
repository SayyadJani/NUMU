import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Difficulty,
  SystemDesignCategory,
  CoreSubjectType,
  ContentStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminPracticeService {
  constructor(private readonly prisma: PrismaService) {}

  // ════════════════════════════════════════════════════════════════════════════
  // 1. DEVELOPMENT TRACKS & CAPSTONE PROJECTS
  // ════════════════════════════════════════════════════════════════════════════

  async getDevTracks() {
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

  async deleteDevModule(id: string) {
    return this.prisma.devModule.delete({
      where: { id },
    });
  }

  // ════════════════════════════════════════════════════════════════════════════
  // 2. SYSTEM DESIGN TRACK
  // ════════════════════════════════════════════════════════════════════════════

  async getSystemDesignTopics() {
    return this.prisma.systemDesignTopic.findMany({
      include: {
        questions: {
          orderBy: { order: 'asc' },
        },
      },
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

  private findAllCoreSubjects() {
    return this.prisma.coreSubject.findMany({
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
    description?: string;
    icon?: string;
    order?: number;
  }) {
    return this.prisma.coreSubject.upsert({
      where: { type: data.type },
      update: {
        slug: data.slug,
        title: data.title,
        description: data.description,
        icon: data.icon ?? 'Database',
        order: data.order ?? 0,
      },
      create: {
        slug: data.slug,
        type: data.type,
        title: data.title,
        description: data.description,
        icon: data.icon ?? 'Database',
        order: data.order ?? 0,
      },
    });
  }

  async updateCoreSubject(
    id: string,
    data: {
      title?: string;
      description?: string;
      icon?: string;
      order?: number;
    },
  ) {
    return this.prisma.coreSubject.update({
      where: { id },
      data,
    });
  }

  async deleteCoreSubject(id: string) {
    return this.prisma.coreSubject.delete({
      where: { id },
    });
  }

  async createCoreTopic(data: {
    subjectId: string;
    slug: string;
    title: string;
    order?: number;
  }) {
    return this.prisma.coreTopic.create({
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
  }

  async updateCoreTopic(
    id: string,
    data: {
      title?: string;
      slug?: string;
      subjectId?: string;
      order?: number;
    },
  ) {
    return this.prisma.coreTopic.update({
      where: { id },
      data,
      include: {
        questions: {
          orderBy: { order: 'asc' },
        },
      },
    });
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
}

