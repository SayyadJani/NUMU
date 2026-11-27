/**
 * DUMMY DATA — Development Page
 * ─────────────────────────────────────────────────────────────────────────────
 * Replace each export with a real API fetch when the backend is ready.
 * Shape of every object is designed to match a REST/GraphQL response directly.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProjectStatus = 'active' | 'review' | 'completed' | 'paused';
export type ProjectStage  = 'planning' | 'building' | 'testing' | 'deployed';
export type SkillLevel    = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface DevProject {
  id: string;
  title: string;
  description: string;
  type: 'fullstack' | 'frontend' | 'backend' | 'api' | 'mobile';
  status: ProjectStatus;
  stage: ProjectStage;
  sprint: string;            // e.g. "Sprint 3 of 5"
  progressPct: number;
  techStack: string[];       // tech names — icons rendered separately
  githubUrl: string;
  liveUrl?: string;
  stars: number;
  lastCommit: string;        // relative time
  nextMilestone: string;
  reviewsPending: number;
  xpReward: number;
}

export interface TechTrack {
  id: string;
  label: string;
  description: string;
  icon: string;              // lucide icon name reference — rendered in page
  color: string;             // tailwind color key
  masteryPct: number;
  modulesCompleted: number;
  modulesTotal: number;
  currentModule: string;
  isActive: boolean;
}

export interface DevModule {
  id: string;
  title: string;
  track: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  completedLessons: number;
  totalLessons: number;
  progressPct: number;
  tags: string[];
  isNew?: boolean;
  isRecommended?: boolean;
}

export interface DevCommit {
  id: string;
  message: string;
  repo: string;
  branch: string;
  time: string;
  additions: number;
  deletions: number;
  filesChanged: number;
}

export interface TechSkill {
  name: string;
  slug: string;
  level: SkillLevel;
  masteryPct: number;
  color: string;             // tailwind color class
}

export interface DevMilestone {
  id: string;
  projectTitle: string;
  task: string;
  dueIn: string;
  priority: 'high' | 'medium' | 'low';
  done: boolean;
}

export interface DevTopic {
  id: string;
  title: string;
  subtitle: string;
  icon: string;              // emoji fallback
  color: string;
  problemCount: number;
  slug: string;
}

// ─── Overview Stats ───────────────────────────────────────────────────────────

export const DEV_STATS = {
  projectsBuilt:    3,
  projectsTarget:   8,
  projectsInReview: 1,
  currentStreak:    12,      // days
  linesWritten:     24_680,
  commitsThisWeek:  18,
  skillsLearned:    9,
  skillsTarget:     15,
  readinessPct:     68,      // overall dev readiness
  frontendPct:      85,
  backendPct:       62,
  devOpsPct:        34,
};

// ─── Active Projects ──────────────────────────────────────────────────────────

export const DEV_PROJECTS: DevProject[] = [
  {
    id: 'proj-1',
    title: 'Fullstack Expense & Budget SaaS',
    description: 'Production-grade Next.js 15 SaaS with Server Actions, PostgreSQL, Prisma ORM, Stripe billing, and JWT auth.',
    type: 'fullstack',
    status: 'active',
    stage: 'building',
    sprint: 'Sprint 3 of 5',
    progressPct: 65,
    techStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'Stripe', 'Tailwind'],
    githubUrl: 'https://github.com/johnny/numu-expense-tracker',
    liveUrl: 'https://expense-tracker-demo.vercel.app',
    stars: 12,
    lastCommit: '2h ago',
    nextMilestone: 'Setup Refresh Token Rotation & Session Invalidation',
    reviewsPending: 1,
    xpReward: 500,
  },
  {
    id: 'proj-2',
    title: 'REST API: Task Management System',
    description: 'Node.js & Express REST API with Redis caching, rate limiting, Swagger docs, and Docker deployment.',
    type: 'backend',
    status: 'review',
    stage: 'testing',
    sprint: 'Sprint 5 of 5',
    progressPct: 94,
    techStack: ['Node.js', 'Express', 'Redis', 'MongoDB', 'Docker', 'Swagger'],
    githubUrl: 'https://github.com/johnny/task-api',
    stars: 7,
    lastCommit: '1 day ago',
    nextMilestone: 'Final reviewer sign-off & deployment',
    reviewsPending: 2,
    xpReward: 300,
  },
  {
    id: 'proj-3',
    title: 'React Portfolio & Blog',
    description: 'Personal portfolio with MDX blog, dark mode, animations, and optimized Lighthouse score.',
    type: 'frontend',
    status: 'completed',
    stage: 'deployed',
    sprint: 'Sprint 3 of 3',
    progressPct: 100,
    techStack: ['React', 'Next.js', 'MDX', 'Tailwind', 'Framer Motion'],
    githubUrl: 'https://github.com/johnny/portfolio',
    liveUrl: 'https://johnny.dev',
    stars: 34,
    lastCommit: '3 days ago',
    nextMilestone: 'All milestones completed',
    reviewsPending: 0,
    xpReward: 200,
  },
];

// ─── Tech Tracks ─────────────────────────────────────────────────────────────

export const DEV_TRACKS: TechTrack[] = [
  {
    id: 'track-fe',
    label: 'Frontend & UI',
    description: 'React, Next.js, TypeScript, animations & accessibility',
    icon: 'Monitor',
    color: 'blue',
    masteryPct: 85,
    modulesCompleted: 17,
    modulesTotal: 20,
    currentModule: 'Advanced React Patterns & Server Components',
    isActive: true,
  },
  {
    id: 'track-be',
    label: 'Backend & APIs',
    description: 'Node.js, Express, REST, GraphQL, auth & databases',
    icon: 'Server',
    color: 'emerald',
    masteryPct: 62,
    modulesCompleted: 10,
    modulesTotal: 18,
    currentModule: 'JWT Auth & Refresh Token Strategy',
    isActive: true,
  },
  {
    id: 'track-db',
    label: 'Databases',
    description: 'PostgreSQL, MongoDB, Redis, query optimization',
    icon: 'Database',
    color: 'purple',
    masteryPct: 55,
    modulesCompleted: 8,
    modulesTotal: 14,
    currentModule: 'Indexing Strategies & Query Planning',
    isActive: false,
  },
  {
    id: 'track-devops',
    label: 'DevOps & Cloud',
    description: 'Docker, CI/CD, AWS, Vercel, monitoring & deployment',
    icon: 'Cloud',
    color: 'orange',
    masteryPct: 34,
    modulesCompleted: 4,
    modulesTotal: 12,
    currentModule: 'Docker Compose & Container Networking',
    isActive: false,
  },
  {
    id: 'track-sys',
    label: 'System Design',
    description: 'Scalability, caching, load balancing, microservices',
    icon: 'GitBranch',
    color: 'rose',
    masteryPct: 28,
    modulesCompleted: 3,
    modulesTotal: 10,
    currentModule: 'CAP Theorem & Distributed Systems Basics',
    isActive: false,
  },
];

// ─── Recommended Modules ──────────────────────────────────────────────────────

export const DEV_MODULES: DevModule[] = [
  {
    id: 'mod-1',
    title: 'JWT Auth & Refresh Token Rotation',
    track: 'Backend & APIs',
    difficulty: 'Intermediate',
    durationMin: 45,
    completedLessons: 3,
    totalLessons: 8,
    progressPct: 38,
    tags: ['Node.js', 'Security', 'Auth'],
    isRecommended: true,
  },
  {
    id: 'mod-2',
    title: 'Advanced React Server Components',
    track: 'Frontend & UI',
    difficulty: 'Advanced',
    durationMin: 60,
    completedLessons: 0,
    totalLessons: 10,
    progressPct: 0,
    tags: ['React', 'Next.js', 'RSC'],
    isNew: true,
  },
  {
    id: 'mod-3',
    title: 'PostgreSQL Indexing & Query Optimization',
    track: 'Databases',
    difficulty: 'Intermediate',
    durationMin: 40,
    completedLessons: 2,
    totalLessons: 6,
    progressPct: 33,
    tags: ['PostgreSQL', 'Performance'],
  },
  {
    id: 'mod-4',
    title: 'Docker & Docker Compose for Node Apps',
    track: 'DevOps & Cloud',
    difficulty: 'Beginner',
    durationMin: 35,
    completedLessons: 0,
    totalLessons: 7,
    progressPct: 0,
    tags: ['Docker', 'DevOps'],
  },
];

// ─── Recent Commits ───────────────────────────────────────────────────────────

export const DEV_COMMITS: DevCommit[] = [
  {
    id: 'c1',
    message: 'feat: implement JWT refresh token rotation middleware',
    repo: 'numu-expense-tracker',
    branch: 'feature/jwt-auth',
    time: '2h ago',
    additions: 148,
    deletions: 12,
    filesChanged: 4,
  },
  {
    id: 'c2',
    message: 'fix: resolve race condition in session invalidation logic',
    repo: 'numu-expense-tracker',
    branch: 'feature/jwt-auth',
    time: '5h ago',
    additions: 34,
    deletions: 28,
    filesChanged: 2,
  },
  {
    id: 'c3',
    message: 'chore: add Redis cache layer for user session lookup',
    repo: 'task-api',
    branch: 'feat/redis-cache',
    time: '1 day ago',
    additions: 210,
    deletions: 5,
    filesChanged: 6,
  },
  {
    id: 'c4',
    message: 'test: add integration tests for /api/auth endpoints',
    repo: 'task-api',
    branch: 'feat/redis-cache',
    time: '1 day ago',
    additions: 88,
    deletions: 0,
    filesChanged: 3,
  },
  {
    id: 'c5',
    message: 'style: improve dashboard responsive layout for tablets',
    repo: 'portfolio',
    branch: 'main',
    time: '3 days ago',
    additions: 55,
    deletions: 22,
    filesChanged: 5,
  },
];

// ─── Tech Skills ──────────────────────────────────────────────────────────────

export const DEV_SKILLS: TechSkill[] = [
  { name: 'React',       slug: 'react',      level: 'advanced',      masteryPct: 88, color: 'bg-blue-500' },
  { name: 'Next.js',     slug: 'nextjs',     level: 'advanced',      masteryPct: 82, color: 'bg-slate-800' },
  { name: 'TypeScript',  slug: 'typescript', level: 'intermediate',  masteryPct: 74, color: 'bg-blue-600' },
  { name: 'Node.js',     slug: 'nodejs',     level: 'intermediate',  masteryPct: 66, color: 'bg-green-600' },
  { name: 'PostgreSQL',  slug: 'postgresql', level: 'intermediate',  masteryPct: 58, color: 'bg-blue-400' },
  { name: 'MongoDB',     slug: 'mongodb',    level: 'intermediate',  masteryPct: 55, color: 'bg-green-500' },
  { name: 'Docker',      slug: 'docker',     level: 'beginner',      masteryPct: 38, color: 'bg-cyan-500' },
  { name: 'Redis',       slug: 'redis',      level: 'beginner',      masteryPct: 32, color: 'bg-red-500' },
  { name: 'Tailwind',    slug: 'tailwind',   level: 'expert',        masteryPct: 95, color: 'bg-teal-500' },
];

// ─── Upcoming Milestones ──────────────────────────────────────────────────────

export const DEV_MILESTONES: DevMilestone[] = [
  { id: 'm1', projectTitle: 'Expense SaaS', task: 'Refresh token rotation middleware', dueIn: 'Today', priority: 'high', done: false },
  { id: 'm2', projectTitle: 'Expense SaaS', task: 'Stripe webhook integration', dueIn: 'Tomorrow', priority: 'high', done: false },
  { id: 'm3', projectTitle: 'Task API',     task: 'Final code review sign-off', dueIn: '2 days', priority: 'medium', done: false },
  { id: 'm4', projectTitle: 'Task API',     task: 'Write deployment docs & README', dueIn: '3 days', priority: 'low', done: false },
  { id: 'm5', projectTitle: 'Portfolio',    task: 'Add case study for Expense SaaS', dueIn: 'Next week', priority: 'low', done: true },
];

// ─── Dev Topics to Explore ────────────────────────────────────────────────────

export const DEV_TOPICS: DevTopic[] = [
  { id: 'dt1', title: 'REST API Design',    subtitle: '24 modules', icon: '🔗', color: 'bg-blue-50 border-blue-100',   problemCount: 24, slug: 'rest-api' },
  { id: 'dt2', title: 'Auth & Security',    subtitle: '18 modules', icon: '🔐', color: 'bg-red-50 border-red-100',     problemCount: 18, slug: 'auth' },
  { id: 'dt3', title: 'Databases',          subtitle: '20 modules', icon: '🗄️', color: 'bg-purple-50 border-purple-100', problemCount: 20, slug: 'databases' },
  { id: 'dt4', title: 'React Patterns',     subtitle: '16 modules', icon: '⚛️', color: 'bg-cyan-50 border-cyan-100',   problemCount: 16, slug: 'react-patterns' },
  { id: 'dt5', title: 'System Design',      subtitle: '12 modules', icon: '🏗️', color: 'bg-amber-50 border-amber-100', problemCount: 12, slug: 'system-design' },
  { id: 'dt6', title: 'Docker & CI/CD',     subtitle: '14 modules', icon: '🐳', color: 'bg-sky-50 border-sky-100',     problemCount: 14, slug: 'devops' },
  { id: 'dt7', title: 'Testing',            subtitle: '10 modules', icon: '🧪', color: 'bg-green-50 border-green-100', problemCount: 10, slug: 'testing' },
  { id: 'dt8', title: 'Web Performance',    subtitle: '11 modules', icon: '⚡', color: 'bg-yellow-50 border-yellow-100', problemCount: 11, slug: 'performance' },
];

// ─── Heatmap (21 days commit activity) ───────────────────────────────────────

export interface CommitDay { date: string; commits: number; level: 0|1|2|3|4; }

export const DEV_HEATMAP: CommitDay[] = [
  { date: 'Sep 19', commits: 2, level: 1 },
  { date: 'Sep 20', commits: 5, level: 3 },
  { date: 'Sep 21', commits: 0, level: 0 },
  { date: 'Sep 22', commits: 4, level: 3 },
  { date: 'Sep 23', commits: 3, level: 2 },
  { date: 'Sep 24', commits: 6, level: 4 },
  { date: 'Sep 25', commits: 2, level: 1 },
  { date: 'Sep 26', commits: 7, level: 4 },
  { date: 'Sep 27', commits: 1, level: 1 },
  { date: 'Sep 28', commits: 0, level: 0 },
  { date: 'Sep 29', commits: 4, level: 3 },
  { date: 'Sep 30', commits: 5, level: 3 },
  { date: 'Oct 01', commits: 3, level: 2 },
  { date: 'Oct 02', commits: 2, level: 1 },
  { date: 'Oct 03', commits: 6, level: 4 },
  { date: 'Oct 04', commits: 4, level: 3 },
  { date: 'Oct 05', commits: 1, level: 1 },
  { date: 'Oct 06', commits: 5, level: 3 },
  { date: 'Oct 07', commits: 3, level: 2 },
  { date: 'Oct 08', commits: 7, level: 4 },
  { date: 'Oct 09', commits: 4, level: 3 },
];

// ─── End-to-End Development Curriculum & Cheat Sheet Lessons ─────────────────

export type DevTrackSlug = 'track-fe' | 'track-be' | 'track-db' | 'track-devops' | 'track-sys';

export interface DevLessonQuizMcq {
  id: string;
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
}

export interface DevLessonItem {
  id: string;
  moduleId: string;
  moduleTitle: string;
  trackSlug: DevTrackSlug;
  trackLabel: string;
  title: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  completed: boolean;
  kind: 'cheat_sheet' | 'practice';
  tags: string[];
  summary: string;
  commonMistakesTable: {
    title: string;
    headers: string[];
    rows: string[][];
  };
  mistakeVsCorrect: {
    ruleTitle: string;
    mistakeLabel: string;
    mistakeLanguage: string;
    mistakeCode: string;
    correctLabel: string;
    correctLanguage: string;
    correctCode: string;
    explanation: string;
  };
  productionCode: {
    title: string;
    language: string;
    code: string;
    output: string;
  };
  keyTakeaways: string[];
  seniorTip: string;
  quizQuestions: DevLessonQuizMcq[];
}

export const DEV_STORAGE_KEY = 'numu_dev_lessons_v2';
export const DEV_LESSON_TAG_PREFIX = '__NUMU_LESSONS__:';

export function buildFullDevLesson(
  partial: Partial<DevLessonItem> & { id: string; title: string },
  moduleMeta: { moduleId: string; moduleTitle: string; trackSlug: DevTrackSlug; trackLabel: string },
): DevLessonItem {
  const defaultRef =
    DEV_CURRICULUM_LESSONS.find((l) => l.id === partial.id) || DEV_CURRICULUM_LESSONS[0]!;
  return {
    id: partial.id,
    moduleId: partial.moduleId || moduleMeta.moduleId,
    moduleTitle: partial.moduleTitle || moduleMeta.moduleTitle,
    trackSlug: partial.trackSlug || moduleMeta.trackSlug,
    trackLabel: partial.trackLabel || moduleMeta.trackLabel,
    title: partial.title,
    duration: partial.duration || defaultRef.duration || '20 mins',
    difficulty: partial.difficulty || defaultRef.difficulty || 'Intermediate',
    completed: Boolean(partial.completed),
    kind: partial.kind || defaultRef.kind || 'cheat_sheet',
    tags:
      Array.isArray(partial.tags) && partial.tags.length > 0
        ? partial.tags
        : defaultRef.tags,
    summary:
      partial.summary ||
      defaultRef.summary ||
      `Production cheat sheet and code reference for ${partial.title}.`,
    commonMistakesTable:
      partial.commonMistakesTable &&
      Array.isArray(partial.commonMistakesTable.headers) &&
      partial.commonMistakesTable.headers.length > 0
        ? partial.commonMistakesTable
        : defaultRef.commonMistakesTable,
    mistakeVsCorrect:
      partial.mistakeVsCorrect && partial.mistakeVsCorrect.mistakeCode
        ? partial.mistakeVsCorrect
        : defaultRef.mistakeVsCorrect,
    productionCode:
      partial.productionCode && partial.productionCode.code
        ? partial.productionCode
        : defaultRef.productionCode,
    keyTakeaways:
      Array.isArray(partial.keyTakeaways) && partial.keyTakeaways.length > 0
        ? partial.keyTakeaways
        : defaultRef.keyTakeaways,
    seniorTip: partial.seniorTip || defaultRef.seniorTip,
    quizQuestions:
      Array.isArray(partial.quizQuestions) && partial.quizQuestions.length > 0
        ? partial.quizQuestions
        : defaultRef.quizQuestions,
  };
}

export function extractLessonsFromBackendTracks(
  backendTracks: any[],
  completedMap: Record<string, boolean> = {},
): DevLessonItem[] {
  const extracted: DevLessonItem[] = [];
  (backendTracks || []).forEach((bt) => {
    const rawSlug = String(bt.slug || 'track-fe').toLowerCase();
    const trackSlug: DevTrackSlug =
      rawSlug === 'track-be' ||
      rawSlug === 'track-db' ||
      rawSlug === 'track-devops' ||
      rawSlug === 'track-sys'
        ? rawSlug
        : 'track-fe';
    const trackLabel = bt.title || DEV_TRACK_META[trackSlug].shortLabel;

    (bt.modules || []).forEach((bm: any, mIdx: number) => {
      const tags: string[] = Array.isArray(bm.tags) ? bm.tags : [];
      const encodedTag = tags.find((t) => typeof t === 'string' && t.startsWith(DEV_LESSON_TAG_PREFIX));
      const cleanTags = tags.filter((t) => typeof t === 'string' && !t.startsWith(DEV_LESSON_TAG_PREFIX));

      if (encodedTag) {
        try {
          const parsedList = JSON.parse(encodedTag.slice(DEV_LESSON_TAG_PREFIX.length));
          if (Array.isArray(parsedList) && parsedList.length > 0) {
            parsedList.forEach((item: any, lIdx: number) => {
              const id = item.id || `${bm.id}-lesson-${lIdx + 1}`;
              extracted.push(
                buildFullDevLesson(
                  {
                    ...item,
                    id,
                    title: item.title || `${bm.title} — Session ${lIdx + 1}`,
                    completed: completedMap[id] ?? Boolean(item.completed),
                  },
                  {
                    moduleId: bm.id,
                    moduleTitle: bm.title,
                    trackSlug,
                    trackLabel,
                  },
                ),
              );
            });
            return;
          }
        } catch {
          // fallback below
        }
      }

      // If module has no encoded lessons array, create a default lesson from the module itself
      const fallbackId = bm.id || `mod-${mIdx + 1}`;
      extracted.push(
        buildFullDevLesson(
          {
            id: fallbackId,
            title: `${bm.title} | Cheat Sheet & Implementation`,
            duration: bm.duration || '25 mins',
            difficulty:
              bm.difficulty === 'HARD'
                ? 'Advanced'
                : bm.difficulty === 'EASY'
                  ? 'Beginner'
                  : 'Intermediate',
            tags: cleanTags.length > 0 ? cleanTags : [trackLabel, 'Production'],
            completed: completedMap[fallbackId] ?? false,
          },
          {
            moduleId: bm.id || fallbackId,
            moduleTitle: bm.title,
            trackSlug,
            trackLabel,
          },
        ),
      );
    });
  });

  return extracted.length > 0 ? extracted : DEV_CURRICULUM_LESSONS;
}


export const DEV_TRACK_META: Record<
  DevTrackSlug,
  { slug: DevTrackSlug; label: string; shortLabel: string }
> = {
  'track-fe': { slug: 'track-fe', label: 'Frontend & UI Engineering', shortLabel: 'Frontend & UI' },
  'track-be': { slug: 'track-be', label: 'Backend & APIs Engineering', shortLabel: 'Backend & APIs' },
  'track-db': { slug: 'track-db', label: 'Databases & ORM Performance', shortLabel: 'Databases' },
  'track-devops': { slug: 'track-devops', label: 'DevOps, Docker & Cloud', shortLabel: 'DevOps & Cloud' },
  'track-sys': { slug: 'track-sys', label: 'Fullstack System Architecture', shortLabel: 'Fullstack Arch' },
};

export const DEV_CURRICULUM_LESSONS: DevLessonItem[] = [
  {
    id: 'fe-1',
    moduleId: 'mod-2',
    moduleTitle: 'Module 1: DOM, React & Next.js Fundamentals',
    trackSlug: 'track-fe',
    trackLabel: 'Frontend & UI',
    title: 'On-Demand Session | DOM & camelCase Cheat Sheet',
    duration: '15 mins',
    difficulty: 'Beginner',
    completed: true,
    kind: 'cheat_sheet',
    tags: ['DOM API', 'camelCase', 'HTML IDs', 'JavaScript'],
    summary:
      'Most JavaScript DOM properties and methods use camelCase naming (starting with a lowercase letter and capitalizing each subsequent word), and element IDs in HTML and document.getElementById() must match character-for-character.',
    commonMistakesTable: {
      title: '1.1 Most of the JS properties and methods should be in the Camel case.',
      headers: ['Code', 'Mistake', 'Correct Syntax'],
      rows: [
        ['document.CreateElement()', 'C in Uppercase', 'document.createElement()'],
        ['document.getElementbyId()', 'b in Lowercase', 'document.getElementById()'],
        ['element.textcontent', 'c in Lowercase', 'element.textContent'],
        ['element.classlist.add()', 'l in Lowercase', 'element.classList.add()'],
      ],
    },
    mistakeVsCorrect: {
      ruleTitle: '1.2 The ID should be the same in both the HTML and JS.',
      mistakeLabel: 'HTML + JAVASCRIPT (Mismatched ID)',
      mistakeLanguage: 'javascript',
      mistakeCode: `<!-- HTML -->
<h1 id="heading">Shopping List</h1>

// JavaScript (Mistake: "listHeading" !== "heading")
let headingEl = document.getElementById("listHeading");
headingEl.textContent = "Items Needed"; // TypeError: Cannot set properties of null`,
      correctLabel: 'HTML + JAVASCRIPT (Matching ID & camelCase)',
      correctLanguage: 'javascript',
      correctCode: `<!-- HTML -->
<h1 id="heading">Shopping List</h1>

// JavaScript (Correct: exact ID match + camelCase textContent)
const headingEl = document.getElementById("heading");
if (headingEl) {
  headingEl.textContent = "Items Needed";
}`,
      explanation:
        'In the mistake snippet, the HTML element text content does not change because the ID used in HTML ("heading") and JS ("listHeading") are different. Always match the exact ID and use camelCase textContent.',
    },
    productionCode: {
      title: 'Dynamic Todo Item Renderer with Safe DOM / React State',
      language: 'tsx',
      code: `export function createTodoItemElement(todo: { id: string; title: string; completed: boolean }) {
  const li = document.createElement('li');
  li.id = \`todo-\${todo.id}\`;
  li.classList.add('todo-item');

  const label = document.createElement('span');
  label.textContent = todo.title;
  if (todo.completed) {
    label.classList.add('completed-strike');
  }

  li.appendChild(label);
  return li;
}`,
      output: `<li id="todo-101" class="todo-item"><span>Build Capstone UI</span></li>`,
    },
    keyTakeaways: [
      'Always use camelCase for DOM methods: createElement, getElementById, textContent, classList.add.',
      'Ensure the id attribute in HTML matches the exact string passed to document.getElementById().',
      'Prefer textContent over innerHTML when inserting user strings to prevent XSS injection.',
      'Guard nullable DOM queries (if (!el) return) before mutating properties.',
    ],
    seniorTip:
      'In React & Next.js, avoid direct document.getElementById() mutations—use declarative useState or useRef so React owns the DOM lifecycle.',
    quizQuestions: [
      {
        id: 'fe1-q1',
        question: 'Which of the following is the valid camelCase JavaScript syntax to select an element by ID?',
        options: [
          'document.GetElementById("app")',
          'document.getElementbyId("app")',
          'document.getElementById("app")',
          'document.getelementbyid("app")',
        ],
        correctIndex: 2,
        explanation: 'JavaScript DOM methods use camelCase: document.getElementById("app") with capital E, B, and I.',
      },
      {
        id: 'fe1-q2',
        question: 'What happens when document.getElementById("listHeading") runs if the HTML element has id="heading"?',
        options: [
          'It automatically fuzzy-matches "heading"',
          'It returns null, and setting .textContent throws a TypeError',
          'It creates a new <h1> element automatically',
          'It refreshes the browser page',
        ],
        correctIndex: 1,
        explanation: 'When the ID does not match exactly, getElementById returns null.',
      },
      {
        id: 'fe1-q3',
        question: 'Which property safely updates the text of a DOM node without parsing raw HTML?',
        options: ['element.textcontent', 'element.textContent', 'element.innerTextHTML', 'element.TextValue'],
        correctIndex: 1,
        explanation: 'element.textContent (with capital C) updates text safely without HTML parsing/XSS risks.',
      },
    ],
  },
  {
    id: 'fe-2',
    moduleId: 'mod-2',
    moduleTitle: 'Module 1: DOM, React & Next.js Fundamentals',
    trackSlug: 'track-fe',
    trackLabel: 'Frontend & UI',
    title: 'React Server Components (RSC) & Client Boundary Cheat Sheet',
    duration: '25 mins',
    difficulty: 'Advanced',
    completed: false,
    kind: 'cheat_sheet',
    tags: ['Next.js 15', 'RSC', 'use client', 'Hydration'],
    summary:
      'Next.js App Router components are React Server Components by default—they run exclusively on the server with zero client JS bundle overhead unless marked with "use client" for hooks and browser events.',
    commonMistakesTable: {
      title: '1.1 Server vs Client Component Boundary Mistakes',
      headers: ['Code Pattern', 'Mistake', 'Correct Pattern'],
      rows: [
        ['useState() in Server Component', 'Missing "use client" directive at top of file', 'Add "use client" or extract interactive leaf component'],
        ['async function ClientComp()', 'Client Components cannot be async functions', 'Fetch in parent Server Component or use useEffect/SWR'],
        ['Passing function prop Server -> Client', 'Functions are not serializable across RSC boundary', 'Pass serializable data or use a Server Action ("use server")'],
        ['window.localStorage in initial render', 'Throws ReferenceError on server render / hydration mismatch', 'Read localStorage inside useEffect() after mount'],
      ],
    },
    mistakeVsCorrect: {
      ruleTitle: '1.2 Keep "use client" at the leaf nodes instead of the entire page layout.',
      mistakeLabel: 'NEXT.JS (Anti-Pattern: Async Client Component)',
      mistakeLanguage: 'tsx',
      mistakeCode: `'use client';
// Mistake: Client components cannot be async and shouldn't query DB directly
export default async function ProductsPage() {
  const items = await db.product.findMany();
  return <div>{items.length}</div>;
}`,
      correctLabel: 'NEXT.JS (Server Page + Client Leaf Component)',
      correctLanguage: 'tsx',
      correctCode: `// app/products/page.tsx (Server Component — zero client bundle cost)
import { AddToCartButton } from './AddToCartButton';

export default async function ProductsPage() {
  const items = await db.product.findMany();
  return items.map((p) => <AddToCartButton key={p.id} productId={p.id} />);
}`,
      explanation:
        'Keep data fetching in async Server Components and push "use client" down to small interactive buttons/inputs.',
    },
    productionCode: {
      title: 'Hydration-Safe Client Hook with Server Action Mutation',
      language: 'tsx',
      code: `'use client';
import { useState, useTransition } from 'react';

export function LikeButton({ initialLikes }: { initialLikes: number }) {
  const [likes, setLikes] = useState(initialLikes);
  const [isPending, startTransition] = useTransition();

  return (
    <button
      disabled={isPending}
      onClick={() => startTransition(() => setLikes((n) => n + 1))}
    >
      Likes: {likes}
    </button>
  );
}`,
      output: `Hydrated cleanly • Client bundle < 1.2KB • Zero waterfall`,
    },
    keyTakeaways: [
      'Server Components render on the server and never ship their dependencies to the browser.',
      'Add "use client" only when you need useState, useEffect, onClick, or browser APIs.',
      'Props passed from Server to Client Components must be JSON-serializable.',
    ],
    seniorTip:
      'Pass Server Components as children to Client Components (e.g., <ClientModal><ServerContent /></ClientModal>) to avoid converting the server tree into client code.',
    quizQuestions: [
      {
        id: 'fe2-q1',
        question: 'What is the default component type in the Next.js App Router?',
        options: [
          'Client Component',
          'React Server Component (RSC)',
          'Web Worker Component',
          'Static XML Component',
        ],
        correctIndex: 1,
        explanation: 'All components in the App Router are React Server Components by default unless marked with "use client".',
      },
      {
        id: 'fe2-q2',
        question: 'Where should browser-only APIs like window.localStorage be accessed to prevent hydration mismatches?',
        options: [
          'At module top-level scope',
          'Inside useEffect() or event handlers in a "use client" component',
          'Inside prisma/schema.prisma',
          'Inside next.config.js',
        ],
        correctIndex: 1,
        explanation: 'useEffect and event handlers only execute in the browser after hydration.',
      },
      {
        id: 'fe2-q3',
        question: 'Which data type CANNOT be passed directly as a prop from a Server Component to a Client Component?',
        options: ['string', 'number', 'A plain JavaScript closure function (non-Server Action)', 'boolean'],
        correctIndex: 2,
        explanation: 'Regular functions are not serializable across the Server-to-Client RSC wire format.',
      },
    ],
  },
  {
    id: 'be-1',
    moduleId: 'mod-1',
    moduleTitle: 'Module 2: Backend APIs, JWT Auth & Security',
    trackSlug: 'track-be',
    trackLabel: 'Backend & APIs',
    title: 'JWT Auth & Refresh Token Rotation | Cheat Sheet',
    duration: '20 mins',
    difficulty: 'Intermediate',
    completed: true,
    kind: 'cheat_sheet',
    tags: ['JWT', 'Refresh Token', 'HttpOnly Cookie', 'RBAC'],
    summary:
      'Production auth pairs a short-lived stateless JWT access token (15m) with a rotating 7-day refresh token stored in an HttpOnly cookie and hashed with SHA-256 in PostgreSQL for instant replay detection.',
    commonMistakesTable: {
      title: '1.1 Common Authentication & JWT Security Mistakes',
      headers: ['Implementation', 'Security Mistake', 'Production Fix'],
      rows: [
        ['localStorage.setItem("token", jwt)', 'Vulnerable to XSS token theft by any script', 'Store tokens in HttpOnly, SameSite=Lax, Secure cookies'],
        ['jwt.decode(token) in AuthGuard', 'Decodes payload without verifying signature!', 'Always call jwt.verify(token, SECRET, { algorithms: ["HS256"] })'],
        ['Storing raw refresh token in DB', 'DB leak exposes active session tokens', 'Store SHA-256 hash of refresh token in DB'],
        ['Unbounded 365-day access token', 'Cannot revoke compromised access token', 'Use 15-min access token + rotating refresh token family'],
      ],
    },
    mistakeVsCorrect: {
      ruleTitle: '1.2 Always verify JWT signatures and rotate refresh tokens atomically.',
      mistakeLabel: 'NODE.JS / EXPRESS (Insecure Decode & Raw Token)',
      mistakeLanguage: 'typescript',
      mistakeCode: `// Mistake: jwt.decode() does NOT verify cryptographic signature!
const payload = jwt.decode(req.headers.authorization);
const tokenRow = await prisma.refreshToken.findUnique({
  where: { token: rawRefreshToken }, // Stored in plaintext!
});`,
      correctLabel: 'NESTJS / PRISMA (Verified Signature + SHA-256 Hash)',
      correctLanguage: 'typescript',
      correctCode: `const payload = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET!, {
  algorithms: ['HS256'],
});
const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
const tokenRow = await prisma.refreshToken.findUnique({ where: { tokenHash } });`,
      explanation:
        'jwt.decode() merely base64-decodes the payload and allows forged tokens. Always use jwt.verify() and hash refresh tokens before querying the database.',
    },
    productionCode: {
      title: 'Atomic Refresh Token Rotation with Reuse Detection',
      language: 'typescript',
      code: `const rotated = await prisma.refreshToken.updateMany({
  where: { id: tokenRecord.id, isRevoked: false, replacedByTokenHash: null },
  data: { isRevoked: true, replacedByTokenHash: newTokenHash },
});

if (rotated.count === 0) {
  // Concurrent reuse detected -> revoke entire token family
  await prisma.refreshToken.updateMany({
    where: { family: tokenRecord.family },
    data: { isRevoked: true },
  });
  throw new UnauthorizedException('Refresh token reuse detected');
}`,
      output: `200 OK • Set-Cookie: numu_access_token=...; HttpOnly; SameSite=Lax`,
    },
    keyTakeaways: [
      'Never store sensitive tokens in browser localStorage; use HttpOnly cookies.',
      'Hash refresh tokens with SHA-256 before saving to PostgreSQL.',
      'Group rotated refresh tokens by a family ID so replay attacks revoke the whole session family.',
    ],
    seniorTip:
      'Allow a 10–15 second grace window on refresh token rotation so legitimate parallel browser tabs do not falsely trigger replay revocation.',
    quizQuestions: [
      {
        id: 'be1-q1',
        question: 'Why should refresh tokens be stored in HttpOnly cookies instead of window.localStorage?',
        options: [
          'localStorage only supports numbers',
          'HttpOnly cookies cannot be read by client-side JavaScript, preventing XSS token theft',
          'HttpOnly cookies double CPU clock speed',
          'localStorage is deleted on every mouse click',
        ],
        correctIndex: 1,
        explanation: 'HttpOnly cookies are inaccessible to document.cookie and injected XSS scripts.',
      },
      {
        id: 'be1-q2',
        question: 'What is the critical difference between jwt.decode() and jwt.verify()?',
        options: [
          'They are identical aliases',
          'jwt.verify() validates the cryptographic signature and expiration, whereas jwt.decode() trusts forged payloads',
          'jwt.decode() encrypts the database',
          'jwt.verify() only works in Python',
        ],
        correctIndex: 1,
        explanation: 'jwt.verify() checks the HMAC/RSA signature and exp claim; jwt.decode() performs zero verification.',
      },
      {
        id: 'be1-q3',
        question: 'What should the server do if an already-rotated refresh token is presented again outside the grace window?',
        options: [
          'Issue a 10-year admin token',
          'Revoke all refresh tokens in that token family and force re-authentication',
          'Ignore the request and return 200 OK',
          'Delete the users table',
        ],
        correctIndex: 1,
        explanation: 'Reusing a consumed refresh token indicates token theft/replay, so the entire token family must be revoked.',
      },
    ],
  },
  {
    id: 'db-1',
    moduleId: 'mod-3',
    moduleTitle: 'Module 3: PostgreSQL, Prisma & Redis Caching',
    trackSlug: 'track-db',
    trackLabel: 'Databases',
    title: 'PostgreSQL Indexing, N+1 Queries & Prisma Transactions',
    duration: '25 mins',
    difficulty: 'Intermediate',
    completed: false,
    kind: 'practice',
    tags: ['PostgreSQL', 'Prisma ORM', 'N+1 Problem', 'B+ Tree'],
    summary:
      'Eliminate N+1 query bottlenecks by batching relational lookups with Prisma include / in clauses, and wrap multi-table balance mutations inside interactive $transaction blocks.',
    commonMistakesTable: {
      title: '1.1 Common ORM & SQL Query Anti-Patterns',
      headers: ['Query Pattern', 'Performance Mistake', 'Optimized Solution'],
      rows: [
        ['await prisma.user.findUnique() inside for-loop', 'Executes N+1 round-trip queries to PostgreSQL', 'Use include: { profile: true } or where: { id: { in: ids } }'],
        ['SELECT * on table with 5MB JSON/Text blobs', 'Saturates network I/O and Node.js heap', 'Use explicit select: { id: true, title: true } projection'],
        ['WHERE LOWER(email) = $1 without functional index', 'Forces full sequential table scan', 'Store normalized lowercase emails or add citext / functional index'],
        ['Two separate update() calls for bank transfer', 'Partial failure leaves money deducted but not credited', 'Wrap both updates in await prisma.$transaction([...])'],
      ],
    },
    mistakeVsCorrect: {
      ruleTitle: '1.2 Never run awaited database queries inside a loop (The N+1 Query Bug).',
      mistakeLabel: 'PRISMA (N+1 Query Loop — 101 DB Round-Trips)',
      mistakeLanguage: 'typescript',
      mistakeCode: `const tests = await prisma.test.findMany();
for (const t of tests) {
  // Mistake: Executes a separate SQL query on every iteration!
  t.attempts = await prisma.testAttempt.findMany({ where: { testId: t.id } });
}`,
      correctLabel: 'PRISMA (Single Batched Query with Projection)',
      correctLanguage: 'typescript',
      correctCode: `const tests = await prisma.test.findMany({
  include: {
    attempts: {
      select: { id: true, status: true, score: true, autoSubmitted: true },
    },
  },
});`,
      explanation:
        'Using include or where: { testId: { in: ids } } collapses 101 sequential network round-trips into 1–2 optimized SQL queries.',
    },
    productionCode: {
      title: 'Composite Index & Atomic Prisma Transaction',
      language: 'typescript',
      code: `const result = await prisma.$transaction(async (tx) => {
  await tx.testViolation.deleteMany({ where: { attemptId } });
  return tx.testAttempt.update({
    where: { id: attemptId },
    data: {
      status: 'IN_PROGRESS',
      tabSwitchCount: 0,
      autoSubmitted: false,
      expiresAt: new Date(Date.now() + 60 * 60_000),
    },
  });
});`,
      output: `Transaction committed in 4.2ms • 0 orphan violation rows`,
    },
    keyTakeaways: [
      'Use explicit select projections on list endpoints to avoid loading large text/code columns.',
      'Composite B+ Tree indexes follow the Leftmost Prefix Rule.',
      'Always set connect_timeout and pool_timeout on cloud PostgreSQL connection strings.',
    ],
    seniorTip:
      'Run EXPLAIN (ANALYZE, BUFFERS) on any query taking >20ms in staging to check whether Postgres chose a Seq Scan over an Index Scan.',
    quizQuestions: [
      {
        id: 'db1-q1',
        question: 'What causes the classic N+1 query performance bottleneck in ORMs?',
        options: [
          'Using TypeScript interfaces',
          'Fetching a list of N parent records and then executing a separate DB query inside a loop for each record’s children',
          'Creating a primary key column',
          'Using connection pooling',
        ],
        correctIndex: 1,
        explanation: 'Executing 1 query for N items followed by N individual child queries results in N+1 database round-trips.',
      },
      {
        id: 'db1-q2',
        question: 'How do you guarantee that deleting violations and unlocking a test attempt either both succeed or both roll back?',
        options: [
          'Run them in setTimeout()',
          'Wrap both operations in prisma.$transaction([...])',
          'Use console.log()',
          'Disable foreign keys',
        ],
        correctIndex: 1,
        explanation: 'prisma.$transaction executes the operations inside an atomic PostgreSQL transaction.',
      },
      {
        id: 'db1-q3',
        question: 'Which columns does a composite index on (test_id, user_id) accelerate for equality lookups?',
        options: [
          'Only queries filtering by user_id alone',
          'Queries filtering by (test_id) or by (test_id AND user_id)',
          'Only queries on unrelated tables',
          'Queries sorting by random()',
        ],
        correctIndex: 1,
        explanation: 'By the Leftmost Prefix Rule, INDEX(test_id, user_id) supports lookups on test_id and (test_id, user_id).',
      },
    ],
  },
  {
    id: 'do-1',
    moduleId: 'mod-4',
    moduleTitle: 'Module 4: Docker, CI/CD & Production Deployment',
    trackSlug: 'track-devops',
    trackLabel: 'DevOps & Cloud',
    title: 'Multi-Stage Dockerfiles & Zero-Downtime CI/CD Cheat Sheet',
    duration: '20 mins',
    difficulty: 'Beginner',
    completed: false,
    kind: 'cheat_sheet',
    tags: ['Docker', 'Multi-Stage Build', 'CI/CD', 'Healthcheck'],
    summary:
      'Multi-stage Docker builds separate the heavy TypeScript/Next.js build environment from the minimal production runtime image, shrinking image size by 80% and reducing attack surface.',
    commonMistakesTable: {
      title: '1.1 Common Dockerfile & Container Mistakes',
      headers: ['Dockerfile Line', 'Mistake', 'Production Best Practice'],
      rows: [
        ['COPY . . before COPY package.json', 'Invalidates npm/pnpm install layer cache on every code edit', 'Copy package.json + lockfile first, install, then copy source'],
        ['Running container as root user', 'Container breakout grants host root privileges', 'Run as non-root USER node (UID 1000)'],
        ['Shipping devDependencies & src in image', '800MB+ bloated image with compilers & test runners', 'Use multi-stage build and copy only dist/ + prod deps'],
        ['No HEALTHCHECK or SIGTERM handler', 'Dropped connections during rolling deployments', 'Expose /api/v1/health and call app.enableShutdownHooks()'],
      ],
    },
    mistakeVsCorrect: {
      ruleTitle: '1.2 Order Dockerfile layers from least-frequently changed to most-frequently changed.',
      mistakeLabel: 'DOCKERFILE (Broken Layer Cache & Root User)',
      mistakeLanguage: 'dockerfile',
      mistakeCode: `FROM node:20
WORKDIR /app
COPY . .
# Mistake: Re-downloads all node_modules on every single line edit!
RUN corepack enable && pnpm install
CMD ["node", "dist/main.js"]`,
      correctLabel: 'DOCKERFILE (Multi-Stage + Cached Lockfile + Non-Root)',
      correctLanguage: 'dockerfile',
      correctCode: `FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:20-alpine AS runner
WORKDIR /app
USER node
COPY --from=builder /app/dist ./dist
CMD ["node", "dist/main.js"]`,
      explanation:
        'Copying package.json and pnpm-lock.yaml before source code lets Docker cache the pnpm install layer until dependencies actually change.',
    },
    productionCode: {
      title: 'Docker Compose Healthcheck for NestJS API + PostgreSQL',
      language: 'yaml',
      code: `services:
  api:
    build: .
    ports: ["4000:4000"]
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:4000/api/v1/health"]
      interval: 15s
      timeout: 5s
      retries: 3`,
      output: `Container numu-api-1 -> Healthy (image size: 142MB)`,
    },
    keyTakeaways: [
      'Copy lockfiles and install dependencies before copying application source code.',
      'Use multi-stage builds (builder -> runner) on alpine base images.',
      'Always configure a /health endpoint and graceful SIGTERM shutdown hooks.',
    ],
    seniorTip:
      'Add a .dockerignore file excluding node_modules, .next, dist, and .env so local artifacts never pollute the Docker build context.',
    quizQuestions: [
      {
        id: 'do1-q1',
        question: 'Why should COPY package.json pnpm-lock.yaml ./ come before COPY . . in a Dockerfile?',
        options: [
          'Docker requires alphabetical file ordering',
          'So Docker caches the dependency installation layer unless package.json or the lockfile changes',
          'It disables TypeScript typechecking',
          'It makes the container run as root',
        ],
        correctIndex: 1,
        explanation: 'Docker caches layers top-down; copying lockfiles first avoids reinstalling dependencies on every source code edit.',
      },
      {
        id: 'do1-q2',
        question: 'What is the main benefit of a multi-stage Docker build?',
        options: [
          'It ships compilers and devDependencies into production',
          'It produces a small, secure runtime image containing only compiled output and production dependencies',
          'It replaces PostgreSQL with SQLite',
          'It bypasses HTTPS TLS certificates',
        ],
        correctIndex: 1,
        explanation: 'Multi-stage builds discard build-time toolchains and source files in the final runner stage.',
      },
      {
        id: 'do1-q3',
        question: 'Which user should a production Node.js container run as?',
        options: [
          'root (UID 0) with --privileged',
          'A least-privilege non-root user such as USER node',
          'Guest with writable /etc/passwd',
          'Kernel Ring 0',
        ],
        correctIndex: 1,
        explanation: 'Running as a non-root user limits blast radius if a vulnerability occurs inside the container.',
      },
    ],
  },
];

