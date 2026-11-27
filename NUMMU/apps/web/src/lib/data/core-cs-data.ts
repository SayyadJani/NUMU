/**
 * Core CS Curriculum, W3Schools-Style Tutorial & 5-Question Mastery Quiz Data Layer
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides structured subjects, syllabus topics, W3Schools-style step-by-step
 * explanations, code/SQL/diagram examples, and 5-question topic mastery quizzes
 * (default pass threshold: 4/5 correct = 80%) for `/dashboard/core` and `/dashboard/core/[slug]`.
 */

export type CoreSubjectSlug = 'dbms' | 'os' | 'cn' | 'oops';

export interface CoreCodeExample {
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

export interface CoreCustomFieldItem {
  id: string;
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'list' | 'code' | 'key_value' | 'url' | string;
  value: string;
  language?: string;
}

export interface CoreContentSectionItem {
  id: string;
  type: 'explanation' | 'code' | 'key_points' | 'comparison_table' | 'callout' | 'custom_field';
  title: string;
  content?: string;
  paragraphs?: string[];
  items?: string[];
  language?: string;
  code?: string;
  output?: string;
  headers?: string[];
  rows?: string[][];
  calloutVariant?: 'interview_tip' | 'note' | 'warning' | 'complexity';
  fieldKey?: string;
  customFieldType?: string;
}

export interface CoreQuizMcq {
  id: string;
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
}

export interface CoreQuestion {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  completed: boolean;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' | undefined;
  xpReward?: number | undefined;
  prerequisites?: string[] | undefined;
  readTime: string;
  tags: string[];
  summary: string;
  detailedExplanation?: string[] | undefined;
  keyPoints: string[];
  codeExample: CoreCodeExample;
  codeExamples?: CoreCodeExample[] | undefined;
  comparisonTables?: CoreComparisonTable[] | undefined;
  customFields?: CoreCustomFieldItem[] | undefined;
  contentSections?: CoreContentSectionItem[] | undefined;
  interviewTip: string;
  passThreshold: number; // Default 4 (out of 5 questions = 80%)
  passPercentage: number; // Default 80
  quizQuestions: CoreQuizMcq[];
  explanation?: string | undefined;
}

export interface CoreTopic {
  id: string;
  subjectId?: string;
  slug: string;
  name: string;
  description?: string | undefined;
  estimatedDuration?: string | undefined;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' | undefined;
  tags?: string[] | undefined;
  customFields?: CoreCustomFieldItem[] | undefined;
  subject: CoreSubjectSlug;
  subjectLabel: string;
  order?: number;
  questions: CoreQuestion[];
}

export const SUBJECT_LABELS: Record<CoreSubjectSlug, string> = {
  dbms: 'DBMS & SQL Engine',
  os: 'Operating Systems',
  cn: 'Computer Networks',
  oops: 'OOPs & Low-Level CS',
};

export const DIFF_CLS: Record<string, string> = {
  Easy: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Medium: 'text-amber-700 bg-amber-50 border-amber-200',
  Hard: 'text-red-600 bg-red-50 border-red-200',
};

export const CORE_STORAGE_KEY = 'numu_core_cs_topics_v2';

type EnrichmentPreset = Omit<CoreQuestion, 'id' | 'title' | 'difficulty' | 'completed'>;

export const QUESTION_ENRICHMENT: Record<string, EnrichmentPreset> = {
  c1: {
    readTime: '5 min',
    tags: ['ACID', 'MVCC', 'Transactions'],
    summary:
      'ACID guarantees reliable database transactions through Atomicity (all-or-nothing), Consistency (valid state transitions), Isolation (concurrent execution safety), and Durability (WAL persistence).',
    detailedExplanation: [
      'A database transaction is a single logical unit of work that reads and modifies data. To ensure data integrity even during power failures or concurrent access by thousands of users, relational engines enforce the four ACID properties.',
      'Modern databases like PostgreSQL and MySQL (InnoDB) implement Isolation using MVCC (Multi-Version Concurrency Control), where each transaction sees a consistent snapshot of the database at a specific point in time so readers never block writers.',
    ],
    keyPoints: [
      'Atomicity: Powered by Undo Logs — if any statement fails, the entire transaction rolls back.',
      'Consistency: Enforces primary keys, foreign keys, CHECK constraints, and user-defined triggers.',
      'Isolation Levels: Read Uncommitted -> Read Committed -> Repeatable Read -> Serializable.',
      'Durability: Powered by Write-Ahead Logging (WAL) flushed to disk (fsync) before commit returns.',
    ],
    codeExample: {
      title: 'SQL Example: Atomic Bank Transfer with Repeatable Read Isolation',
      language: 'sql',
      code: `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;

-- 1. Lock & debit sender account atomically
UPDATE accounts
SET balance = balance - 500.00
WHERE account_id = 101 AND balance >= 500.00;

-- 2. Credit receiver account
UPDATE accounts
SET balance = balance + 500.00
WHERE account_id = 202;

-- 3. Persist to Write-Ahead Log (WAL)
COMMIT;`,
      output: `COMMIT
-- Both updates succeed atomically, or both roll back on error.`,
    },
    interviewTip:
      'Always contrast pessimistic locking (SELECT FOR UPDATE) with optimistic concurrency control (version columns) when asked about high-contention rows.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c1-q1',
        question: 'Which internal database log is primarily responsible for guaranteeing Durability in ACID?',
        options: [
          'Undo Log',
          'Write-Ahead Log (WAL) / Redo Log',
          'Slow Query Log',
          'Binary Replication Filter',
        ],
        correctIndex: 1,
        explanation: 'Write-Ahead Logging (WAL / Redo Log) flushes committed changes to disk before returning success, ensuring Durability across crashes.',
      },
      {
        id: 'c1-q2',
        question: 'Which phenomenon is prevented by Read Committed isolation but allowed in Read Uncommitted?',
        options: ['Dirty Reads', 'Non-Repeatable Reads', 'Phantom Reads', 'Write Skew'],
        correctIndex: 0,
        explanation: 'Read Committed ensures a transaction only reads data committed by other transactions, eliminating Dirty Reads.',
      },
      {
        id: 'c1-q3',
        question: 'How does MVCC (Multi-Version Concurrency Control) improve database concurrency?',
        options: [
          'It locks the entire table on every SELECT query',
          'Readers access consistent row snapshots so readers do not block writers',
          'It disables transaction rollbacks',
          'It stores all tables in CPU L1 cache only',
        ],
        correctIndex: 1,
        explanation: 'MVCC maintains multiple row versions with transaction IDs so readers view a point-in-time snapshot without blocking concurrent writers.',
      },
      {
        id: 'c1-q4',
        question: 'Which ACID property guarantees that either all operations in a transaction succeed or none take effect?',
        options: ['Consistency', 'Isolation', 'Atomicity', 'Durability'],
        correctIndex: 2,
        explanation: 'Atomicity treats a transaction as an indivisible all-or-nothing unit, rolling back partial changes via Undo Logs on failure.',
      },
      {
        id: 'c1-q5',
        question: 'Which SQL isolation level is the strictest and prevents Dirty, Non-Repeatable, and Phantom reads?',
        options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
        correctIndex: 3,
        explanation: 'Serializable is the highest isolation level, guaranteeing that concurrent transactions produce the same result as some serial execution.',
      },
    ],
  },
  c2: {
    readTime: '6 min',
    tags: ['B+ Tree', 'Indexing', 'EXPLAIN'],
    summary:
      'B+ Trees store all row data pointers exclusively in leaf nodes linked via doubly-linked pointers, enabling O(log N) point lookups and fast sequential range scans on disk pages.',
    detailedExplanation: [
      'Unlike binary search trees which have a fan-out of 2 and cause many random disk seeks, a B+ Tree packs hundreds of keys into a single 16KB database page. A 3-level B+ Tree with fan-out 500 can index over 125 million rows requiring only 3 disk page reads!',
      'In a B+ Tree, internal nodes hold only routing keys (no row payloads), while leaf nodes hold all actual data pointers and are linked sequentially (`leaf_1 <-> leaf_2 <-> leaf_3`), making `BETWEEN` and `ORDER BY` range queries blazingly fast.',
    ],
    keyPoints: [
      'Internal B+ Tree nodes store only routing keys, maximizing fan-out (100–500 children per 16KB page).',
      'Clustered Index defines physical row order on disk (InnoDB PRIMARY KEY); secondary indexes store primary key pointers.',
      'Composite indexes follow the Leftmost Prefix Rule: INDEX(a, b, c) accelerates (a), (a, b), and (a, b, c).',
      'Covering Index includes all queried columns so the database answers from the index without a table lookup.',
    ],
    codeExample: {
      title: 'SQL Example: Composite Covering Index & EXPLAIN ANALYZE',
      language: 'sql',
      code: `-- Create a composite covering index following Leftmost Prefix Rule
CREATE INDEX idx_orders_user_status_created
ON orders (user_id, status) INCLUDE (total_amount, created_at);

-- Inspect query execution plan (Index-Only Scan)
EXPLAIN ANALYZE
SELECT total_amount, created_at
FROM orders
WHERE user_id = 'usr_9821' AND status = 'PAID';`,
      output: `Index Only Scan using idx_orders_user_status_created on orders
  Index Cond: ((user_id = 'usr_9821') AND (status = 'PAID'))
  Heap Fetches: 0   Execution Time: 0.084 ms`,
    },
    interviewTip:
      'Mention covering indexes (INCLUDE columns) that satisfy queries directly from the index without a heap/table lookup.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c2-q1',
        question: 'Why do relational databases prefer B+ Trees over standard B-Trees for disk-based indexes?',
        options: [
          'B+ Trees use O(N) linear scan for point lookups',
          'B+ Tree internal nodes omit row data (higher fan-out) and leaf nodes are linked for fast range scans',
          'B+ Trees only work in RAM',
          'B-Trees cannot store integer keys',
        ],
        correctIndex: 1,
        explanation: 'Omitting row payloads from internal nodes maximizes fan-out (shallower tree), and linked leaf nodes allow sequential range scans.',
      },
      {
        id: 'c2-q2',
        question: 'Given a composite index INDEX(user_id, status, created_at), which WHERE clause CANNOT use the index efficiently?',
        options: [
          'WHERE user_id = 10',
          'WHERE user_id = 10 AND status = "PAID"',
          'WHERE status = "PAID" AND created_at > NOW() (without user_id)',
          'WHERE user_id = 10 AND status = "PAID" AND created_at > NOW()',
        ],
        correctIndex: 2,
        explanation: 'Composite B+ Tree indexes follow the Leftmost Prefix Rule—queries that omit the leading column (user_id) cannot traverse the index tree.',
      },
      {
        id: 'c2-q3',
        question: 'What is a Covering Index in SQL query optimization?',
        options: [
          'An index that encrypts all columns',
          'An index containing all columns needed by a query, enabling an Index-Only Scan without fetching table heap pages',
          'An index created automatically on foreign keys only',
          'An index that spans multiple databases',
        ],
        correctIndex: 1,
        explanation: 'A covering index includes every column referenced in SELECT/WHERE, eliminating random I/O lookups back to the primary table heap.',
      },
      {
        id: 'c2-q4',
        question: 'In MySQL InnoDB, what does a Secondary (Non-Clustered) Index leaf node store as its pointer?',
        options: [
          'The raw disk sector cylinder address',
          'The Primary Key value of the row',
          'A copy of the entire database table',
          'The hash of the table name',
        ],
        correctIndex: 1,
        explanation: 'InnoDB secondary index leaves store the Primary Key value, which is then used to look up the full row in the Clustered Index.',
      },
      {
        id: 'c2-q5',
        question: 'What is the time complexity of a point lookup in a balanced B+ Tree with N keys?',
        options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
        correctIndex: 1,
        explanation: 'A balanced B+ Tree with branching factor B and N keys has height O(log_B N), performing point lookups in logarithmic time.',
      },
    ],
  },
  c3: {
    readTime: '5 min',
    tags: ['Normalization', 'BCNF', 'Schema Design'],
    summary:
      'Normalization eliminates update, insertion, and deletion anomalies by decomposing functional dependencies across relational tables.',
    detailedExplanation: [
      'When redundant data is duplicated across rows in a single wide table, updating a single attribute (such as a department location) requires updating hundreds of rows—risking inconsistent data (Update Anomaly).',
      'Normalization systematically decomposes tables using functional dependencies (X -> Y) through 1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF).',
    ],
    keyPoints: [
      '1NF: Every column holds atomic, indivisible values (no comma-separated lists).',
      '2NF: 1NF + No partial dependency (no non-prime attribute depends on only part of a composite primary key).',
      '3NF: 2NF + No transitive dependency (no non-prime attribute depends on another non-prime attribute).',
      'BCNF: Stronger 3NF — for every non-trivial dependency X -> Y, X must be a superkey.',
    ],
    codeExample: {
      title: 'SQL Example: Decomposing a 2NF Table into 3NF / BCNF',
      language: 'sql',
      code: `-- BEFORE (Violates 3NF: emp_id -> dept_id -> dept_location)
-- Employees(emp_id, name, dept_id, dept_location)

-- AFTER (3NF / BCNF Decomposition):
CREATE TABLE departments (
  dept_id INT PRIMARY KEY,
  dept_name VARCHAR(80) NOT NULL,
  dept_location VARCHAR(80) NOT NULL
);

CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  dept_id INT REFERENCES departments(dept_id)
);`,
      output: `-- Zero transitive redundancy: updating a department's location updates 1 row.`,
    },
    interviewTip:
      'Explain when to intentionally denormalize in production: read-heavy OLAP workloads or avoiding expensive multi-table joins at scale.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c3-q1',
        question: 'What is required for a relational table to satisfy First Normal Form (1NF)?',
        options: [
          'Every column must contain atomic, indivisible values with no repeating groups',
          'It must have at least 5 foreign keys',
          'It must have no primary key',
          'All columns must be stored as JSON strings',
        ],
        correctIndex: 0,
        explanation: '1NF requires atomic column values—no multi-valued or comma-separated lists inside a single cell.',
      },
      {
        id: 'c3-q2',
        question: 'Second Normal Form (2NF) specifically eliminates which type of functional dependency?',
        options: [
          'Multi-valued dependency',
          'Partial dependency of a non-prime attribute on part of a composite candidate key',
          'Foreign key constraints',
          'Unique key constraints',
        ],
        correctIndex: 1,
        explanation: '2NF requires 1NF plus every non-prime attribute being fully functionally dependent on the entire composite candidate key.',
      },
      {
        id: 'c3-q3',
        question: 'If Table(emp_id, dept_id, dept_location) has emp_id -> dept_id and dept_id -> dept_location, which normal form is violated?',
        options: ['1NF', '2NF', '3NF (Transitive Dependency)', 'None'],
        correctIndex: 2,
        explanation: 'Because non-key attribute dept_location depends on another non-key attribute dept_id (transitive dependency), 3NF is violated.',
      },
      {
        id: 'c3-q4',
        question: 'What is the strict condition required by Boyce-Codd Normal Form (BCNF)?',
        options: [
          'Every table must have only 2 columns',
          'For every non-trivial functional dependency X -> Y, X must be a superkey',
          'No table can use foreign keys',
          'Every attribute must be an integer',
        ],
        correctIndex: 1,
        explanation: 'BCNF requires that the determinant X of every non-trivial functional dependency X -> Y is a superkey.',
      },
      {
        id: 'c3-q5',
        question: 'When is intentional Denormalization appropriate in production system design?',
        options: [
          'When you want to slow down read queries',
          'In read-heavy analytical/reporting workloads to avoid expensive multi-table joins',
          'When disk storage is completely full',
          'Never under any circumstances',
        ],
        correctIndex: 1,
        explanation: 'Denormalization trades controlled write redundancy for faster read performance by eliminating costly multi-table joins.',
      },
    ],
  },
  c4: {
    readTime: '4 min',
    tags: ['SQL', 'Window Functions', 'Analytics'],
    summary:
      'Window functions compute aggregates or rankings across a sliding partition of rows (OVER PARTITION BY ... ORDER BY ...) without collapsing rows like GROUP BY.',
    detailedExplanation: [
      'Standard `GROUP BY` collapses all rows in a group into a single summary row. In contrast, SQL Window Functions (`OVER (...)`) retain every individual row while computing running totals, moving averages, or rankings across a logical window of rows.',
    ],
    keyPoints: [
      'ROW_NUMBER() assigns unique sequential integers (1, 2, 3, 4) even on ties.',
      'RANK() leaves gaps after ties (1, 2, 2, 4); DENSE_RANK() preserves contiguous ranks without gaps (1, 2, 2, 3).',
      'LEAD(col, 1) and LAG(col, 1) access subsequent or preceding rows within the same partition without a self-join.',
    ],
    codeExample: {
      title: 'SQL Example: Top 3 Highest Paid Engineers per Department',
      language: 'sql',
      code: `WITH ranked_salaries AS (
  SELECT
    emp_name,
    department,
    salary,
    DENSE_RANK() OVER (
      PARTITION BY department
      ORDER BY salary DESC
    ) AS salary_rank
  FROM employees
)
SELECT emp_name, department, salary, salary_rank
FROM ranked_salaries
WHERE salary_rank <= 3;`,
      output: `emp_name  | department  | salary | salary_rank
----------+-------------+--------+------------
Aarav     | Engineering | 185000 | 1
Elena     | Engineering | 172000 | 2
Rohan     | Engineering | 172000 | 2`,
    },
    interviewTip:
      'Top-N-per-group queries (e.g., top 3 earners per department) should always be written with DENSE_RANK() inside a CTE.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c4-q1',
        question: 'If four salaries are [100, 90, 90, 80], what ranks does DENSE_RANK() produce?',
        options: ['1, 2, 3, 4', '1, 2, 2, 4', '1, 2, 2, 3', '1, 1, 2, 3'],
        correctIndex: 2,
        explanation: 'DENSE_RANK() assigns the same rank to ties (2, 2) and does not skip the next rank number (3).',
      },
      {
        id: 'c4-q2',
        question: 'If four salaries are [100, 90, 90, 80], what ranks does RANK() produce?',
        options: ['1, 2, 2, 4', '1, 2, 2, 3', '1, 2, 3, 4', '1, 3, 3, 4'],
        correctIndex: 0,
        explanation: 'RANK() assigns 2 to both tied rows and skips rank 3, assigning 4 to the next row.',
      },
      {
        id: 'c4-q3',
        question: 'How does a Window Function (OVER ...) differ from a standard GROUP BY clause?',
        options: [
          'Window functions delete duplicate rows',
          'Window functions compute values across a partition while preserving individual rows without collapsing them',
          'Window functions cannot use ORDER BY',
          'GROUP BY is only allowed on text columns',
        ],
        correctIndex: 1,
        explanation: 'Unlike GROUP BY which collapses rows into one row per group, OVER(...) preserves every row in the result set.',
      },
      {
        id: 'c4-q4',
        question: 'Which SQL window function lets you compare a row with the previous row (e.g., month-over-month revenue delta) without a self-join?',
        options: ['NTILE()', 'LAG()', 'FIRST_VALUE()', 'COUNT()'],
        correctIndex: 1,
        explanation: 'LAG(column, offset) accesses data from a previous row in the ordered partition without requiring a table self-join.',
      },
      {
        id: 'c4-q5',
        question: 'Why must a window function like DENSE_RANK() be wrapped in a CTE or subquery before filtering by rank <= 3?',
        options: [
          'Because SQL evaluates WHERE before SELECT window functions are computed',
          'Because WHERE only accepts string values',
          'Because DENSE_RANK() only works inside views',
          'Because ORDER BY runs before FROM',
        ],
        correctIndex: 0,
        explanation: 'In SQL logical query processing, WHERE runs before SELECT window functions are evaluated, so filtering on a window alias requires a CTE/subquery.',
      },
    ],
  },
  c5: {
    readTime: '4 min',
    tags: ['Processes', 'Threads', 'PCB'],
    summary:
      'A Process is an isolated execution instance with its own virtual address space, whereas Threads within a process share heap, code, and file descriptors while maintaining separate stacks and registers.',
    detailedExplanation: [
      'When the OS launches a program, it creates a Process with a dedicated virtual memory space (Text, Data, BSS, Heap, Stack) tracked by a Process Control Block (PCB).',
      'Threads are lightweight execution units inside a process. Because threads share the same virtual address space and page tables, switching between threads in the same process avoids flushing the CPU Translation Lookaside Buffer (TLB).',
    ],
    keyPoints: [
      'Process Control Block (PCB) stores PID, CPU registers, program counter, page table pointers, and open file descriptors.',
      'Threads share Code, Data, Heap, and Open Files, but each thread has its own Stack, Registers, and Program Counter.',
      'Thread context switching is 5x–10x faster than process switching because the MMU page table and TLB cache stay warm.',
    ],
    codeExample: {
      title: 'Memory Layout Comparison: Process vs Multi-Threaded Process',
      language: 'text',
      code: `+-------------------------------------------------------+
| SHARED ACROSS ALL THREADS IN PROCESS                  |
|  [ Code / Text ]   [ Global Data ]   [ Shared Heap ]  |
|  [ Open File Descriptors ]           [ Page Tables ]  |
+-----------------+-----------------+-------------------+
| Thread 1 (TID1) | Thread 2 (TID2) | Thread 3 (TID3)   |
| - Private Stack | - Private Stack | - Private Stack   |
| - CPU Registers | - CPU Registers | - CPU Registers   |
| - Program Cntr  | - Program Cntr  | - Program Cntr    |
+-----------------+-----------------+-------------------+`,
      output: `Context Switch inside same Process -> Keep CR3 Page Table Register & TLB intact!`,
    },
    interviewTip:
      'Highlight TLB shootdowns and CPU cache pollution as the primary hidden costs of inter-process context switching.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c5-q1',
        question: 'Which memory segment is PRIVATE to each individual thread rather than shared across the process?',
        options: ['Heap Memory', 'Global / Static Variables', 'Stack & CPU Registers', 'Code / Text Segment'],
        correctIndex: 2,
        explanation: 'Every thread maintains its own call Stack, CPU Registers, and Program Counter, while sharing Heap, Code, and Global Data.',
      },
      {
        id: 'c5-q2',
        question: 'Why is a context switch between two threads in the same process faster than switching between two processes?',
        options: [
          'Threads do not use the CPU',
          'The virtual memory address space (page table & TLB cache) does not need to be switched or flushed',
          'Threads never save CPU registers',
          'Processes cannot run on multi-core CPUs',
        ],
        correctIndex: 1,
        explanation: 'Threads in the same process share the same page table (CR3 register), so the hardware TLB remains valid across the switch.',
      },
      {
        id: 'c5-q3',
        question: 'Which kernel data structure stores a process’s PID, register state, page table pointers, and open file descriptors?',
        options: [
          'Inode Table',
          'Process Control Block (PCB) / task_struct',
          'Translation Lookaside Buffer (TLB)',
          'Interrupt Vector Table',
        ],
        correctIndex: 1,
        explanation: 'The Process Control Block (PCB, or task_struct in Linux) holds all execution and resource metadata for a process.',
      },
      {
        id: 'c5-q4',
        question: 'What happens if one thread in a process triggers an unhandled segmentation fault (SIGSEGV)?',
        options: [
          'Only that thread restarts automatically',
          'The entire process (including all its threads) terminates because they share the address space',
          'The OS converts the thread into a separate process',
          'Nothing happens',
        ],
        correctIndex: 1,
        explanation: 'Because all threads share the same process address space, an unhandled memory violation terminates the entire process.',
      },
      {
        id: 'c5-q5',
        question: 'Which system call in Unix/Linux creates a new child process by duplicating the calling process?',
        options: ['execve()', 'fork()', 'waitpid()', 'chmod()'],
        correctIndex: 1,
        explanation: 'fork() creates a new child process using Copy-on-Write (CoW) pages of the parent address space.',
      },
    ],
  },
  c6: {
    readTime: '5 min',
    tags: ['CPU Scheduling', 'Round Robin', 'CFS'],
    summary:
      'CPU schedulers balance throughput, turnaround time, and response latency across runnable processes in the ready queue.',
    detailedExplanation: [
      'An OS CPU scheduler decides which runnable thread in the ready queue gets CPU execution time next. Key metrics are Turnaround Time (`Completion - Arrival`), Waiting Time (`Turnaround - Burst`), and Response Time (`First CPU run - Arrival`).',
      'Linux uses the Completely Fair Scheduler (CFS), which tracks each task’s virtual runtime (`vruntime`) in a self-balancing Red-Black Tree and always schedules the leftmost node (minimum `vruntime`) in O(1) cached time.',
    ],
    keyPoints: [
      'FCFS suffers from the Convoy Effect; SJF / SRTF minimizes average waiting time but risks starvation of long jobs.',
      'Round Robin uses a fixed time quantum (e.g., 4–10ms) to guarantee fair response times for interactive tasks.',
      'Linux CFS stores tasks in a Red-Black Tree ordered by vruntime (weighted CPU time consumed).',
    ],
    codeExample: {
      title: 'C / Kernel Concept: Scheduling Metrics & Linux CFS Red-Black Tree',
      language: 'c',
      code: `// Turnaround & Waiting Time Formulas:
// Turnaround Time (TAT) = Completion Time (CT) - Arrival Time (AT)
// Waiting Time (WT)     = Turnaround Time (TAT) - Burst Time (BT)

struct sched_entity {
    struct rb_node run_node;      // Node in CFS Red-Black Tree
    unsigned long  vruntime;      // Weighted virtual runtime in ns
    unsigned long  exec_start;
};
// CFS picks rb_first_cached(cfs_rq) -> task with smallest vruntime`,
      output: `O(log N) insertion into Red-Black Tree, O(1) pick-next-task via leftmost cache pointer.`,
    },
    interviewTip:
      'Mention Multilevel Feedback Queue (MLFQ) and Priority Aging as the practical way OS kernels prevent starvation.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c6-q1',
        question: 'Which CPU scheduling algorithm is provably optimal for minimizing average waiting time?',
        options: [
          'First-Come, First-Served (FCFS)',
          'Shortest Remaining Time First (SRTF / Preemptive SJF)',
          'Round Robin with huge quantum',
          'Random Scheduling',
        ],
        correctIndex: 1,
        explanation: 'Shortest Job First / Shortest Remaining Time First always runs the shortest burst first, minimizing average waiting time.',
      },
      {
        id: 'c6-q2',
        question: 'What happens in Round Robin scheduling if the time quantum (q) is set extremely small (near context-switch time)?',
        options: [
          'Throughput reaches 100%',
          'CPU wastes most of its time in context-switching overhead',
          'It degenerates into FCFS',
          'Deadlocks occur immediately',
        ],
        correctIndex: 1,
        explanation: 'An overly small time quantum triggers constant interrupts and context switches, destroying CPU throughput.',
      },
      {
        id: 'c6-q3',
        question: 'What data structure does the Linux Completely Fair Scheduler (CFS) use to order runnable tasks by vruntime?',
        options: ['Hash Table', 'Red-Black Tree', 'Doubly Linked List', 'B+ Tree on Disk'],
        correctIndex: 1,
        explanation: 'Linux CFS uses a self-balancing Red-Black Tree keyed by vruntime, caching the leftmost node for O(1) next-task selection.',
      },
      {
        id: 'c6-q4',
        question: 'How is Turnaround Time (TAT) calculated for a process?',
        options: [
          'Completion Time - Arrival Time',
          'Burst Time - Arrival Time',
          'Waiting Time - Burst Time',
          'Arrival Time + Waiting Time',
        ],
        correctIndex: 0,
        explanation: 'Turnaround Time measures total elapsed time from submission to completion: Completion Time - Arrival Time.',
      },
      {
        id: 'c6-q5',
        question: 'Which technique prevents low-priority processes from suffering indefinite starvation in priority scheduling?',
        options: ['Convoy Effect', 'Priority Aging (gradually boosting priority over waiting time)', 'Spinlocking', 'Thrashing'],
        correctIndex: 1,
        explanation: 'Aging gradually increases the priority of processes that wait in the ready queue for a long time, preventing starvation.',
      },
    ],
  },
  c7: {
    readTime: '7 min',
    tags: ['Deadlocks', 'Mutex', 'Semaphores'],
    summary:
      'A deadlock occurs when threads permanently block each other while holding and waiting for cyclic resource locks.',
    detailedExplanation: [
      'A deadlock happens ONLY when all four Coffman conditions hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
      'In production systems, the most effective deadlock prevention technique is eliminating Circular Wait by enforcing a strict global lock ordering (e.g., always acquire `lock(min(idA, idB))` before `lock(max(idA, idB))`).',
    ],
    keyPoints: [
      '4 Coffman Conditions: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
      'Breaking Circular Wait via strict global lock acquisition ordering prevents deadlocks with zero runtime graph overhead.',
      'A Mutex enforces ownership (only the locking thread can unlock), whereas a Semaphore is a signaling counter.',
    ],
    codeExample: {
      title: 'C++ Example: Preventing Deadlock via Global Lock Ordering',
      language: 'cpp',
      code: `#include <mutex>

struct Account {
    int id;
    double balance;
    std::mutex mtx;
};

void safeTransfer(Account& from, Account& to, double amount) {
    if (&from == &to) return;
    // Enforce strict global lock ordering by account ID (breaks Circular Wait)
    Account& first  = (from.id < to.id) ? from : to;
    Account& second = (from.id < to.id) ? to : from;

    std::lock_guard<std::mutex> lockA(first.mtx);
    std::lock_guard<std::mutex> lockB(second.mtx);

    from.balance -= amount;
    to.balance   += amount;
}`,
      output: `Thread 1 (transfer 10->20) and Thread 2 (transfer 20->10) both lock Account 10 first -> Zero Deadlock!`,
    },
    interviewTip:
      'Be ready to explain Priority Inversion and how Priority Inheritance Protocol resolves it in real-time kernels.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c7-q1',
        question: 'Which of the following is NOT one of the four necessary Coffman conditions for a deadlock?',
        options: ['Mutual Exclusion', 'Hold and Wait', 'Circular Wait', 'Preemptive Time Slicing'],
        correctIndex: 3,
        explanation: 'The 4 Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
      },
      {
        id: 'c7-q2',
        question: 'What is the most practical way to prevent deadlocks when acquiring multiple mutex locks in production code?',
        options: [
          'Enforce a strict global lock acquisition ordering (breaking Circular Wait)',
          'Use sleep(1000) before every lock',
          'Disable multi-threading',
          'Ignore lock return values',
        ],
        correctIndex: 0,
        explanation: 'Acquiring locks in a consistent global order (e.g., sorted by resource ID) makes a cycle in the wait-for graph impossible.',
      },
      {
        id: 'c7-q3',
        question: 'How does a Mutex differ from a Binary Semaphore?',
        options: [
          'A Mutex has strict thread ownership (only the thread that locked it may unlock it), whereas a Semaphore is a signaling counter',
          'A Semaphore can only be used in SQL databases',
          'A Mutex allows 10 threads into the critical section simultaneously',
          'There is no difference',
        ],
        correctIndex: 0,
        explanation: 'A Mutex tracks owner thread identity (and supports priority inheritance), while a Semaphore can be signaled by any thread.',
      },
      {
        id: 'c7-q4',
        question: 'What does Dijkstra’s Banker’s Algorithm check before granting a resource allocation request?',
        options: [
          'Whether the system remains in a Safe State (an execution sequence exists where all processes can finish)',
          'Whether the disk has 1TB free',
          'Whether the process has root privileges',
          'Whether the CPU temperature is low',
        ],
        correctIndex: 0,
        explanation: 'Banker’s Algorithm performs deadlock avoidance by verifying that granting the request leaves the system in a Safe State.',
      },
      {
        id: 'c7-q5',
        question: 'How do real-time operating systems solve the Priority Inversion problem on a mutex?',
        options: [
          'By deleting the high-priority thread',
          'Priority Inheritance Protocol (temporarily boosting the lock-holding low-priority thread to the waiting thread’s priority)',
          'By rebooting the kernel',
          'By disabling interrupts permanently',
        ],
        correctIndex: 1,
        explanation: 'Priority Inheritance temporarily raises the priority of the low-priority lock owner so medium-priority tasks cannot preempt it.',
      },
    ],
  },
  c8: {
    readTime: '6 min',
    tags: ['Virtual Memory', 'Paging', 'TLB'],
    summary:
      'Virtual memory maps per-process logical addresses to physical RAM frames via multi-level page tables cached by the hardware TLB.',
    detailedExplanation: [
      'Virtual memory gives every process the illusion of a private, contiguous 64-bit address space. The CPU Memory Management Unit (MMU) splits a virtual address into a Virtual Page Number (VPN) and a 12-bit Page Offset (for 4KB pages).',
      'Because walking a 4-level page table in RAM takes 4 memory accesses, the CPU caches hot VPN-to-Physical-Frame mappings in the hardware Translation Lookaside Buffer (TLB).',
    ],
    keyPoints: [
      'Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations in fast associative hardware.',
      'Page fault handling loads missing 4KB/2MB pages from disk swap into physical frames via an OS trap handler.',
      'LRU page replacement evicts the least recently used page; Clock / Second-Chance approximates LRU using hardware reference bits.',
    ],
    codeExample: {
      title: 'Effective Memory Access Time (EAT) with Hardware TLB',
      language: 'text',
      code: `Virtual Address (48-bit x86_64):
+---------+---------+---------+---------+----------------+
| PML4(9) | PDPT(9) |  PD(9)  |  PT(9)  | Offset (12bit) |
+---------+---------+---------+---------+----------------+

Effective Access Time (EAT) Formula:
  TLB Hit Time = 1 ns,  RAM Access = 100 ns,  TLB Hit Ratio (α) = 99%
  EAT = 0.99 × (1 + 100) + 0.01 × (1 + 400) = 104.01 ns`,
      output: `99% TLB hit rate reduces 4-level page walk overhead from 500ns down to 104ns.`,
    },
    interviewTip:
      'Explain Thrashing (when working set exceeds physical RAM) and how the OS uses working-set tracking to suspend processes.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c8-q1',
        question: 'What is the primary purpose of the hardware Translation Lookaside Buffer (TLB)?',
        options: [
          'To store disk files permanently',
          'To cache recent Virtual Page Number to Physical Frame Number translations and avoid multi-level page table walks',
          'To encrypt network packets',
          'To schedule disk I/O requests',
        ],
        correctIndex: 1,
        explanation: 'The TLB is a fast hardware cache in the MMU that stores recent virtual-to-physical page translations.',
      },
      {
        id: 'c8-q2',
        question: 'If a system uses 4KB (2^12 bytes) pages, how many bits of the virtual address are used for the Page Offset?',
        options: ['8 bits', '10 bits', '12 bits', '16 bits'],
        correctIndex: 2,
        explanation: 'Since 4KB = 4096 = 2^12 bytes, addressing any byte inside a page requires 12 offset bits.',
      },
      {
        id: 'c8-q3',
        question: 'Why do modern 64-bit operating systems use Multi-Level (Hierarchical) Page Tables instead of a single flat array?',
        options: [
          'A single flat page table for a 48-bit address space would require gigabytes of contiguous RAM per process',
          'Multi-level page tables never use RAM',
          'Flat page tables cannot address more than 64KB',
          'Multi-level tables eliminate the need for a CPU',
        ],
        correctIndex: 0,
        explanation: 'Hierarchical page tables only allocate page-table leaves for virtual memory regions actually in use, saving massive RAM.',
      },
      {
        id: 'c8-q4',
        question: 'Which page replacement algorithm is immune to Belady’s Anomaly (where adding more frames increases page faults)?',
        options: [
          'FIFO (First-In, First-Out)',
          'LRU (Least Recently Used) & Optimal (Stack-based algorithms)',
          'Random Eviction',
          'None',
        ],
        correctIndex: 1,
        explanation: 'FIFO suffers from Belady’s Anomaly, whereas stack algorithms like LRU and Optimal never incur more faults when given more frames.',
      },
      {
        id: 'c8-q5',
        question: 'What is "Thrashing" in an operating system virtual memory manager?',
        options: [
          'When CPU clock speed doubles',
          'When processes spend more time paging (swapping pages in and out of disk) than executing instructions',
          'When the TLB hit ratio reaches 100%',
          'When disk defragmentation completes',
        ],
        correctIndex: 1,
        explanation: 'Thrashing occurs when the combined working set of active processes exceeds physical RAM, causing continuous page faults.',
      },
    ],
  },
  c9: {
    readTime: '4 min',
    tags: ['OSI Model', 'TCP/IP', 'Encapsulation'],
    summary:
      'The 7-layer OSI conceptual model and 4-layer TCP/IP stack standardize network packet encapsulation from physical bitstreams up to application protocols.',
    detailedExplanation: [
      'Networking stacks separate concerns into layers so applications can send HTTP/gRPC messages without knowing whether the underlying physical link is Wi-Fi, Fiber Ethernet, or 5G.',
      'As data travels down the sender stack, each layer prepends its own control header (Encapsulation): Data -> Segment (L4) -> Packet (L3) -> Frame (L2) -> Bits (L1).',
    ],
    keyPoints: [
      'L7 Application (HTTP, DNS, gRPC), L4 Transport (TCP, UDP, QUIC), L3 Network (IP, ICMP, BGP), L2 Data Link (Ethernet, ARP, MAC).',
      'Each layer prepends its own header (PDU encapsulation): Application Data -> TCP Segment -> IP Packet -> Ethernet Frame.',
      'Switches operate at L2 (MAC forwarding tables), Routers at L3 (IP routing tables), and Reverse Proxies / Load Balancers at L4 or L7.',
    ],
    codeExample: {
      title: 'Packet Encapsulation Across the TCP/IP & OSI Stack',
      language: 'text',
      code: `[L7 Application]  |               HTTP / JSON Payload               |
[L4 Transport]    | TCP Hdr (Ports, Seq) |      HTTP Payload        |  -> Segment
[L3 Network]      | IP Hdr (Src/Dst IP) | TCP Hdr |   HTTP Payload  |  -> Packet
[L2 Data Link]    | MAC Hdr | IP Hdr | TCP Hdr | HTTP Payload | FCS |  -> Frame`,
      output: `L2 Hop-by-Hop: Source/Dest MAC changes at each Router; Source/Dest IP stays constant end-to-end (unless NAT).`,
    },
    interviewTip:
      'Contrast L4 load balancing (fast NAT/TCP passthrough) with L7 load balancing (TLS termination, path/cookie routing).',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c9-q1',
        question: 'At which OSI layer do TCP and UDP operate, and what is their Protocol Data Unit (PDU) called?',
        options: [
          'Layer 2 (Data Link) — Frame',
          'Layer 3 (Network) — Packet',
          'Layer 4 (Transport) — Segment / Datagram',
          'Layer 7 (Application) — Message',
        ],
        correctIndex: 2,
        explanation: 'TCP and UDP operate at Layer 4 (Transport Layer), encapsulating application payloads into Segments (TCP) or Datagrams (UDP).',
      },
      {
        id: 'c9-q2',
        question: 'When an IP packet traverses multiple routers across the Internet, what happens to its L2 MAC addresses vs L3 IP addresses?',
        options: [
          'Both MAC and IP addresses never change',
          'Source/Destination MAC addresses change at every L3 router hop, while end-to-end IP addresses stay constant (barring NAT)',
          'IP addresses change at every L2 switch',
          'Routers strip the TCP header',
        ],
        correctIndex: 1,
        explanation: 'L2 Ethernet frames are local to each link, so every router rewrites the L2 MAC header for the next hop while preserving the L3 IP packet.',
      },
      {
        id: 'c9-q3',
        question: 'Which protocol resolves a known IPv4 address into a local Layer 2 hardware MAC address on a subnet?',
        options: ['DNS', 'ARP (Address Resolution Protocol)', 'BGP', 'DHCP'],
        correctIndex: 1,
        explanation: 'ARP broadcasts an ARP Request on the local L2 LAN to discover the MAC address corresponding to a target IPv4 address.',
      },
      {
        id: 'c9-q4',
        question: 'What is the key capability of an L7 Application Load Balancer compared to an L4 Transport Load Balancer?',
        options: [
          'L7 can terminate TLS and route based on HTTP URL paths, host headers, and cookies',
          'L7 operates without reading IP packets',
          'L4 can modify JSON response bodies',
          'L7 only works on coaxial cables',
        ],
        correctIndex: 0,
        explanation: 'An L7 load balancer understands HTTP/gRPC semantics, allowing content-based routing (/api vs /static), header inspection, and TLS termination.',
      },
      {
        id: 'c9-q5',
        question: 'Which OSI layer is responsible for logical IP addressing and inter-network routing (e.g., OSPF, BGP)?',
        options: ['Layer 1 (Physical)', 'Layer 2 (Data Link)', 'Layer 3 (Network)', 'Layer 5 (Session)'],
        correctIndex: 2,
        explanation: 'Layer 3 (Network Layer) handles IP addressing, subnetting, and packet routing across autonomous networks.',
      },
    ],
  },
  c10: {
    readTime: '6 min',
    tags: ['TCP', '3-Way Handshake', 'Congestion Control'],
    summary:
      'TCP provides reliable, ordered, byte-stream delivery over unreliable IP networks via sequence numbers, ACKs, sliding windows, and congestion control.',
    detailedExplanation: [
      'Before sending application data, TCP establishes a full-duplex connection using a 3-Way Handshake (`SYN` -> `SYN-ACK` -> `ACK`) to synchronize Initial Sequence Numbers (ISNs) and advertise receive window sizes.',
      'During data transfer, TCP prevents overwhelming the receiver via Flow Control (`rwnd`) and prevents saturating network routers via Congestion Control (`cwnd`: Slow Start, Congestion Avoidance, Fast Recovery).',
    ],
    keyPoints: [
      '3-Way Handshake: SYN (seq=x) -> SYN-ACK (seq=y, ack=x+1) -> ACK (ack=y+1) synchronizes sequence numbers.',
      'Flow Control uses the receiver’s advertised Window Size (rwnd) to prevent overwhelming the receiver buffer.',
      'Congestion Control (Slow Start, Congestion Avoidance, Fast Retransmit, BBR/CUBIC) adapts cwnd to network link capacity.',
    ],
    codeExample: {
      title: 'TCP 3-Way Handshake & Sender Window Math',
      language: 'text',
      code: `Client (SYN_SENT)                       Server (LISTEN -> SYN_RCVD)
   | -------- SYN (seq = 1000) --------------------> |
   | <------- SYN-ACK (seq = 5000, ack = 1001) ----- |
   | -------- ACK (seq = 1001, ack = 5001) --------> |  (ESTABLISHED)

Effective Send Window = min(rwnd [Flow Control], cwnd [Congestion Control])`,
      output: `Connection established in 1 RTT; data can piggyback on the 3rd ACK or via TCP Fast Open.`,
    },
    interviewTip:
      'Know why TIME_WAIT lasts 2×MSL on connection teardown: to allow stray duplicate packets to expire in the network.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c10-q1',
        question: 'If a client sends SYN with seq=400 and the server replies with SYN-ACK (seq=900), what is the acknowledgment number (ack) in the server’s SYN-ACK?',
        options: ['400', '401', '900', '901'],
        correctIndex: 1,
        explanation: 'The SYN flag consumes 1 logical sequence number, so the server acknowledges receipt by setting ack = client_seq + 1 = 401.',
      },
      {
        id: 'c10-q2',
        question: 'What is the difference between TCP Flow Control (rwnd) and TCP Congestion Control (cwnd)?',
        options: [
          'Flow control protects the receiver’s buffer from overflow; Congestion control protects the network links/routers from overload',
          'Flow control is used by UDP only',
          'Congestion control is set fixed at 64KB forever',
          'They are two names for the exact same header field',
        ],
        correctIndex: 0,
        explanation: 'Flow control uses the receiver-advertised rwnd, while congestion control dynamically estimates network capacity via cwnd.',
      },
      {
        id: 'c10-q3',
        question: 'How many duplicate ACKs trigger TCP Fast Retransmit before the retransmission timer expires?',
        options: ['1 duplicate ACK', '3 duplicate ACKs', '10 duplicate ACKs', '50 duplicate ACKs'],
        correctIndex: 1,
        explanation: 'Receiving 3 duplicate ACKs signals that a segment was lost while subsequent segments arrived, triggering Fast Retransmit immediately.',
      },
      {
        id: 'c10-q4',
        question: 'Why does the active closer of a TCP connection enter the TIME_WAIT state for 2 × MSL?',
        options: [
          'To recharge the NIC battery',
          'To ensure the final ACK reaches the peer (retransmitting if needed) and allow old duplicate packets from the connection to expire',
          'To block DNS lookups',
          'To wait for user keyboard input',
        ],
        correctIndex: 1,
        explanation: 'TIME_WAIT reliably completes full-duplex teardown if the final ACK drops and prevents stray segments from corrupting a new connection on the same 4-tuple.',
      },
      {
        id: 'c10-q5',
        question: 'How does the Congestion Window (cwnd) grow during the TCP Slow Start phase?',
        options: [
          'Linearly by 1 byte per hour',
          'Exponentially (doubling every RTT as ACKs arrive) until ssthresh is reached',
          'It decreases by half every RTT',
          'It stays constant at 1 MSS',
        ],
        correctIndex: 1,
        explanation: 'In Slow Start, cwnd increases by 1 MSS for each ACK received, effectively doubling every Round-Trip Time (RTT) up to ssthresh.',
      },
    ],
  },
  c11: {
    readTime: '6 min',
    tags: ['DNS', 'TLS 1.3', 'HTTP/3'],
    summary:
      'End-to-end lifecycle of a web request: browser DNS cache lookup, recursive DNS resolution, TCP + TLS 1.3 handshake (or QUIC 0-RTT), HTTP request, and Critical Rendering Path.',
    detailedExplanation: [
      'This is one of the most frequently asked systems interview questions because it connects DNS, OS networking, TLS cryptography, HTTP protocol semantics, load balancers, and browser rendering engines.',
    ],
    keyPoints: [
      'DNS resolution checks Browser Cache -> OS hosts/cache -> Local Resolver -> Root (.) -> TLD (.com) -> Authoritative NS.',
      'TLS 1.3 completes key exchange (ECDHE) and cipher negotiation in a single 1-RTT handshake (or 0-RTT resumption).',
      'HTTP/3 replaces TCP with QUIC over UDP to eliminate TCP Head-of-Line (HoL) blocking across multiplexed streams.',
    ],
    codeExample: {
      title: 'End-to-End Request Timeline: DNS -> TCP -> TLS 1.3 -> HTTP/2',
      language: 'text',
      code: `1. DNS Lookup      : app.numu.edu -> 104.21.44.12 (Cached via TTL or Recursive UDP/53)
2. TCP Handshake   : SYN -> SYN-ACK -> ACK (1 RTT to Anycast Edge CDN / Load Balancer)
3. TLS 1.3 Key Exch: ClientHello (KeyShare) -> ServerHello + Cert + Finished (1 RTT)
4. HTTP Request    : GET /dashboard HTTP/2 -> Edge WAF -> API Gateway -> Next.js SSR
5. Browser Render  : HTML -> DOM + CSSOM -> Render Tree -> Layout -> Paint -> Composite`,
      output: `Total Cold Connect: 2 RTTs (TCP + TLS 1.3) or 1 RTT with HTTP/3 QUIC!`,
    },
    interviewTip:
      'Structure your answer chronologically by network layer so the interviewer sees both breadth and deep systems mastery.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c11-q1',
        question: 'In what order does a recursive DNS resolver query the global DNS hierarchy on a cold cache miss for "api.numu.edu"?',
        options: [
          'Authoritative NS -> TLD -> Root',
          'Root Nameserver (.) -> TLD Nameserver (.edu) -> Authoritative Nameserver (numu.edu)',
          'DHCP Server -> ARP Table -> BGP Router',
          'Browser LocalStorage -> IndexedDB',
        ],
        correctIndex: 1,
        explanation: 'Iterative resolution walks down the DNS tree: Root (.) directs to the TLD (.edu), which directs to the domain’s Authoritative Nameserver.',
      },
      {
        id: 'c11-q2',
        question: 'How many network Round-Trip Times (RTTs) does a full TLS 1.3 handshake require (after TCP connection)?',
        options: ['1 RTT (down from 2 RTTs in TLS 1.2)', '4 RTTs', '10 RTTs', 'It does not use encryption'],
        correctIndex: 0,
        explanation: 'TLS 1.3 sends the client’s ECDHE key share in the initial ClientHello, completing the cryptographic handshake in 1 RTT.',
      },
      {
        id: 'c11-q3',
        question: 'Why does HTTP/3 run over QUIC (UDP) instead of TCP?',
        options: [
          'To disable TLS security',
          'To eliminate transport-layer TCP Head-of-Line (HoL) blocking so one lost packet only stalls its own stream',
          'Because UDP packets have unlimited size',
          'Because TCP cannot carry HTML',
        ],
        correctIndex: 1,
        explanation: 'In HTTP/2 over TCP, a single lost TCP packet stalls all multiplexed streams. QUIC handles per-stream reliability independently over UDP.',
      },
      {
        id: 'c11-q4',
        question: 'Which DNS record type maps a domain name to an IPv6 address?',
        options: ['A Record', 'AAAA Record', 'CNAME Record', 'MX Record'],
        correctIndex: 1,
        explanation: 'An A record maps a hostname to a 32-bit IPv4 address, whereas an AAAA record maps to a 128-bit IPv6 address.',
      },
      {
        id: 'c11-q5',
        question: 'In the browser Critical Rendering Path, what is combined to construct the Render Tree?',
        options: [
          'DOM (Document Object Model) + CSSOM (CSS Object Model)',
          'Raw TCP packets + DNS records',
          'LocalStorage + Cookies',
          'Service Workers + WebSockets',
        ],
        correctIndex: 0,
        explanation: 'The browser parses HTML into the DOM and CSS into the CSSOM, then merges visible nodes into the Render Tree for Layout and Paint.',
      },
    ],
  },
  c12: {
    readTime: '4 min',
    tags: ['Encapsulation', 'Abstraction', 'Polymorphism'],
    summary:
      'The four pillars of Object-Oriented Programming organize complex software systems into modular, extensible, and maintainable domain boundaries.',
    detailedExplanation: [
      'Object-Oriented Programming models software around domain objects that encapsulate state and expose well-defined behavioral contracts. Mastering the distinction between Abstraction (design-time interface design) and Encapsulation (implementation-time information hiding) is key for interviews.',
    ],
    keyPoints: [
      'Encapsulation bundles state and invariants inside a class while restricting direct external mutation via access modifiers.',
      'Abstraction exposes high-level behavioral contracts (interfaces) while hiding underlying implementation details.',
      'Inheritance enables code reuse (IS-A), while Polymorphism allows uniform invocation across distinct concrete subtypes.',
    ],
    codeExample: {
      title: 'TypeScript Example: Abstraction, Encapsulation & Polymorphism',
      language: 'typescript',
      code: `// Abstraction: Pure behavioral contract
interface PaymentGateway {
  charge(amountCents: number): Promise<{ txId: string; ok: boolean }>;
}

// Encapsulation + Polymorphism
class StripeGateway implements PaymentGateway {
  readonly #apiKey: string; // Private encapsulated secret

  constructor(apiKey: string) {
    this.#apiKey = apiKey;
  }

  async charge(amountCents: number) {
    return { txId: \`stripe_\${Date.now()}\`, ok: amountCents > 0 };
  }
}`,
      output: `Callers depend only on PaymentGateway interface, never on Stripe internals.`,
    },
    interviewTip:
      'Pair every pillar with a concrete production example (e.g., PaymentGateway interface implemented by StripeAdapter and RazorpayAdapter).',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c12-q1',
        question: 'What is the core difference between Abstraction and Encapsulation in OOP?',
        options: [
          'Abstraction focuses on WHAT an object does (interface design); Encapsulation focuses on HOW state is hidden and protected internally',
          'Abstraction is only available in Python',
          'Encapsulation means making all fields public',
          'They are identical syntax keywords',
        ],
        correctIndex: 0,
        explanation: 'Abstraction hides complexity via clean interfaces (design level), while Encapsulation hides internal data representation behind access modifiers.',
      },
      {
        id: 'c12-q2',
        question: 'Which OOP pillar allows a single function accepting a `PaymentGateway` interface to work seamlessly with `StripeGateway`, `PayPalGateway`, or `MockGateway`?',
        options: ['Polymorphism', 'Global Variables', 'Static Compilation', 'Pointer Arithmetic'],
        correctIndex: 0,
        explanation: 'Polymorphism ("many forms") allows code to program against a shared supertype/interface while executing subtype-specific implementations.',
      },
      {
        id: 'c12-q3',
        question: 'Why should class fields storing domain invariants (like an account balance) be marked `private`?',
        options: [
          'To make the code file larger',
          'To enforce Encapsulation so external code cannot mutate state into an invalid invariant without validation methods',
          'Because public fields cannot store numbers',
          'To disable garbage collection',
        ],
        correctIndex: 1,
        explanation: 'Private fields ensure all state transitions pass through validated methods that preserve domain invariants.',
      },
      {
        id: 'c12-q4',
        question: 'What relationship does Inheritance model versus Object Composition?',
        options: [
          'Inheritance models IS-A; Composition models HAS-A',
          'Inheritance models HAS-A; Composition models IS-A',
          'Both model SQL foreign keys only',
          'Neither supports polymorphism',
        ],
        correctIndex: 0,
        explanation: 'Inheritance expresses an IS-A subtype relationship, whereas Composition expresses a HAS-A capability delegation.',
      },
      {
        id: 'c12-q5',
        question: 'Which access modifier allows a class member to be accessed by the defining class and its subclasses, but not by unrelated external classes?',
        options: ['private', 'protected', 'public', 'static'],
        correctIndex: 1,
        explanation: 'The `protected` modifier restricts access to the declaring class and derived subclasses.',
      },
    ],
  },
  c13: {
    readTime: '5 min',
    tags: ['vtable', 'vptr', 'Dynamic Dispatch'],
    summary:
      'Run-time polymorphism (method overriding) is implemented by compilers using a per-class Virtual Method Table (vtable) and a hidden per-object pointer (vptr).',
    detailedExplanation: [
      'When a class declares a `virtual` function in C++ (or any normal method in Java), the compiler generates a static array of function pointers called a `vtable` for that class.',
      'Every object instance of that class contains a hidden pointer (`vptr`, 8 bytes on 64-bit systems) pointing to its class’s `vtable`. Invoking `basePtr->draw()` looks up the function address at `basePtr->vptr[slot]` at runtime.',
    ],
    keyPoints: [
      'Compile-time polymorphism resolves overloaded functions and templates statically during compilation with zero runtime overhead.',
      'Every class with virtual methods owns a static vtable array of function pointers; each instance carries an 8-byte vptr.',
      'Virtual destructors are mandatory in C++ base classes to prevent memory leaks when deleting derived objects via base pointers.',
    ],
    codeExample: {
      title: 'C++ Example: Virtual Method Table (vtable) & Virtual Destructor',
      language: 'cpp',
      code: `class Shape {
public:
    virtual double area() const = 0; // Slot 0 in vtable
    virtual ~Shape() = default;      // Slot 1: Mandatory virtual destructor!
};

class Circle : public Shape {
    double r_;
public:
    explicit Circle(double r) : r_(r) {}
    double area() const override { return 3.14159 * r_ * r_; }
};
// Dispatch at runtime: shapePtr->vptr[0](shapePtr)`,
      output: `sizeof(Circle) = 16 bytes (8-byte hidden vptr + 8-byte double r_).`,
    },
    interviewTip:
      'Mention that virtual calls prevent compiler inlining and can cause CPU branch predictor misses in tight loops.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c13-q1',
        question: 'How does a C++ compiler implement runtime dynamic dispatch for `virtual` member functions?',
        options: [
          'Using a per-class Virtual Method Table (vtable) of function pointers and a per-object vptr',
          'By parsing source code strings at runtime',
          'By creating a new OS thread for every method call',
          'Using SQL lookup tables',
        ],
        correctIndex: 0,
        explanation: 'Each polymorphic class has a static vtable of function pointers, and each object instance stores a hidden vptr initialized by its constructor.',
      },
      {
        id: 'c13-q2',
        question: 'Why must a polymorphic C++ base class declare its destructor as `virtual`?',
        options: [
          'To make compilation faster',
          'So that `delete basePtr` invokes the derived class destructor first and prevents resource/memory leaks',
          'Because non-virtual destructors cannot be called',
          'To disable inheritance',
        ],
        correctIndex: 1,
        explanation: 'Without a virtual destructor, deleting a derived object through a base pointer results in undefined behavior and leaks derived members.',
      },
      {
        id: 'c13-q3',
        question: 'How many `vtable` arrays and `vptr` pointers exist if a class `Circle` with virtual methods has 1,000 object instances?',
        options: [
          '1,000 vtables and 1,000 vptrs',
          '1 vtable shared by the Circle class, and 1,000 vptrs (one inside each object instance)',
          '1,000 vtables and 1 vptr',
          '0 vtables and 0 vptrs',
        ],
        correctIndex: 1,
        explanation: 'The vtable is a single static per-class table in read-only memory, while every object instance carries its own 8-byte vptr.',
      },
      {
        id: 'c13-q4',
        question: 'Which of the following is an example of Compile-Time (Static) Polymorphism?',
        options: [
          'Virtual function overriding via base pointers',
          'Function Overloading and C++ Templates / Generics',
          'Dynamic library reflection via dlopen()',
          'Network RPC calls',
        ],
        correctIndex: 1,
        explanation: 'Function overloading and template instantiation are resolved completely at compile time with zero vtable lookup overhead.',
      },
      {
        id: 'c13-q5',
        question: 'What is a potential performance cost of calling a virtual method inside a hot loop?',
        options: [
          'Indirect pointer dereference (vptr -> vtable) and inability for the compiler to inline the function call',
          'It allocates 1GB of disk swap per call',
          'It locks the entire database',
          'It requires a kernel syscall',
        ],
        correctIndex: 0,
        explanation: 'Virtual dispatch requires an indirect jump through the vtable, which can inhibit compiler inlining and cause branch target cache misses.',
      },
    ],
  },
  c14: {
    readTime: '5 min',
    tags: ['Interfaces', 'Composition', 'SOLID'],
    summary:
      'Favoring object composition (HAS-A) over deep class inheritance (IS-A) prevents fragile base class coupling and enables runtime behavior swapping.',
    detailedExplanation: [
      'Deep inheritance trees force subclasses to inherit unwanted methods and break whenever the base class changes (the Fragile Base Class problem).',
      'By composing small, single-purpose interface implementations via Dependency Injection (HAS-A), you can mix, match, and swap behaviors at runtime and test components in isolation.',
    ],
    keyPoints: [
      'Abstract classes can hold shared mutable state and constructors; interfaces define pure behavioral contracts.',
      'Deep inheritance hierarchies violate encapsulation when subclass behavior breaks after base class changes.',
      'Composition + Dependency Injection powers the Strategy and Decorator patterns for clean, testable architecture.',
    ],
    codeExample: {
      title: 'TypeScript Example: Composition over Inheritance (Strategy Pattern)',
      language: 'typescript',
      code: `interface CompressionStrategy {
  compress(payload: string): string;
}

class GzipCompression implements CompressionStrategy {
  compress(payload: string) { return \`gzip(\${payload})\`; }
}

// Composed service (HAS-A CompressionStrategy)
class TelemetryExporter {
  constructor(private readonly compressor: CompressionStrategy) {}

  exportBatch(data: string) {
    return this.compressor.compress(data);
  }
}`,
      output: `Swap GzipCompression with ZstdCompression at runtime without touching TelemetryExporter!`,
    },
    interviewTip:
      'Connect Composition over Inheritance directly to the Liskov Substitution Principle (LSP) and Open/Closed Principle (OCP).',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: [
      {
        id: 'c14-q1',
        question: 'What is the "Fragile Base Class" problem in object-oriented design?',
        options: [
          'When a base class has too few lines of code',
          'When seemingly safe changes to a base class inadvertently break derived subclasses due to tight implementation coupling',
          'When an interface has no fields',
          'When a class is marked final',
        ],
        correctIndex: 1,
        explanation: 'Deep inheritance tightly couples subclasses to base class internals, so base modifications can unexpectedly break derived behavior.',
      },
      {
        id: 'c14-q2',
        question: 'Which SOLID principle states that objects of a superclass must be replaceable with objects of a subclass without breaking program correctness?',
        options: [
          'Single Responsibility Principle (SRP)',
          'Liskov Substitution Principle (LSP)',
          'Interface Segregation Principle (ISP)',
          'Dependency Inversion Principle (DIP)',
        ],
        correctIndex: 1,
        explanation: 'Liskov Substitution Principle (LSP) requires subclasses to honor all behavioral preconditions, postconditions, and invariants of the base type.',
      },
      {
        id: 'c14-q3',
        question: 'What is a key capability of Interfaces compared to Abstract Classes in languages like Java, C#, and TypeScript?',
        options: [
          'A class can implement multiple interfaces, avoiding the Diamond Problem of multiple state inheritance',
          'Interfaces can have private instance constructors',
          'Interfaces allocate 10x more memory',
          'Abstract classes cannot have methods',
        ],
        correctIndex: 0,
        explanation: 'Multiple interface implementation allows a class to fulfill multiple orthogonal role contracts without ambiguous state inheritance.',
      },
      {
        id: 'c14-q4',
        question: 'Which GoF Design Pattern uses Composition to let a class swap algorithms dynamically at runtime?',
        options: ['Singleton Pattern', 'Strategy Pattern', 'Prototype Pattern', 'Static Utility Pattern'],
        correctIndex: 1,
        explanation: 'The Strategy Pattern composes an algorithmic interface (HAS-A strategy) so concrete behaviors can be injected or swapped at runtime.',
      },
      {
        id: 'c14-q5',
        question: 'What does the Dependency Inversion Principle (DIP) recommend?',
        options: [
          'High-level modules should depend directly on low-level SQL drivers',
          'Both high-level domain logic and low-level adapters should depend on abstractions (interfaces)',
          'All classes should be placed in a single file',
          'Constructors should not accept arguments',
        ],
        correctIndex: 1,
        explanation: 'DIP decouples domain policies from infrastructure details by having both depend on abstract interfaces.',
      },
    ],
  },
};

