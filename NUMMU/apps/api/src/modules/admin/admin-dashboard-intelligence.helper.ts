import {
  ContentStatus,
  NotificationCategory,
  NotificationTag,
  OrganizationRole,
  Role,
  SubmissionStatus,
  SubmissionVerdict,
  TestAttemptStatus,
} from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';

export interface DashboardIntelligenceQuery {
  days?: number;
  batchId?: string;
  gradYear?: number;
  scopedUserIds?: string[] | null;
}

export async function computeDashboardIntelligence(
  prisma: PrismaService,
  query: DashboardIntelligenceQuery,
) {
  const days = [7, 30, 90].includes(Number(query.days)) ? Number(query.days) : 30;
  const now = new Date();
  const windowStart = new Date(now.getTime() - days * 86_400_000);
  const prevWindowStart = new Date(now.getTime() - days * 2 * 86_400_000);

  // 1. Resolve filtered student cohort
  const studentWhere: any = { role: Role.STUDENT };
  if (query.scopedUserIds !== null && query.scopedUserIds !== undefined) {
    studentWhere.id = { in: query.scopedUserIds };
  }
  if (query.batchId) {
    studentWhere.organizationMembers = {
      some: { organizationId: query.batchId, role: OrganizationRole.MEMBER },
    };
  }
  if (query.gradYear) {
    studentWhere.profile = { gradYear: query.gradYear };
  }

  const [
    students,
    gradYearsRaw,
    batches,
    totalDsaProblems,
    totalCoreQuestions,
    totalSysQuestions,
    totalDevProjects,
    totalDevModules,
    publishedTests,
  ] = await Promise.all([
    prisma.user.findMany({
      where: studentWhere,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        isActive: true,
        profile: { select: { college: true, gradYear: true } },
        organizationMembers: {
          select: { organizationId: true },
        },
      },
    }),
    prisma.profile.findMany({
      where: { gradYear: { not: null } },
      select: { gradYear: true },
      distinct: ['gradYear'],
    }),
    prisma.organization.findMany({
      where: query.batchId ? { id: query.batchId } : {},
      include: {
        members: {
          include: {
            user: {
              select: { id: true, role: true, isActive: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.problem.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.coreQuestion.count(),
    prisma.systemDesignQuestion.count(),
    prisma.devProject.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.devModule.count(),
    prisma.test.findMany({
      where: { status: ContentStatus.PUBLISHED },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        title: true,
        slug: true,
        totalMarks: true,
        passPercentage: true,
        durationMinutes: true,
        maxTabSwitches: true,
        startTime: true,
        endTime: true,
        createdAt: true,
      },
    }),
  ]);

  const studentIds = students.map((s) => s.id);
  const totalStudentsCount = studentIds.length;

  // Fetch activity within 2x window for delta comparison + overall totals for funnel/bottlenecks
  const [recentSubmissions, allStudentSubmissions, recentAttempts, recentXpEvents, allTrackXpEvents] =
    await Promise.all([
      prisma.submission.findMany({
        where: {
          ...(studentIds.length > 0 || query.batchId || query.gradYear
            ? { userId: { in: studentIds } }
            : {}),
          createdAt: { gte: prevWindowStart },
        },
        select: {
          id: true,
          userId: true,
          problemId: true,
          language: true,
          status: true,
          verdict: true,
          runtimeMs: true,
          createdAt: true,
        },
      }),
      prisma.submission.findMany({
        where:
          studentIds.length > 0 || query.batchId || query.gradYear
            ? { userId: { in: studentIds } }
            : {},
        select: {
          userId: true,
          problemId: true,
          language: true,
          status: true,
          verdict: true,
          runtimeMs: true,
          problem: {
            select: { id: true, title: true, slug: true, difficulty: true },
          },
        },
      }),
      prisma.testAttempt.findMany({
        where: {
          ...(studentIds.length > 0 || query.batchId || query.gradYear
            ? { userId: { in: studentIds } }
            : {}),
        },
        orderBy: { startedAt: 'desc' },
        select: {
          id: true,
          testId: true,
          userId: true,
          status: true,
          score: true,
          percentage: true,
          passed: true,
          tabSwitchCount: true,
          fullscreenExitCount: true,
          autoSubmitted: true,
          startedAt: true,
          submittedAt: true,
          user: { select: { id: true, name: true, username: true, email: true } },
          test: { select: { id: true, title: true, totalMarks: true, maxTabSwitches: true } },
        },
      }),
      prisma.xpTransaction.findMany({
        where: {
          ...(studentIds.length > 0 || query.batchId || query.gradYear
            ? { userId: { in: studentIds } }
            : {}),
          createdAt: { gte: prevWindowStart },
        },
        select: {
          userId: true,
          eventType: true,
          sourceType: true,
          sourceId: true,
          createdAt: true,
        },
      }),
      prisma.xpTransaction.findMany({
        where: {
          ...(studentIds.length > 0 || query.batchId || query.gradYear
            ? { userId: { in: studentIds } }
            : {}),
          sourceType: {
            in: ['CORE_CS', 'CORE_TOPIC', 'CORE_QUESTION', 'SYSTEM_DESIGN', 'DEVELOPMENT'],
          },
        },
        select: {
          userId: true,
          eventType: true,
          sourceType: true,
          sourceId: true,
        },
      }),
    ]);

  // ── 1. Time-Series Daily Buckets & Period-over-Period Deltas ──
  const bucketMap = new Map<
    string,
    {
      date: string;
      label: string;
      activeSet: Set<string>;
      submissions: number;
      accepted: number;
      practiceCompletions: number;
      testAttempts: number;
    }
  >();

  for (let d = days - 1; d >= 0; d--) {
    const dt = new Date(now.getTime() - d * 86_400_000);
    const iso = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    bucketMap.set(iso, {
      date: iso,
      label,
      activeSet: new Set(),
      submissions: 0,
      accepted: 0,
      practiceCompletions: 0,
      testAttempts: 0,
    });
  }

  const currActiveUsers = new Set<string>();
  const prevActiveUsers = new Set<string>();
  let currSubs = 0;
  let prevSubs = 0;
  let currAc = 0;
  let prevAc = 0;

  for (const sub of recentSubmissions) {
    const ts = new Date(sub.createdAt).getTime();
    const iso = new Date(sub.createdAt).toISOString().slice(0, 10);
    if (ts >= windowStart.getTime()) {
      currSubs++;
      if (sub.verdict === SubmissionVerdict.ACCEPTED) currAc++;
      currActiveUsers.add(sub.userId);
      const b = bucketMap.get(iso);
      if (b) {
        b.submissions++;
        if (sub.verdict === SubmissionVerdict.ACCEPTED) b.accepted++;
        b.activeSet.add(sub.userId);
      }
    } else {
      prevSubs++;
      if (sub.verdict === SubmissionVerdict.ACCEPTED) prevAc++;
      prevActiveUsers.add(sub.userId);
    }
  }

  for (const xp of recentXpEvents) {
    const ts = new Date(xp.createdAt).getTime();
    const iso = new Date(xp.createdAt).toISOString().slice(0, 10);
    const isQualifying =
      xp.eventType !== 'QUESTION_OPENED' &&
      xp.eventType !== 'TOPIC_STARTED' &&
      xp.eventType !== 'CORE_QUIZ_FAILED';
    if (ts >= windowStart.getTime()) {
      currActiveUsers.add(xp.userId);
      const b = bucketMap.get(iso);
      if (b) {
        b.activeSet.add(xp.userId);
        if (isQualifying) b.practiceCompletions++;
      }
    } else {
      prevActiveUsers.add(xp.userId);
    }
  }

  let currTestScores: number[] = [];
  let prevTestScores: number[] = [];
  for (const att of recentAttempts) {
    const ts = new Date(att.startedAt).getTime();
    const iso = new Date(att.startedAt).toISOString().slice(0, 10);
    if (ts >= windowStart.getTime()) {
      currActiveUsers.add(att.userId);
      if (att.status === TestAttemptStatus.SUBMITTED) currTestScores.push(att.percentage);
      const b = bucketMap.get(iso);
      if (b) {
        b.testAttempts++;
        b.activeSet.add(att.userId);
      }
    } else if (ts >= prevWindowStart.getTime()) {
      prevActiveUsers.add(att.userId);
      if (att.status === TestAttemptStatus.SUBMITTED) prevTestScores.push(att.percentage);
    }
  }

  const calcDeltaPct = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 100);
  };

  const currAcRate = currSubs > 0 ? Math.round((currAc / currSubs) * 100) : 0;
  const prevAcRate = prevSubs > 0 ? Math.round((prevAc / prevSubs) * 100) : 0;
  const currTestAvg =
    currTestScores.length > 0
      ? Math.round(currTestScores.reduce((a, b) => a + b, 0) / currTestScores.length)
      : 0;
  const prevTestAvg =
    prevTestScores.length > 0
      ? Math.round(prevTestScores.reduce((a, b) => a + b, 0) / prevTestScores.length)
      : 0;

  const timeSeries = Array.from(bucketMap.values()).map((b) => ({
    date: b.date,
    label: b.label,
    activeLearners: b.activeSet.size,
    submissions: b.submissions,
    accepted: b.accepted,
    practiceCompletions: b.practiceCompletions,
    testAttempts: b.testAttempts,
  }));

  // ── 2. Cross-Track 4-Pillar Completion Funnel ──
  const dsaSolvers = new Set<string>();
  const dsaUniquePairs = new Set<string>();
  for (const s of allStudentSubmissions) {
    if (s.verdict === SubmissionVerdict.ACCEPTED) {
      dsaSolvers.add(s.userId);
      dsaUniquePairs.add(`${s.userId}::${s.problemId}`);
    }
  }

  const coreLearners = new Set<string>();
  const corePairs = new Set<string>();
  const sysLearners = new Set<string>();
  const sysPairs = new Set<string>();
  const devLearners = new Set<string>();
  const devPairs = new Set<string>();
  const coreQuizFailuresByEntity = new Map<string, number>();

  for (const ev of allTrackXpEvents) {
    if (ev.eventType === 'CORE_QUIZ_FAILED') {
      coreQuizFailuresByEntity.set(
        ev.sourceId,
        (coreQuizFailuresByEntity.get(ev.sourceId) || 0) + 1,
      );
      continue;
    }
    if (ev.eventType === 'QUESTION_OPENED' || ev.eventType === 'TOPIC_STARTED') continue;

    if (
      ev.sourceType === 'CORE_CS' ||
      ev.sourceType === 'CORE_TOPIC' ||
      ev.sourceType === 'CORE_QUESTION'
    ) {
      coreLearners.add(ev.userId);
      corePairs.add(`${ev.userId}::${ev.sourceId}`);
    } else if (ev.sourceType === 'SYSTEM_DESIGN') {
      sysLearners.add(ev.userId);
      sysPairs.add(`${ev.userId}::${ev.sourceId}`);
    } else if (ev.sourceType === 'DEVELOPMENT') {
      devLearners.add(ev.userId);
      devPairs.add(`${ev.userId}::${ev.sourceId}`);
    }
  }

  const denomStudents = Math.max(1, totalStudentsCount);
  const totalDevItems = Math.max(1, totalDevProjects + totalDevModules);

  const trackFunnel = [
    {
      track: 'DSA',
      label: 'DSA Problem Bank',
      totalItems: totalDsaProblems,
      activeStudents: dsaSolvers.size,
      studentAdoptionPct: Math.min(100, Math.round((dsaSolvers.size / denomStudents) * 100)),
      totalCompletions: dsaUniquePairs.size,
      avgCompletionPct:
        totalDsaProblems > 0
          ? Math.min(
              100,
              Math.round((dsaUniquePairs.size / (denomStudents * totalDsaProblems)) * 100),
            )
          : 0,
    },
    {
      track: 'CORE_CS',
      label: 'Core CS (DBMS, OS, CN, OOPs)',
      totalItems: Math.max(14, totalCoreQuestions),
      activeStudents: coreLearners.size,
      studentAdoptionPct: Math.min(100, Math.round((coreLearners.size / denomStudents) * 100)),
      totalCompletions: corePairs.size,
      avgCompletionPct: Math.min(
        100,
        Math.round((corePairs.size / (denomStudents * Math.max(14, totalCoreQuestions))) * 100),
      ),
    },
    {
      track: 'SYSTEM_DESIGN',
      label: 'System Design (HLD & LLD)',
      totalItems: Math.max(1, totalSysQuestions),
      activeStudents: sysLearners.size,
      studentAdoptionPct: Math.min(100, Math.round((sysLearners.size / denomStudents) * 100)),
      totalCompletions: sysPairs.size,
      avgCompletionPct:
        totalSysQuestions > 0
          ? Math.min(
              100,
              Math.round((sysPairs.size / (denomStudents * totalSysQuestions)) * 100),
            )
          : 0,
    },
    {
      track: 'DEVELOPMENT',
      label: 'Development & Capstones',
      totalItems: totalDevItems,
      activeStudents: devLearners.size,
      studentAdoptionPct: Math.min(100, Math.round((devLearners.size / denomStudents) * 100)),
      totalCompletions: devPairs.size,
      avgCompletionPct: Math.min(
        100,
        Math.round((devPairs.size / (denomStudents * totalDevItems)) * 100),
      ),
    },
  ];

  // ── 2b. Bottleneck / Hardest Questions ──
  const probAgg = new Map<
    string,
    {
      id: string;
      title: string;
      slug: string;
      difficulty: string;
      attempts: number;
      accepted: number;
      failures: number;
    }
  >();

  for (const s of allStudentSubmissions) {
    if (!s.problem) continue;
    const entry = probAgg.get(s.problemId) || {
      id: s.problem.id,
      title: s.problem.title,
      slug: s.problem.slug,
      difficulty: s.problem.difficulty,
      attempts: 0,
      accepted: 0,
      failures: 0,
    };
    entry.attempts++;
    if (s.verdict === SubmissionVerdict.ACCEPTED) entry.accepted++;
    else entry.failures++;
    probAgg.set(s.problemId, entry);
  }

  const bottleneckItems = Array.from(probAgg.values())
    .filter((p) => p.attempts >= 1 && p.failures >= 1)
    .map((p) => ({
      id: p.id,
      title: p.title,
      track: 'DSA' as const,
      difficulty: p.difficulty,
      attempts: p.attempts,
      failures: p.failures,
      passRate: Math.round((p.accepted / p.attempts) * 100),
    }))
    .sort((a, b) => a.passRate - b.passRate || b.failures - a.failures)
    .slice(0, 6);

  // ── 3. Batch Placement Readiness Benchmarks (Target = 75%) ──
  const TARGET_BENCHMARK = 75;
  const batchReadiness = batches.map((org) => {
    const batchStuIds = new Set(
      org.members
        .filter((m) => m.role === OrganizationRole.MEMBER && m.user.role === Role.STUDENT)
        .map((m) => m.user.id),
    );
    const bCount = Math.max(1, batchStuIds.size);

    const bSolvedPairs = new Set<string>();
    const bParticipating = new Set<string>();
    for (const s of allStudentSubmissions) {
      if (batchStuIds.has(s.userId)) {
        bParticipating.add(s.userId);
        if (s.verdict === SubmissionVerdict.ACCEPTED) {
          bSolvedPairs.add(`${s.userId}::${s.problemId}`);
        }
      }
    }

    const bCorePairs = new Set<string>();
    for (const ev of allTrackXpEvents) {
      if (batchStuIds.has(ev.userId) && ev.eventType !== 'CORE_QUIZ_FAILED') {
        bParticipating.add(ev.userId);
        bCorePairs.add(`${ev.userId}::${ev.sourceId}`);
      }
    }

    const bSubmittedTests = recentAttempts.filter(
      (a) => batchStuIds.has(a.userId) && a.status === TestAttemptStatus.SUBMITTED,
    );
    bSubmittedTests.forEach((a) => bParticipating.add(a.userId));

    const dsaScore = Math.min(
      100,
      Math.round((bSolvedPairs.size / (bCount * Math.max(1, Math.min(15, totalDsaProblems)))) * 100),
    );
    const testAvgScore =
      bSubmittedTests.length > 0
        ? Math.round(
            bSubmittedTests.reduce((acc, a) => acc + a.percentage, 0) / bSubmittedTests.length,
          )
        : 0;
    const participationPct =
      batchStuIds.size > 0 ? Math.round((bParticipating.size / batchStuIds.size) * 100) : 0;
    const coreMasteryPct = Math.min(
      100,
      Math.round((bCorePairs.size / (bCount * 10)) * 100),
    );
    const trackAndEngagementScore = Math.round((participationPct * 0.6 + coreMasteryPct * 0.4));

    const readinessScore = Math.min(
      100,
      Math.round(dsaScore * 0.4 + testAvgScore * 0.35 + trackAndEngagementScore * 0.25),
    );

    return {
      batchId: org.id,
      batchName: org.name,
      slug: org.slug,
      studentCount: batchStuIds.size,
      dsaScore,
      testAvgScore,
      participationPct,
      readinessScore,
      targetBenchmark: TARGET_BENCHMARK,
      gapToTarget: Math.max(0, TARGET_BENCHMARK - readinessScore),
      status:
        readinessScore >= TARGET_BENCHMARK
          ? ('READY' as const)
          : readinessScore >= 50
            ? ('ON_TRACK' as const)
            : ('AT_RISK' as const),
    };
  });

  // ── 4. Live Exam Proctoring Radar & Assessment Attendance Funnel ──
  const ongoingAttempts = recentAttempts.filter(
    (a) => a.status === TestAttemptStatus.IN_PROGRESS,
  );

  const testAttendanceFunnels = publishedTests.map((t) => {
    const tAttempts = recentAttempts.filter((a) => a.testId === t.id);
    const uniqueStarted = new Set(tAttempts.map((a) => a.userId)).size;
    const submitted = tAttempts.filter((a) => a.status === TestAttemptStatus.SUBMITTED);
    const passed = submitted.filter((a) => a.passed);
    const autoSub = tAttempts.filter((a) => a.autoSubmitted);
    const assigned = totalStudentsCount;
    const missed = Math.max(0, assigned - uniqueStarted);
    const avgScore =
      submitted.length > 0
        ? Math.round(submitted.reduce((acc, a) => acc + a.percentage, 0) / submitted.length)
        : 0;

    return {
      testId: t.id,
      title: t.title,
      assignedCount: assigned,
      startedCount: uniqueStarted,
      submittedCount: submitted.length,
      passedCount: passed.length,
      missedCount: missed,
      autoSubmittedCount: autoSub.length,
      avgScore,
      isLiveNow:
        Boolean(t.startTime && t.endTime) &&
        new Date(t.startTime!) <= now &&
        new Date(t.endTime!) >= now,
    };
  });

  const flaggedTestAttempts = recentAttempts
    .filter((a) => a.autoSubmitted || a.tabSwitchCount > 0 || a.status === TestAttemptStatus.IN_PROGRESS)
    .slice(0, 8)
    .map((a) => ({
      attemptId: a.id,
      testId: a.testId,
      testTitle: a.test?.title || 'Assessment',
      studentId: a.userId,
      studentName: a.user?.name || a.user?.username || a.user?.email || 'Student',
      studentEmail: a.user?.email || '',
      status: a.status,
      score: a.score,
      totalMarks: a.test?.totalMarks ?? 100,
      percentage: a.percentage,
      tabSwitchCount: a.tabSwitchCount,
      maxTabSwitches: a.test?.maxTabSwitches ?? 3,
      autoSubmitted: a.autoSubmitted,
    }));

  // ── 5. Judge0 Execution Queue & Language Health ──
  const runtimes = allStudentSubmissions
    .map((s) => s.runtimeMs)
    .filter((r): r is number => typeof r === 'number' && r >= 0)
    .sort((a, b) => a - b);

  const avgRuntimeMs =
    runtimes.length > 0
      ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
      : 0;
  const p95RuntimeMs =
    runtimes.length > 0 ? runtimes[Math.min(runtimes.length - 1, Math.floor(runtimes.length * 0.95))]! : 0;

  let queuedCount = 0;
  let processingCount = 0;
  let failedQueueCount = 0;
  let compileErrorsCount = 0;

  const langMap = new Map<
    string,
    { submissions: number; accepted: number; compileErrors: number; runtimeSum: number; runtimeN: number }
  >();

  for (const s of allStudentSubmissions) {
    if (s.status === SubmissionStatus.QUEUED) queuedCount++;
    else if (s.status === SubmissionStatus.PROCESSING) processingCount++;
    else if (s.status === SubmissionStatus.FAILED) failedQueueCount++;

    if (s.verdict === SubmissionVerdict.COMPILATION_ERROR) compileErrorsCount++;

    const lang = (s.language || 'unknown').toLowerCase();
    const l = langMap.get(lang) || {
      submissions: 0,
      accepted: 0,
      compileErrors: 0,
      runtimeSum: 0,
      runtimeN: 0,
    };
    l.submissions++;
    if (s.verdict === SubmissionVerdict.ACCEPTED) l.accepted++;
    if (s.verdict === SubmissionVerdict.COMPILATION_ERROR) l.compileErrors++;
    if (typeof s.runtimeMs === 'number') {
      l.runtimeSum += s.runtimeMs;
      l.runtimeN++;
    }
    langMap.set(lang, l);
  }

  const languageBreakdown = Array.from(langMap.entries())
    .map(([language, m]) => ({
      language,
      submissions: m.submissions,
      accepted: m.accepted,
      acRate: m.submissions > 0 ? Math.round((m.accepted / m.submissions) * 100) : 0,
      compileErrorRate:
        m.submissions > 0 ? Math.round((m.compileErrors / m.submissions) * 100) : 0,
      avgRuntimeMs: m.runtimeN > 0 ? Math.round(m.runtimeSum / m.runtimeN) : null,
    }))
    .sort((a, b) => b.submissions - a.submissions);

  const availableGradYears = gradYearsRaw
    .map((g) => g.gradYear)
    .filter((y): y is number => typeof y === 'number')
    .sort((a, b) => a - b);

  return {
    filtersApplied: {
      days,
      batchId: query.batchId || null,
      gradYear: query.gradYear || null,
      availableGradYears: availableGradYears.length > 0 ? availableGradYears : [2026, 2027, 2028],
    },
    deltas: {
      activeLearnersCurrent: currActiveUsers.size,
      activeLearnersDeltaPct: calcDeltaPct(currActiveUsers.size, prevActiveUsers.size),
      submissionsCurrent: currSubs,
      submissionsDeltaPct: calcDeltaPct(currSubs, prevSubs),
      acRateCurrent: currAcRate,
      acRateDeltaPts: currAcRate - prevAcRate,
      testAvgCurrent: currTestAvg,
      testAvgDeltaPts: currTestAvg - prevTestAvg,
    },
    timeSeries,
    trackFunnel,
    bottleneckItems,
    batchReadiness,
    examRadar: {
      ongoingLiveCount: ongoingAttempts.length,
      funnels: testAttendanceFunnels,
      flaggedAttempts: flaggedTestAttempts,
    },
    systemHealth: {
      databaseStatus: 'CONNECTED',
      queuedCount,
      processingCount,
      failedQueueCount,
      avgRuntimeMs,
      p95RuntimeMs,
      compileErrorRatePct:
        allStudentSubmissions.length > 0
          ? Math.round((compileErrorsCount / allStudentSubmissions.length) * 100)
          : 0,
      languageBreakdown,
    },
  };
}

export async function sendTargetedStudentNudges(
  prisma: PrismaService,
  payload: {
    userIds: string[];
    title: string;
    message: string;
    linkUrl?: string;
    category?: 'ASSIGNMENTS' | 'TESTS' | 'SYSTEM';
  },
) {
  const uniqueIds = Array.from(new Set((payload.userIds || []).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { sentCount: 0, timestamp: new Date().toISOString() };
  }

  const cat =
    payload.category === 'TESTS'
      ? NotificationCategory.TESTS
      : payload.category === 'ASSIGNMENTS'
        ? NotificationCategory.ASSIGNMENTS
        : NotificationCategory.SYSTEM;

  const tag =
    payload.category === 'TESTS'
      ? NotificationTag.Test
      : payload.category === 'ASSIGNMENTS'
        ? NotificationTag.Assignment
        : NotificationTag.System;

  await prisma.notification.createMany({
    data: uniqueIds.map((uid) => ({
      userId: uid,
      isBroadcast: false,
      title: payload.title.trim(),
      description: payload.message.trim(),
      category: cat,
      tag,
      linkUrl: payload.linkUrl?.trim() || '/dashboard',
    })),
  });

  return {
    sentCount: uniqueIds.length,
    timestamp: new Date().toISOString(),
  };
}
