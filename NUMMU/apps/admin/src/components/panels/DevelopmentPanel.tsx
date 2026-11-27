'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Laptop,
  FolderGit2,
  Layers,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Code2,
  Table2,
  Award,
  ArrowLeft,
  Clock,
  RotateCcw,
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

const DEV_LESSON_TAG_PREFIX = '__NUMU_LESSONS__:';

interface DevQuizMcq {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface AdminDevLesson {
  id: string;
  title: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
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
  quizQuestions: DevQuizMcq[];
}

function defaultLessonTemplate(title = 'On-Demand Session | Cheat Sheet'): AdminDevLesson {
  return {
    id: `lesson-${Date.now()}`,
    title,
    duration: '15 mins',
    difficulty: 'Beginner',
    kind: 'cheat_sheet',
    tags: ['JavaScript', 'DOM API', 'camelCase'],
    summary:
      'Most JavaScript DOM properties and methods use camelCase naming (starting with a lowercase letter and capitalizing each subsequent word), and element IDs in HTML and JS must match.',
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
      mistakeLabel: 'HTML + JAVASCRIPT (Mistake)',
      mistakeLanguage: 'javascript',
      mistakeCode: `<h1 id="heading">Shopping List</h1>\n\nlet headingEl = document.getElementById("listHeading");\nheadingEl.textContent = "Items Needed";`,
      correctLabel: 'HTML + JAVASCRIPT (Correct)',
      correctLanguage: 'javascript',
      correctCode: `<h1 id="heading">Shopping List</h1>\n\nconst headingEl = document.getElementById("heading");\nif (headingEl) {\n  headingEl.textContent = "Items Needed";\n}`,
      explanation:
        'While accessing an HTML element with the ID using JS, the ID used in the HTML element and the document.getElementById method must be the same.',
    },
    productionCode: {
      title: 'Production Implementation Reference',
      language: 'typescript',
      code: `export function updateHeadingText(id: string, nextText: string) {\n  const el = document.getElementById(id);\n  if (!el) return false;\n  el.textContent = nextText;\n  return true;\n}`,
      output: 'DOM node updated cleanly • 0 runtime errors',
    },
    keyTakeaways: [
      'Always use camelCase for DOM methods: createElement, getElementById, textContent, classList.add.',
      'Ensure the id attribute in HTML matches the exact string passed to document.getElementById().',
    ],
    seniorTip:
      'Prefer textContent over innerHTML when inserting user strings to prevent XSS injection.',
    quizQuestions: [
      {
        id: `dq-${Date.now()}-1`,
        question: 'Which of the following is the valid camelCase JavaScript syntax to select an element by ID?',
        options: [
          'document.GetElementById("app")',
          'document.getElementbyId("app")',
          'document.getElementById("app")',
          'document.getelementbyid("app")',
        ],
        correctIndex: 2,
        explanation: 'JavaScript DOM methods use camelCase: document.getElementById("app").',
      },
    ],
  };
}

function parseModuleLessons(mod: any): { cleanTags: string[]; lessons: AdminDevLesson[] } {
  const rawTags: string[] = Array.isArray(mod?.tags) ? mod.tags : [];
  const cleanTags = rawTags.filter((t) => typeof t === 'string' && !t.startsWith(DEV_LESSON_TAG_PREFIX));
  const encoded = rawTags.find((t) => typeof t === 'string' && t.startsWith(DEV_LESSON_TAG_PREFIX));
  if (encoded) {
    try {
      const parsed = JSON.parse(encoded.slice(DEV_LESSON_TAG_PREFIX.length));
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          cleanTags,
          lessons: parsed.map((item: any, idx: number) => {
            const tmpl = defaultLessonTemplate(item.title || `${mod.title} — Session ${idx + 1}`);
            return {
              ...tmpl,
              ...item,
              id: item.id || `${mod.id}-lesson-${idx + 1}`,
              commonMistakesTable: item.commonMistakesTable || tmpl.commonMistakesTable,
              mistakeVsCorrect: item.mistakeVsCorrect || tmpl.mistakeVsCorrect,
              productionCode: item.productionCode || tmpl.productionCode,
              keyTakeaways: Array.isArray(item.keyTakeaways) ? item.keyTakeaways : tmpl.keyTakeaways,
              quizQuestions: Array.isArray(item.quizQuestions) ? item.quizQuestions : tmpl.quizQuestions,
            };
          }),
        };
      }
    } catch {
      // fallback below
    }
  }
  return {
    cleanTags,
    lessons: [defaultLessonTemplate(`${mod?.title || 'Module'} | Cheat Sheet`)],
  };
}