export const CORE_CS_TOPICS: CoreTopic[] = [
  {
    id: 'core-dbms',
    subjectId: 'subj-dbms',
    slug: 'dbms',
    name: '1. DBMS & SQL (Indexing, ACID, Normalization & Joins)',
    subject: 'dbms',
    subjectLabel: 'DBMS & SQL',
    order: 1,
    questions: [
      { id: 'c1', title: 'ACID Properties, Isolation Levels & Concurrency Control', difficulty: 'Easy', completed: true, ...QUESTION_ENRICHMENT['c1']! },
      { id: 'c2', title: 'B-Trees vs B+ Trees Indexing & Query Execution Plans', difficulty: 'Medium', completed: true, ...QUESTION_ENRICHMENT['c2']! },
      { id: 'c3', title: '1NF, 2NF, 3NF & BCNF Database Normalization', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c3']! },
      { id: 'c4', title: 'SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK)', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c4']! },
    ],
  },
  {
    id: 'core-os',
    subjectId: 'subj-os',
    slug: 'os',
    name: '2. Operating Systems (Processes, Threads, Deadlocks & Memory)',
    subject: 'os',
    subjectLabel: 'Operating Systems',
    order: 2,
    questions: [
      { id: 'c5', title: 'Process vs Thread, Context Switching & PCB', difficulty: 'Easy', completed: true, ...QUESTION_ENRICHMENT['c5']! },
      { id: 'c6', title: 'CPU Scheduling Algorithms (FCFS, SJF, Round Robin, Priority)', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c6']! },
      { id: 'c7', title: 'Deadlock Conditions, Banker’s Algorithm & Semaphores/Mutex', difficulty: 'Hard', completed: false, ...QUESTION_ENRICHMENT['c7']! },
      { id: 'c8', title: 'Virtual Memory, Paging, TLB & Page Replacement (LRU, Optimal)', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c8']! },
    ],
  },
  {
    id: 'core-cn',
    subjectId: 'subj-cn',
    slug: 'cn',
    name: '3. Computer Networks (OSI, TCP/IP, HTTP/3, DNS & TLS)',
    subject: 'cn',
    subjectLabel: 'Computer Networks',
    order: 3,
    questions: [
      { id: 'c9', title: 'OSI 7-Layer Model vs TCP/IP Protocol Suite', difficulty: 'Easy', completed: true, ...QUESTION_ENRICHMENT['c9']! },
      { id: 'c10', title: 'TCP 3-Way Handshake, Flow Control & Congestion Control', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c10']! },
      { id: 'c11', title: 'What Happens When You Type a URL in the Browser (DNS + TLS + HTTP)', difficulty: 'Medium', completed: false, ...QUESTION_ENRICHMENT['c11']! },
    ],
  },
  {
    id: 'core-oops',
    subjectId: 'subj-oops',
    slug: 'oops',
    name: '4. Object-Oriented Programming (Encapsulation, Polymorphism & VTables)',
    subject: 'oops',
    subjectLabel: 'OOPs Concepts',
    order: 4,
    questions: [
      { id: 'c12', title: '4 Pillars of OOP: Encapsulation, Abstraction, Inheritance, Polymorphism', difficulty: 'Easy', completed: true, ...QUESTION_ENRICHMENT['c12']! },
      { id: 'c13', title: 'Compile-Time vs Run-Time Polymorphism & Virtual Tables (vtable)', difficulty: 'Medium', completed: true, ...QUESTION_ENRICHMENT['c13']! },
      { id: 'c14', title: 'Abstract Classes vs Interfaces & Composition over Inheritance', difficulty: 'Easy', completed: false, ...QUESTION_ENRICHMENT['c14']! },
    ],
  },
];

/**
 * Matches a question by ID ('c1'..'c14') OR by title keywords when the backend DB
 * returns CUIDs (e.g. 'cm9...') so every seeded question gets its full rich W3Schools
 * explanation, code example, and 5-question mastery quiz!
 */
function findEnrichmentPreset(fallbackId?: string, fallbackTitle = ''): EnrichmentPreset | null {
  if (fallbackId && QUESTION_ENRICHMENT[fallbackId]) {
    return QUESTION_ENRICHMENT[fallbackId]!;
  }
  const t = fallbackTitle.toLowerCase();
  if (!t) return null;
  if (t.includes('acid') || t.includes('isolation')) return QUESTION_ENRICHMENT['c1']!;
  if (t.includes('b-tree') || t.includes('b+ tree') || t.includes('indexing')) return QUESTION_ENRICHMENT['c2']!;
  if (t.includes('1nf') || t.includes('2nf') || t.includes('bcnf') || t.includes('normalization')) return QUESTION_ENRICHMENT['c3']!;
  if (t.includes('window') || t.includes('row_number') || t.includes('dense_rank')) return QUESTION_ENRICHMENT['c4']!;
  if (t.includes('process vs thread') || t.includes('pcb') || t.includes('context switch')) return QUESTION_ENRICHMENT['c5']!;
  if (t.includes('scheduling') || t.includes('round robin') || t.includes('fcfs')) return QUESTION_ENRICHMENT['c6']!;
  if (t.includes('deadlock') || t.includes('banker') || t.includes('semaphore')) return QUESTION_ENRICHMENT['c7']!;
  if (t.includes('virtual memory') || t.includes('paging') || t.includes('tlb')) return QUESTION_ENRICHMENT['c8']!;
  if (t.includes('osi') || t.includes('7-layer') || t.includes('protocol suite')) return QUESTION_ENRICHMENT['c9']!;
  if (t.includes('3-way handshake') || t.includes('congestion control') || t.includes('flow control')) return QUESTION_ENRICHMENT['c10']!;
  if (t.includes('type a url') || t.includes('dns') || t.includes('tls')) return QUESTION_ENRICHMENT['c11']!;
  if (t.includes('4 pillars') || t.includes('encapsulation')) return QUESTION_ENRICHMENT['c12']!;
  if (t.includes('vtable') || t.includes('virtual table') || t.includes('run-time polymorphism')) return QUESTION_ENRICHMENT['c13']!;
  if (t.includes('abstract class') || t.includes('composition over inheritance')) return QUESTION_ENRICHMENT['c14']!;
  return null;
}

export function buildDefaultQuizForTopic(title: string): CoreQuizMcq[] {
  const clean = title || 'this Core CS topic';
  return [
    {
      id: 'def-q1',
      question: `What is the primary architectural objective of ${clean}?`,
      options: [
        'Guaranteeing correctness, low latency, and predictable resource utilization under load',
        'Increasing disk fragmentation intentionally',
        'Disabling concurrent thread execution',
        'Bypassing operating system memory protection',
      ],
      correctIndex: 0,
      explanation: `${clean} is designed to ensure correctness, scalability, and efficient resource utilization in production systems.`,
    },
    {
      id: 'def-q2',
      question: `When analyzing ${clean} in a technical interview, which trade-off is most critical to evaluate?`,
      options: [
        'Throughput & latency vs memory overhead and consistency guarantees',
        'Font family vs CSS border radius',
        'Monitor refresh rate vs keyboard layout',
        'File extension naming length',
      ],
      correctIndex: 0,
      explanation: 'Systems engineering interviews focus on latency, throughput, memory footprint, and consistency trade-offs.',
    },
    {
      id: 'def-q3',
      question: `What happens when ${clean} encounters high concurrency or resource contention?`,
      options: [
        'Synchronization primitives, indexing, or buffering mechanisms coordinate safe access',
        'The CPU permanently halts without an exception',
        'All network cables disconnect physically',
        'The compiler deletes the source code',
      ],
      correctIndex: 0,
      explanation: 'Production systems use bounded queues, locks/MVCC, or indexing to handle concurrent contention safely.',
    },
    {
      id: 'def-q4',
      question: `Which diagnostic approach best verifies the performance of ${clean} in production?`,
      options: [
        'Profiling execution plans, p99 latency metrics, and cache/buffer hit ratios',
        'Guessing without telemetry or logs',
        'Restarting the server every 10 seconds',
        'Removing all error handling',
      ],
      correctIndex: 0,
      explanation: 'Observability via execution plans (EXPLAIN), hit ratios, and tail latency metrics is essential for verifying systems performance.',
    },
    {
      id: 'def-q5',
      question: `How should you structure your explanation of ${clean} during a technical interview?`,
      options: [
        'Start with a crisp definition, explain internal mechanics with an example, and contrast key trade-offs',
        'Memorize a single buzzword without explaining how it works',
        'Skip straight to unrelated topics',
        'Avoid mentioning any real-world use cases',
      ],
      correctIndex: 0,
      explanation: 'A structured definition -> internal mechanics -> concrete example -> trade-offs demonstrates deep mastery.',
    },
  ];
}

export function parseExplanationToNote(
  raw: string | undefined | null,
  fallbackId?: string,
  fallbackTitle = '',
): EnrichmentPreset {
  const matchedPreset = findEnrichmentPreset(fallbackId, fallbackTitle);

  const defaultPreset: EnrichmentPreset = matchedPreset || {
    readTime: '5 min',
    tags: ['Core CS', 'Interview'],
    summary: fallbackTitle
      ? `Core computer science concept covering ${fallbackTitle} with production architecture trade-offs.`
      : 'Core computer science concept and interview reference.',
    detailedExplanation: [
      fallbackTitle
        ? `${fallbackTitle} is a foundational computer science principle tested across technical interviews and systems engineering.`
        : 'Foundational computer science principle.',
    ],
    keyPoints: [
      `Understand the core architecture, invariants, and trade-offs of ${fallbackTitle || 'this topic'}.`,
      'Analyze time, space, concurrency, and disk/network I/O implications under load.',
    ],
    codeExample: {
      title: `Technical Reference: ${fallbackTitle || 'Core CS Concept'}`,
      language: 'text',
      code: `// Key Concept Blueprint: ${fallbackTitle || 'Core CS'}\n// 1. Define core invariants & data structures\n// 2. Analyze concurrency & failure modes\n// 3. Evaluate latency vs throughput trade-offs`,
      output: 'Verified Concept Blueprint',
    },
    interviewTip:
      'Start with a crisp 2-sentence definition, then walk through a concrete production example and trade-off.',
    passThreshold: 4,
    passPercentage: 80,
    quizQuestions: buildDefaultQuizForTopic(fallbackTitle),
  };

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && ('summary' in parsed || 'keyPoints' in parsed || 'quizQuestions' in parsed)) {
        const customQuiz =
          Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
            ? (parsed.quizQuestions as CoreQuizMcq[])
            : defaultPreset.quizQuestions;
        const threshold =
          typeof parsed.passThreshold === 'number' && parsed.passThreshold >= 1
            ? parsed.passThreshold
            : defaultPreset.passThreshold;
        const pct =
          typeof parsed.passPercentage === 'number' && parsed.passPercentage >= 1
            ? parsed.passPercentage
            : Math.round((threshold / Math.max(1, customQuiz.length)) * 100);

        const codeExamples =
          Array.isArray(parsed.codeExamples) && parsed.codeExamples.length > 0
            ? (parsed.codeExamples as CoreCodeExample[])
            : parsed.codeExample && typeof parsed.codeExample === 'object' && parsed.codeExample.code
              ? [parsed.codeExample as CoreCodeExample]
              : undefined;

        return {
          status:
            parsed.status === 'DRAFT' || parsed.status === 'ARCHIVED'
              ? parsed.status
              : 'PUBLISHED',
          xpReward: typeof parsed.xpReward === 'number' ? parsed.xpReward : 20,
          prerequisites: Array.isArray(parsed.prerequisites)
            ? (parsed.prerequisites as string[])
            : undefined,
          readTime:
            typeof parsed.readTime === 'string' && parsed.readTime
              ? parsed.readTime
              : defaultPreset.readTime,
          tags:
            Array.isArray(parsed.tags) && parsed.tags.length > 0
              ? (parsed.tags as string[])
              : defaultPreset.tags,
          summary:
            typeof parsed.summary === 'string' && parsed.summary
              ? parsed.summary
              : defaultPreset.summary,
          detailedExplanation:
            Array.isArray(parsed.detailedExplanation) && parsed.detailedExplanation.length > 0
              ? (parsed.detailedExplanation as string[])
              : defaultPreset.detailedExplanation,
          keyPoints:
            Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0
              ? (parsed.keyPoints as string[])
              : defaultPreset.keyPoints,
          codeExample:
            codeExamples?.[0] ||
            (parsed.codeExample && typeof parsed.codeExample === 'object' && parsed.codeExample.code
              ? parsed.codeExample
              : defaultPreset.codeExample),
          ...(codeExamples ? { codeExamples } : {}),
          ...(Array.isArray(parsed.comparisonTables) && parsed.comparisonTables.length > 0
            ? { comparisonTables: parsed.comparisonTables as CoreComparisonTable[] }
            : {}),
          ...(Array.isArray(parsed.customFields) && parsed.customFields.length > 0
            ? { customFields: parsed.customFields as CoreCustomFieldItem[] }
            : {}),
          ...(Array.isArray(parsed.contentSections) && parsed.contentSections.length > 0
            ? { contentSections: parsed.contentSections as CoreContentSectionItem[] }
            : {}),
          interviewTip:
            typeof parsed.interviewTip === 'string' && parsed.interviewTip
              ? parsed.interviewTip
              : defaultPreset.interviewTip,
          passThreshold: threshold,
          passPercentage: pct,
          quizQuestions: customQuiz,
        };
      }
    } catch {
      if (matchedPreset) {
        return matchedPreset;
      }
      const lines = raw
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      return {
        ...defaultPreset,
        summary: lines[0] || raw,
        keyPoints:
          lines.length > 1
            ? lines.slice(1).map((l) => l.replace(/^[-•*]\s*/, ''))
            : defaultPreset.keyPoints,
      };
    }
  }
  return defaultPreset;
}

export function mapBackendSubjectsToCoreTopics(subjects: any[]): CoreTopic[] {
  const mapped: CoreTopic[] = [];

  subjects.forEach((subj: any) => {
    if (subj.status && subj.status !== 'PUBLISHED') return;
    const normSubj = ((subj.slug || subj.type || 'dbms') as string).toLowerCase() as CoreSubjectSlug;
    const subjLabel = subj.title || subj.name || SUBJECT_LABELS[normSubj] || 'Core CS';

    (subj.topics || []).forEach((t: any, tIdx: number) => {
      if (t.status && t.status !== 'PUBLISHED') return;
      const mappedQuestions = (t.questions || [])
        .map((q: any) => {
          const parsedNote = parseExplanationToNote(q.explanation, q.id, q.title);
          return {
            id: q.id,
            title: q.title,
            difficulty:
              q.difficulty === 'HARD' || q.difficulty === 'Hard'
                ? 'Hard'
                : q.difficulty === 'EASY' || q.difficulty === 'Easy'
                ? 'Easy'
                : 'Medium',
            completed: Boolean(q.completed),
            explanation: q.explanation,
            ...parsedNote,
          } as CoreQuestion;
        })
        .filter((q: CoreQuestion) => !q.status || q.status === 'PUBLISHED');

      mapped.push({
        id: t.id,
        subjectId: subj.id,
        slug: t.slug || `${normSubj}-${tIdx + 1}`,
        name: t.title || t.name,
        description: t.description || undefined,
        estimatedDuration: t.estimatedDuration || undefined,
        status: t.status || 'PUBLISHED',
        tags: Array.isArray(t.tags) ? t.tags : undefined,
        customFields: Array.isArray(t.customFields) ? t.customFields : undefined,
        subject: normSubj,
        subjectLabel: subjLabel,
        order: t.order ?? tIdx + 1,
        questions: mappedQuestions,
      });
    });
  });

  return mapped;
}