export function DevelopmentPanel({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [activeTab, setActiveTab] = useState<'modules' | 'projects' | 'tracks'>('modules');
  const [loading, setLoading] = useState(true);

  const [tracks, setTracks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);

  // Module Modal (Create / Edit Module Container)
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<any | null>(null);
  const [savingModule, setSavingModule] = useState(false);
  const [moduleTrackId, setModuleTrackId] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDuration, setModuleDuration] = useState('45 mins');
  const [moduleDifficulty, setModuleDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [moduleTagsText, setModuleTagsText] = useState('React, Next.js, TypeScript');

  // Full-Page Cheat Sheet & Lesson Studio
  const [lessonStudioOpen, setLessonStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'cheat_sheet' | 'code_compare' | 'quiz'>('cheat_sheet');
  const [targetModule, setTargetModule] = useState<any | null>(null);
  const [editingLessonIdx, setEditingLessonIdx] = useState<number>(-1);
  const [savingLesson, setSavingLesson] = useState(false);

  // Lesson Studio Form State
  const [lessonId, setLessonId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('15 mins');
  const [lessonDifficulty, setLessonDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [lessonKind, setLessonKind] = useState<'cheat_sheet' | 'practice'>('cheat_sheet');
  const [lessonTagsText, setLessonTagsText] = useState('DOM API, camelCase, JavaScript');
  const [lessonSummary, setLessonSummary] = useState('');
  const [tableTitle, setTableTitle] = useState('');
  const [tableHeadersText, setTableHeadersText] = useState('Code | Mistake | Correct Syntax');
  const [tableRowsText, setTableRowsText] = useState('');
  const [ruleTitle, setRuleTitle] = useState('');
  const [mistakeLabel, setMistakeLabel] = useState('HTML + JAVASCRIPT');
  const [mistakeCode, setMistakeCode] = useState('');
  const [correctLabel, setCorrectLabel] = useState('HTML + JAVASCRIPT');
  const [correctCode, setCorrectCode] = useState('');
  const [compareExplanation, setCompareExplanation] = useState('');
  const [prodTitle, setProdTitle] = useState('');
  const [prodLang, setProdLang] = useState('typescript');
  const [prodCode, setProdCode] = useState('');
  const [prodOutput, setProdOutput] = useState('');
  const [takeawaysText, setTakeawaysText] = useState('');
  const [seniorTip, setSeniorTip] = useState('');
  const [quizList, setQuizList] = useState<DevQuizMcq[]>([]);

  // Project Modal State
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectSlug, setProjectSlug] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectTrackId, setProjectTrackId] = useState('');
  const [projectStage, setProjectStage] = useState('planning');
  const [projectSprints, setProjectSprints] = useState(5);
  const [projectTechStack, setProjectTechStack] = useState('Next.js, TypeScript, PostgreSQL, Prisma');
  const [projectRepoUrl, setProjectRepoUrl] = useState('');
  const [projectDemoUrl, setProjectDemoUrl] = useState('');
  const [projectXp, setProjectXp] = useState(400);
  const [milestonesText, setMilestonesText] = useState(
    'Setup schema\nAuth implementation\nFeature build\nTesting & review\nDeployment',
  );

  // Track Modal State
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [savingTrack, setSavingTrack] = useState(false);
  const [trackTitle, setTrackTitle] = useState('');
  const [trackSlug, setTrackSlug] = useState('');
  const [trackDesc, setTrackDesc] = useState('');
  const [trackIcon, setTrackIcon] = useState('Monitor');
  const [trackColor, setTrackColor] = useState('emerald');
  const [trackOrder, setTrackOrder] = useState(1);

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'project' | 'track' | 'module';
    item: any;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [tRes, pRes] = await Promise.allSettled([
        adminApi.getDevTracks(),
        adminApi.getDevProjects(),
      ]);

      if (tRes.status === 'fulfilled') {
        const tList = tRes.value || [];
        setTracks(tList);
        if (tList.length > 0 && !projectTrackId) {
          setProjectTrackId(tList[0].id);
          setModuleTrackId(tList[0].id);
        }
      }
      if (pRes.status === 'fulfilled') setProjects(pRes.value || []);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load development track data', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify, projectTrackId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allModulesFlat = useMemo(() => {
    const list: Array<{ module: any; track: any; cleanTags: string[]; lessons: AdminDevLesson[] }> = [];
    tracks.forEach((tr) => {
      (tr.modules || []).forEach((m: any) => {
        const parsed = parseModuleLessons(m);
        list.push({
          module: m,
          track: tr,
          cleanTags: parsed.cleanTags,
          lessons: parsed.lessons,
        });
      });
    });
    return list;
  }, [tracks]);

  const totalLessonsCount = allModulesFlat.reduce((acc, m) => acc + m.lessons.length, 0);

  // ── Seed Default Handler ──
  const handleSeedDefault = async () => {
    try {
      setLoading(true);
      await adminApi.seedDevCurriculum();
      onNotify('Default Development tracks, modules, cheat sheets & capstones synced!');
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to seed development curriculum', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ── Module Create / Edit Handlers ──
  const openCreateModule = (defaultTrId?: string) => {
    setEditingModule(null);
    setModuleTrackId(defaultTrId || tracks[0]?.id || '');
    setModuleTitle('');
    setModuleDuration('45 mins');
    setModuleDifficulty('MEDIUM');
    setModuleTagsText('React, Next.js, TypeScript');
    setModuleModalOpen(true);
  };

  const openEditModule = (mod: any) => {
    const parsed = parseModuleLessons(mod);
    setEditingModule(mod);
    setModuleTrackId(mod.trackId || tracks[0]?.id || '');
    setModuleTitle(mod.title || '');
    setModuleDuration(mod.duration || '45 mins');
    setModuleDifficulty((mod.difficulty || 'MEDIUM').toUpperCase());
    setModuleTagsText(parsed.cleanTags.join(', '));
    setModuleModalOpen(true);
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleTitle.trim() || !moduleTrackId) return;
    const cleanTags = moduleTagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      setSavingModule(true);
      if (editingModule) {
        const existingLessons = parseModuleLessons(editingModule).lessons;
        await adminApi.updateDevModule(editingModule.id, {
          trackId: moduleTrackId,
          title: moduleTitle.trim(),
          duration: moduleDuration.trim() || '45 mins',
          difficulty: moduleDifficulty as Difficulty,
          totalLessons: existingLessons.length,
          tags: [...cleanTags, DEV_LESSON_TAG_PREFIX + JSON.stringify(existingLessons)],
        });
        onNotify(`Module "${moduleTitle.trim()}" updated!`);
      } else {
        const initialLesson = defaultLessonTemplate(`${moduleTitle.trim()} | Cheat Sheet`);
        await adminApi.createDevModule({
          trackId: moduleTrackId,
          title: moduleTitle.trim(),
          duration: moduleDuration.trim() || '45 mins',
          difficulty: moduleDifficulty as Difficulty,
          totalLessons: 1,
          tags: [...cleanTags, DEV_LESSON_TAG_PREFIX + JSON.stringify([initialLesson])],
        });
        onNotify(`Module "${moduleTitle.trim()}" created with initial cheat sheet!`);
      }
      setModuleModalOpen(false);
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save module', 'error');
    } finally {
      setSavingModule(false);
    }
  };

  // ── Full-Page Cheat Sheet & Lesson Studio Handlers ──

  const openLessonStudio = (modEntry: { module: any; cleanTags: string[]; lessons: AdminDevLesson[] }, lessonIdx: number) => {
    setTargetModule(modEntry);
    setEditingLessonIdx(lessonIdx);
    setStudioTab('cheat_sheet');

    const lesson =
      lessonIdx >= 0 && modEntry.lessons[lessonIdx]
        ? modEntry.lessons[lessonIdx]!
        : defaultLessonTemplate(`${modEntry.module.title} | Session #${modEntry.lessons.length + 1}`);

    setLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonDuration(lesson.duration || '15 mins');
    setLessonDifficulty(lesson.difficulty || 'Beginner');
    setLessonKind(lesson.kind || 'cheat_sheet');
    setLessonTagsText((lesson.tags || []).join(', '));
    setLessonSummary(lesson.summary);
    setTableTitle(lesson.commonMistakesTable.title);
    setTableHeadersText(lesson.commonMistakesTable.headers.join(' | '));
    setTableRowsText(lesson.commonMistakesTable.rows.map((r) => r.join(' | ')).join('\n'));
    setRuleTitle(lesson.mistakeVsCorrect.ruleTitle);
    setMistakeLabel(lesson.mistakeVsCorrect.mistakeLabel);
    setMistakeCode(lesson.mistakeVsCorrect.mistakeCode);
    setCorrectLabel(lesson.mistakeVsCorrect.correctLabel);
    setCorrectCode(lesson.mistakeVsCorrect.correctCode);
    setCompareExplanation(lesson.mistakeVsCorrect.explanation);
    setProdTitle(lesson.productionCode.title);
    setProdLang(lesson.productionCode.language);
    setProdCode(lesson.productionCode.code);
    setProdOutput(lesson.productionCode.output);
    setTakeawaysText((lesson.keyTakeaways || []).join('\n'));
    setSeniorTip(lesson.seniorTip || '');
    setQuizList(lesson.quizQuestions || []);

    setLessonStudioOpen(true);
  };

  const handleSaveLessonStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetModule || !lessonTitle.trim()) return;

    const updatedLesson: AdminDevLesson = {
      id: lessonId || `lesson-${Date.now()}`,
      title: lessonTitle.trim(),
      duration: lessonDuration.trim() || '15 mins',
      difficulty: lessonDifficulty,
      kind: lessonKind,
      tags: lessonTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      summary: lessonSummary.trim(),
      commonMistakesTable: {
        title: tableTitle.trim() || '1.1 Most of the properties and methods should follow standard syntax.',
        headers: tableHeadersText
          .split('|')
          .map((h) => h.trim())
          .filter(Boolean),
        rows: tableRowsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => l.split('|').map((c) => c.trim())),
      },
      mistakeVsCorrect: {
        ruleTitle: ruleTitle.trim() || '1.2 Compare Mistake vs Correct Implementation',
        mistakeLabel: mistakeLabel.trim() || 'MISTAKE',
        mistakeLanguage: prodLang || 'javascript',
        mistakeCode,
        correctLabel: correctLabel.trim() || 'CORRECT',
        correctLanguage: prodLang || 'javascript',
        correctCode,
        explanation: compareExplanation.trim(),
      },
      productionCode: {
        title: prodTitle.trim() || 'Production Reference Implementation',
        language: prodLang.trim() || 'typescript',
        code: prodCode,
        output: prodOutput.trim(),
      },
      keyTakeaways: takeawaysText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      seniorTip: seniorTip.trim(),
      quizQuestions: quizList,
    };

    const nextLessons = [...targetModule.lessons];
    if (editingLessonIdx >= 0 && editingLessonIdx < nextLessons.length) {
      nextLessons[editingLessonIdx] = updatedLesson;
    } else {
      nextLessons.push(updatedLesson);
    }

    try {
      setSavingLesson(true);
      await adminApi.updateDevModule(targetModule.module.id, {
        totalLessons: nextLessons.length,
        tags: [...targetModule.cleanTags, DEV_LESSON_TAG_PREFIX + JSON.stringify(nextLessons)],
      });
      onNotify(`Saved session "${updatedLesson.title}" in ${targetModule.module.title}!`);
      setLessonStudioOpen(false);
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save cheat sheet session', 'error');
    } finally {
      setSavingLesson(false);
    }
  };

  const handleDeleteLesson = async (
    modEntry: { module: any; cleanTags: string[]; lessons: AdminDevLesson[] },
    lessonIdx: number,
  ) => {
    const nextLessons = modEntry.lessons.filter((_, idx) => idx !== lessonIdx);
    try {
      await adminApi.updateDevModule(modEntry.module.id, {
        totalLessons: nextLessons.length,
        tags: [...modEntry.cleanTags, DEV_LESSON_TAG_PREFIX + JSON.stringify(nextLessons)],
      });
      onNotify('Session removed from module');
      await loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to remove session', 'error');
    }
  };

  // ── Project & Track Handlers ──

  const handleOpenNewProject = () => {
    setEditingProjectId(null);
    setProjectTitle('');
    setProjectSlug('');
    setProjectDesc('');
    setProjectStage('planning');
    setProjectSprints(5);
    setProjectTechStack('Next.js, TypeScript, PostgreSQL, Tailwind');
    setProjectRepoUrl('');
    setProjectDemoUrl('');
    setProjectXp(400);
    setMilestonesText(
      'Setup database & schema\nImplement JWT auth\nBuild primary feature UI\nAdd unit & integration tests\nDeploy to production',
    );
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTitle || !projectSlug) return;
    try {
      setSavingProject(true);
      const techArray = projectTechStack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const milestoneList = milestonesText
        .split('\n')
        .map((m) => m.trim())
        .filter(Boolean);

      if (editingProjectId) {
        await adminApi.updateDevProject(editingProjectId, {
          title: projectTitle,
          description: projectDesc,
          trackId: projectTrackId || undefined,
          stage: projectStage,
          totalSprints: Number(projectSprints),
          techStack: techArray,
          starterRepoUrl: projectRepoUrl || undefined,
          demoUrl: projectDemoUrl || undefined,
          xpReward: Number(projectXp),
        });
        onNotify('Capstone project updated successfully!');
      } else {
        await adminApi.createDevProject({
          title: projectTitle,
          slug: projectSlug,
          description: projectDesc,
          trackId: projectTrackId || undefined,
          stage: projectStage,
          totalSprints: Number(projectSprints),
          techStack: techArray,
          starterRepoUrl: projectRepoUrl || undefined,
          demoUrl: projectDemoUrl || undefined,
          xpReward: Number(projectXp),
          milestones: milestoneList,
        });
        onNotify('New capstone project created successfully!');
      }
      setProjectModalOpen(false);
      void loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save project', 'error');
    } finally {
      setSavingProject(false);
    }
  };

  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackTitle || !trackSlug) return;
    try {
      setSavingTrack(true);
      await adminApi.createDevTrack({
        title: trackTitle,
        slug: trackSlug,
        description: trackDesc,
        icon: trackIcon,
        colorTone: trackColor,
        order: Number(trackOrder),
      });
      onNotify('Development track created successfully!');
      setTrackModalOpen(false);
      void loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to create track', 'error');
    } finally {
      setSavingTrack(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'project') {
        await adminApi.deleteDevProject(deleteTarget.item.id);
        onNotify('Capstone project deleted');
      } else if (deleteTarget.type === 'module') {
        await adminApi.deleteDevModule(deleteTarget.item.id);
        onNotify('Module deleted');
      } else {
        await adminApi.deleteDevTrack(deleteTarget.item.id);
        onNotify('Development track deleted');
      }
      setDeleteTarget(null);
      void loadData();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete', 'error');
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // FULL-PAGE DEVELOPMENT CHEAT SHEET & LESSON STUDIO
  // ══════════════════════════════════════════════════════════════════════════
  if (lessonStudioOpen && targetModule) {
    return (
      <form onSubmit={handleSaveLessonStudio} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLessonStudioOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Development Modules</span>
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                {editingLessonIdx >= 0
                  ? `Edit Cheat Sheet Session: ${lessonTitle}`
                  : `New Cheat Sheet Session in ${targetModule.module.title}`}
              </h2>
              <p className="text-[11px] text-slate-500">
                Author the Common Mistakes table, Mistake vs. Correct code boxes, Production Reference snippet, and Quiz for the student timeline reader.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => setLessonStudioOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={CheckCircle2} loading={savingLesson}>
              Save Cheat Sheet Session
            </Button>
          </div>
        </div>

        {/* Studio Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setStudioTab('cheat_sheet')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studioTab === 'cheat_sheet'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            1. Session Info &amp; Common Mistakes Table
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('code_compare')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              studioTab === 'code_compare'
                ? 'bg-[#0b5c39] text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            2. Mistake vs. Correct Code &amp; Production Reference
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
            3. Session Verification Quiz ({quizList.length})
          </button>
        </div>

        {studioTab === 'cheat_sheet' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <FormField label="Session Title" className="md:col-span-2" required>
                <Input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="On-Demand Session | Cheat Sheet"
                  required
                />
              </FormField>
              <FormField label="Session Type">
                <select
                  value={lessonKind}
                  onChange={(e) => setLessonKind(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                >
                  <option value="cheat_sheet">Cheat Sheet (Book Icon)</option>
                  <option value="practice">Coding Practice (Code Icon)</option>
                </select>
              </FormField>
              <FormField label="Duration">
                <Input
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(e.target.value)}
                  placeholder="15 mins"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Difficulty">
                <select
                  value={lessonDifficulty}
                  onChange={(e) => setLessonDifficulty(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </FormField>
              <FormField label="Tags (comma separated)">
                <Input
                  value={lessonTagsText}
                  onChange={(e) => setLessonTagsText(e.target.value)}
                  placeholder="DOM API, camelCase, HTML IDs, JavaScript"
                />
              </FormField>
            </div>

            <FormField label="1.1 Rule Explanation / Summary" required>
              <Textarea
                rows={3}
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                required
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="1.1 Table Rule Title">
                <Input
                  value={tableTitle}
                  onChange={(e) => setTableTitle(e.target.value)}
                  placeholder="1.1 Most of the JS properties and methods should be in the Camel case."
                />
              </FormField>
              <FormField label="Table Column Headers (pipe | separated)">
                <Input
                  value={tableHeadersText}
                  onChange={(e) => setTableHeadersText(e.target.value)}
                  placeholder="Code | Mistake | Correct Syntax"
                />
              </FormField>
            </div>

            {/* Interactive Visual Blue-Header Cheat Sheet Table Builder */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700">
                  Interactive Blue-Header Cheat Sheet Table (Live Student Preview &amp; Editor)
                </span>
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
                      i === 0 ? 'element.Method()' : i === 1 ? 'M in Uppercase' : 'element.method()',
                    ).join(' | ');
                    setTableRowsText((prev) => (prev.trim() ? `${prev.trim()}\n${newRow}` : newRow));
                  }}
                >
                  Add Table Row
                </Button>
              </div>

              <EditableComparisonTable
                headersText={tableHeadersText}
                rowsText={tableRowsText}
                onRowsTextChange={setTableRowsText}
                theme="blue"
              />
            </div>
          </div>
        )}

        {studioTab === 'code_compare' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
            <FormField label="1.2 Rule Heading">
              <Input
                value={ruleTitle}
                onChange={(e) => setRuleTitle(e.target.value)}
                placeholder="1.2 The ID should be the same in both the HTML and JS."
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200">
                <FormField label="1.2.1 Mistake Badge Label">
                  <Input
                    value={mistakeLabel}
                    onChange={(e) => setMistakeLabel(e.target.value)}
                    placeholder="HTML + JAVASCRIPT"
                  />
                </FormField>
                <FormField label="1.2.1 Mistake Code Snippet">
                  <Textarea
                    rows={6}
                    value={mistakeCode}
                    onChange={(e) => setMistakeCode(e.target.value)}
                    className="font-mono text-xs bg-[#222738] text-rose-100"
                  />
                </FormField>
              </div>

              <div className="space-y-2 p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                <FormField label="1.2.2 Correct Badge Label">
                  <Input
                    value={correctLabel}
                    onChange={(e) => setCorrectLabel(e.target.value)}
                    placeholder="HTML + JAVASCRIPT (Correct)"
                  />
                </FormField>
                <FormField label="1.2.2 Correct Code Snippet">
                  <Textarea
                    rows={6}
                    value={correctCode}
                    onChange={(e) => setCorrectCode(e.target.value)}
                    className="font-mono text-xs bg-[#141e2e] text-emerald-100"
                  />
                </FormField>
              </div>
            </div>

            <FormField label="Explanation Below Code Comparison">
              <Textarea
                rows={2}
                value={compareExplanation}
                onChange={(e) => setCompareExplanation(e.target.value)}
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              <FormField label="2. Production Code Title">
                <Input value={prodTitle} onChange={(e) => setProdTitle(e.target.value)} />
              </FormField>
              <FormField label="Language">
                <Input value={prodLang} onChange={(e) => setProdLang(e.target.value)} />
              </FormField>
            </div>

            <FormField label="Production Reference Code">
              <Textarea
                rows={6}
                value={prodCode}
                onChange={(e) => setProdCode(e.target.value)}
                className="font-mono text-xs bg-slate-950 text-emerald-200"
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="3. Key Engineering Takeaways (One per line)">
                <Textarea
                  rows={3}
                  value={takeawaysText}
                  onChange={(e) => setTakeawaysText(e.target.value)}
                />
              </FormField>
              <FormField label="Senior Engineer Code Review Tip">
                <Textarea
                  rows={3}
                  value={seniorTip}
                  onChange={(e) => setSeniorTip(e.target.value)}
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
                  Session Verification Quiz ({quizList.length} Questions)
                </h3>
                <p className="text-xs text-slate-500">
                  Passing this quiz marks the session green on the student&apos;s left progress timeline.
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
                      id: `dq-${Date.now()}-${prev.length + 1}`,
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
                  <div className="flex items-center justify-between">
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
                    placeholder="Question prompt..."
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {[0, 1, 2, 3].map((optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`dev-correct-${mq.id}`}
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
                    placeholder="Explanation..."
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
        title="Full-Stack Development Track & Cheat Sheet Studio"
        subtitle="Manage guided modules, NxtWave-style cheat sheets (Mistake vs. Correct code tables), capstones, and tracks for /dashboard/development."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" icon={RotateCcw} onClick={handleSeedDefault}>
              Sync Default Cheat Sheets
            </Button>
            {activeTab === 'modules' && (
              <Button icon={Plus} onClick={() => openCreateModule()}>
                New Learning Module
              </Button>
            )}
            {activeTab === 'projects' && (
              <Button icon={Plus} onClick={handleOpenNewProject}>
                Create Capstone Project
              </Button>
            )}
            {activeTab === 'tracks' && (
              <Button icon={Plus} onClick={() => setTrackModalOpen(true)}>
                Add Tech Track
              </Button>
            )}
          </div>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={BookOpen}
          label="Modules & Cheat Sheet Sessions"
          value={`${allModulesFlat.length} Modules (${totalLessonsCount} Sessions)`}
          sublabel="Live in student left progress timeline"
        />
        <StatCard
          icon={FolderGit2}
          label="Capstone Projects"
          value={projects.length}
          sublabel="Active in student development hub"
        />
        <StatCard
          icon={Layers}
          label="Curriculum Tracks"
          value={tracks.length}
          sublabel="Frontend, Backend, DB, Cloud..."
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('modules')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'modules'
              ? 'bg-[#0b5c39] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Learning Modules &amp; Cheat Sheets ({totalLessonsCount})</span>
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'projects'
              ? 'bg-[#0b5c39] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FolderGit2 className="w-3.5 h-3.5" />
          <span>Capstone Projects ({projects.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('tracks')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'tracks'
              ? 'bg-[#0b5c39] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Curriculum Tracks ({tracks.length})</span>
        </button>
      </div>

      {/* ── Tab 1: Guided Modules & Cheat Sheet Sessions ── */}
      {activeTab === 'modules' && (
        <div className="space-y-4">
          {allModulesFlat.length === 0 ? (
            <div className="p-12 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">
                No development modules or cheat sheet sessions found. Click &ldquo;Sync Default Cheat Sheets&rdquo; to populate.
              </p>
              <Button size="sm" icon={Sparkles} onClick={handleSeedDefault}>
                Seed Default Development Modules &amp; Cheat Sheets
              </Button>
            </div>
          ) : (
            allModulesFlat.map((entry) => (
              <div
                key={entry.module.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">
                      <BookOpen className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{entry.module.title}</h4>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {entry.track.title}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          • {entry.module.duration} • {entry.module.difficulty}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1">
                        {entry.cleanTags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Edit3}
                      onClick={() => openEditModule(entry.module)}
                    >
                      Edit Module
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Plus}
                      onClick={() => openLessonStudio(entry, -1)}
                    >
                      Add Session / Cheat Sheet
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={Trash2}
                      onClick={() => setDeleteTarget({ type: 'module', item: entry.module })}
                    />
                  </div>
                </div>

                {/* Sessions / Cheat Sheets inside Module */}
                <div className="divide-y divide-slate-100 p-2 sm:p-4 space-y-1">
                  {entry.lessons.map((les, lIdx) => (
                    <div
                      key={les.id}
                      className="p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span className="text-xs font-mono font-bold text-slate-400 w-5 mt-0.5">
                          {lIdx + 1}.
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openLessonStudio(entry, lIdx)}
                              className="text-xs font-bold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                            >
                              {les.title}
                            </button>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              {les.kind === 'practice' ? 'Coding Practice' : 'Cheat Sheet'}
                            </span>
                            <span className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 text-slate-400" />
                              {les.duration}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              {les.commonMistakesTable.rows.length} Table Rows • {les.quizQuestions.length} Quiz MCQs
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {les.summary}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Edit3}
                          onClick={() => openLessonStudio(entry, lIdx)}
                        >
                          Cheat Sheet Studio
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={ExternalLink}
                          onClick={() =>
                            window.open(
                              `http://localhost:3000/dashboard/development/${entry.track.slug || 'track-fe'}?q=${encodeURIComponent(les.id)}`,
                              '_blank',
                            )
                          }
                          title="Preview in Student Reader"
                        />
                        {entry.lessons.length > 1 && (
                          <Button
                            size="sm"
                            variant="danger"
                            icon={Trash2}
                            onClick={() => void handleDeleteLesson(entry, lIdx)}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Tab 2: Capstone Projects List ── */}
      {activeTab === 'projects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.length === 0 ? (
            <div className="col-span-2 p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
              No capstone projects created yet. Click &ldquo;Create Capstone Project&rdquo; to add one.
            </div>
          ) : (
            projects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between hover:border-slate-300 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                        {proj.track?.title || 'Fullstack'}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1.5">{proj.title}</h4>
                    </div>
                    <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                      +{proj.xpReward} XP
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                    {proj.description}
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap mb-4">
                    {proj.techStack?.map((t: string) => (
                      <span
                        key={t}
                        className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3 mb-4 space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Sprint Deliverables ({proj.milestones?.length || 0})
                    </div>
                    {proj.milestones?.slice(0, 3).map((m: any) => (
                      <div key={m.id} className="flex items-center gap-1.5 text-xs text-slate-700 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="truncate">{m.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <span className="text-[11px] text-slate-400 font-mono">
                    Total Sprints: {proj.totalSprints}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditingProjectId(proj.id);
                        setProjectTitle(proj.title);
                        setProjectSlug(proj.slug);
                        setProjectDesc(proj.description);
                        setProjectTrackId(proj.trackId || '');
                        setProjectStage(proj.stage);
                        setProjectSprints(proj.totalSprints);
                        setProjectTechStack(proj.techStack?.join(', ') || '');
                        setProjectRepoUrl(proj.starterRepoUrl || '');
                        setProjectDemoUrl(proj.demoUrl || '');
                        setProjectXp(proj.xpReward);
                        setMilestonesText(proj.milestones?.map((m: any) => m.title).join('\n') || '');
                        setProjectModalOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={Trash2}
                      onClick={() => setDeleteTarget({ type: 'project', item: proj })}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Tab 3: Curriculum Tracks List ── */}
      {activeTab === 'tracks' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100 overflow-hidden">
          {tracks.map((track) => (
            <div key={track.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-700 shrink-0">
                  <Laptop className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900">{track.title}</h4>
                    <span className="text-[10px] font-mono text-slate-400">/{track.slug}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{track.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  {track.projects?.length || 0} projects • {track.modules?.length || 0} modules
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => {
                    setActiveTab('modules');
                    openCreateModule(track.id);
                  }}
                >
                  Add Module
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={Trash2}
                  onClick={() => setDeleteTarget({ type: 'track', item: track })}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal: Create / Edit Module ── */}
      <Modal
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        title={editingModule ? 'Edit Learning Module' : 'Create Learning Module'}
        subtitle="Modules group cheat sheet sessions on the student's left progress timeline"
      >
        <form onSubmit={handleSaveModule} className="space-y-4">
          <FormField label="Parent Curriculum Track" required>
            <select
              value={moduleTrackId}
              onChange={(e) => setModuleTrackId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
              required
            >
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Module Title" required>
            <Input
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder="e.g. Module 1: DOM, React & Next.js Fundamentals"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Difficulty">
              <select
                value={moduleDifficulty}
                onChange={(e) => setModuleDifficulty(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
              >
                <option value="EASY">Beginner</option>
                <option value="MEDIUM">Intermediate</option>
                <option value="HARD">Advanced</option>
              </select>
            </FormField>
            <FormField label="Estimated Duration">
              <Input
                value={moduleDuration}
                onChange={(e) => setModuleDuration(e.target.value)}
                placeholder="45 mins"
              />
            </FormField>
          </div>

          <FormField label="Tech Tags (comma separated)">
            <Input
              value={moduleTagsText}
              onChange={(e) => setModuleTagsText(e.target.value)}
              placeholder="React, Next.js, TypeScript"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModuleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingModule}>
              {editingModule ? 'Update Module' : 'Create Module'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Create / Edit Capstone Project ── */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title={editingProjectId ? 'Edit Capstone Project' : 'Create Capstone Project'}
        subtitle="Configure the fullstack project requirements, deliverables, and student XP reward"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Project Title" required>
              <Input
                value={projectTitle}
                onChange={(e) => {
                  setProjectTitle(e.target.value);
                  if (!editingProjectId) {
                    setProjectSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                placeholder="Fullstack AI Code Reviewer SaaS"
                required
              />
            </FormField>

            <FormField label="URL Slug" required>
              <Input
                value={projectSlug}
                onChange={(e) => setProjectSlug(e.target.value)}
                placeholder="fullstack-ai-code-reviewer"
                required
              />
            </FormField>
          </div>

          <FormField label="Associated Curriculum Track" required>
            <select
              value={projectTrackId}
              onChange={(e) => setProjectTrackId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
              required
            >
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Description & Overview" required>
            <Textarea
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              rows={3}
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Tech Stack (comma separated)">
              <Input
                value={projectTechStack}
                onChange={(e) => setProjectTechStack(e.target.value)}
              />
            </FormField>

            <FormField label="Completion XP Reward">
              <Input
                type="number"
                value={projectXp}
                onChange={(e) => setProjectXp(Number(e.target.value))}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Starter GitHub Template URL">
              <Input value={projectRepoUrl} onChange={(e) => setProjectRepoUrl(e.target.value)} />
            </FormField>

            <FormField label="Live Demo URL">
              <Input value={projectDemoUrl} onChange={(e) => setProjectDemoUrl(e.target.value)} />
            </FormField>
          </div>

          {!editingProjectId && (
            <FormField label="Sprint Deliverable Milestones (one per line)">
              <Textarea
                value={milestonesText}
                onChange={(e) => setMilestonesText(e.target.value)}
                rows={4}
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setProjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingProject}>
              {editingProjectId ? 'Update Project' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Add Track ── */}
      <Modal
        open={trackModalOpen}
        onClose={() => setTrackModalOpen(false)}
        title="Add Development Curriculum Track"
        subtitle="Create a new specialization track for students"
      >
        <form onSubmit={handleSaveTrack} className="space-y-4">
          <FormField label="Track Title" required>
            <Input
              value={trackTitle}
              onChange={(e) => {
                setTrackTitle(e.target.value);
                setTrackSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
              }}
              required
            />
          </FormField>

          <FormField label="Slug" required>
            <Input
              value={trackSlug}
              onChange={(e) => setTrackSlug(e.target.value)}
              required
            />
          </FormField>

          <FormField label="Description">
            <Textarea
              value={trackDesc}
              onChange={(e) => setTrackDesc(e.target.value)}
              rows={2}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setTrackModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingTrack}>
              Create Track
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteTarget?.type}?`}
        description={`Are you sure you want to permanently delete "${deleteTarget?.item?.title}"?`}
      />
    </div>
  );
}
