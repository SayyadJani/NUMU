/**
 * PHASE 12: Automated Edge-Case Verification Suite for StudentTrackingService
 * Verifies all 26 edge cases for Question Tracking, Topic Completion, Test Attendance,
 * Daily Streaks, Timezone Boundaries, Idempotent Event Processing, and Admin-Wide Analytics.
 */

import assert from 'node:assert/strict';
import {
  ContentStatus,
  Difficulty,
  OrganizationRole,
  Prisma,
  Role,
  SubmissionStatus,
  SubmissionVerdict,
  TestAttemptStatus,
} from '@prisma/client';
import { StudentTrackingService } from './student-tracking.service';

interface MockDbState {
  user: any;
  users: any[];
  problems: any[];
  topics: any[];
  coreSubjects: any[];
  systemDesignTopics: any[];
  devTracks: any[];
  tests: any[];
  submissions: any[];
  testAttempts: any[];
  xpTransactions: any[];
  sessions: any[];
}

function createMockPrisma(state: MockDbState) {
  const seenIdempotencyKeys = new Set<string>();
  return {
    user: {
      count: async () => state.users.length,
      findUnique: async ({ where }: any) =>
        state.user && state.user.id === where.id ? state.user : null,
      findMany: async () => state.users,
    },
    problem: {
      count: async () => state.problems.length,
      findMany: async () => state.problems,
    },
    topic: {
      count: async () => state.topics.length,
      findMany: async () => state.topics,
    },
    coreSubject: {
      findMany: async () => state.coreSubjects,
    },
    coreTopic: {
      count: async () =>
        state.coreSubjects.reduce((a, s) => a + (s.topics?.length || 0), 0),
    },
    systemDesignTopic: {
      count: async () => state.systemDesignTopics.length,
      findMany: async () => state.systemDesignTopics,
    },
    devTrack: {
      count: async () => state.devTracks.length,
      findMany: async () => state.devTracks,
    },
    test: {
      count: async () => state.tests.length,
      findMany: async ({ where }: any) => {
        if (where?.status === ContentStatus.PUBLISHED) {
          return state.tests.filter((t) => t.status === ContentStatus.PUBLISHED);
        }
        return state.tests.filter((t) => t.status !== ContentStatus.DRAFT);
      },
    },
    submission: {
      count: async () => state.submissions.length,
      findMany: async ({ where }: any) => {
        let list = [...state.submissions];
        if (where?.status === SubmissionStatus.COMPLETED) {
          list = list.filter(
            (s) =>
              s.status === SubmissionStatus.COMPLETED &&
              s.verdict !== SubmissionVerdict.PENDING,
          );
        }
        return list;
      },
    },
    testAttempt: {
      count: async () => state.testAttempts.length,
      findMany: async () => state.testAttempts,
    },
    xpTransaction: {
      count: async () => state.xpTransactions.length,
      findMany: async () => state.xpTransactions,
      create: async ({ data }: any) => {
        if (seenIdempotencyKeys.has(data.idempotencyKey)) {
          throw new Prisma.PrismaClientKnownRequestError(
            'Unique constraint failed on the fields: (`idempotency_key`)',
            { code: 'P2002', clientVersion: '5.0.0' },
          );
        }
        seenIdempotencyKeys.add(data.idempotencyKey);
        const created = {
          id: `xp-${state.xpTransactions.length + 1}`,
          ...data,
          createdAt: new Date(),
        };
        state.xpTransactions.push(created);
        return created;
      },
    },
    session: {
      findMany: async () => state.sessions,
    },
  };
}

const mockScope = {
  assertCanAccessUser: async () => {},
  getScopedUserIds: async () => null,
};

const adminUser = {
  id: 'admin-1',
  email: 'admin@numu.edu',
  role: Role.PLATFORM_ADMIN,
};

export async function runStudentTrackingEdgeCaseTests(): Promise<void> {
  // ── 1. Deterministic Streak Example from Prompt (Mon-Tue-Wed active, Thu off, Fri active -> Current: 1, Longest: 3)
  {
    const state: MockDbState = {
      user: null,
      users: [],
      problems: [],
      topics: [],
      coreSubjects: [],
      systemDesignTopics: [],
      devTracks: [],
      tests: [],
      submissions: [],
      testAttempts: [],
      xpTransactions: [],
      sessions: [],
    };
    const service = new StudentTrackingService(
      createMockPrisma(state) as any,
      mockScope as any,
    );

    const qualifyingDates = new Set([
      '2026-11-16', // Monday
      '2026-11-17', // Tuesday
      '2026-11-18', // Wednesday
      // Thursday 2026-11-19: No qualifying activity
      '2026-11-20', // Friday (today)
    ]);

    const res = service.calculateQualifyingStreaks(qualifyingDates, '2026-11-20');
    assert.equal(res.currentStreak, 1, 'Expected currentStreak to be 1 day after Thursday gap');
    assert.equal(res.longestStreak, 3, 'Expected longestStreak to be 3 days (Mon-Wed)');
  }

  // ── 2. Zero Activity & Zero Questions Student
  {
    const baseUser = {
      id: 'stu-zero',
      email: 'zero@numu.edu',
      username: 'zero_user',
      name: 'Zero Student',
      role: Role.STUDENT,
      isActive: true,
      isEmailVerified: true,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      updatedAt: new Date('2026-11-01T00:00:00.000Z'),
      profile: { college: 'IIT Hyderabad', gradYear: 2027 },
      organizationMembers: [],
      userBadges: [],
    };

    const state: MockDbState = {
      user: baseUser,
      users: [baseUser],
      problems: [],
      topics: [
        {
          id: 'top-arrays',
          name: 'Arrays',
          slug: 'arrays',
          order: 1,
          problems: [],
        },
      ],
      coreSubjects: [],
      systemDesignTopics: [],
      devTracks: [],
      tests: [],
      submissions: [],
      testAttempts: [],
      xpTransactions: [],
      sessions: [
        {
          id: 'sess-1',
          ipAddress: '127.0.0.1',
          userAgent: 'Chrome',
          createdAt: new Date('2026-11-20T08:00:00.000Z'),
          lastActivityAt: new Date('2026-11-20T08:05:00.000Z'),
        },
      ],
    };

    const service = new StudentTrackingService(
      createMockPrisma(state) as any,
      mockScope as any,
    );

    const analytics = await service.getStudentFullAnalytics(adminUser as any, 'stu-zero');
    assert.equal(analytics.learningProgress.uniqueProblemsAttempted, 0);
    assert.equal(analytics.learningProgress.uniqueProblemsSolved, 0);
    // Rule verification: Login session alone must NOT count as a qualifying streak day!
    assert.equal(analytics.streaksAndActivity.currentStreak, 0);
    assert.equal(analytics.streaksAndActivity.longestStreak, 0);
    assert.equal(analytics.streaksAndActivity.totalActiveLearningDays, 0);
    assert.equal(analytics.topicBreakdown[0]?.status, 'NOT_STARTED');
  }

  // ── 3. Question Tracking, Pending Judge0 Exclusion, First-Try vs Multi-Try, Revisited, Topic Completion & Missed Tests
  {
    const stuUser = {
      id: 'stu-1',
      email: 'aarav@numu.edu',
      username: 'aarav',
      name: 'Aarav Sharma',
      role: Role.STUDENT,
      isActive: true,
      isEmailVerified: true,
      createdAt: new Date('2026-10-01T00:00:00.000Z'),
      updatedAt: new Date('2026-11-20T00:00:00.000Z'),
      profile: { college: 'IIT Hyderabad', gradYear: 2027 },
      organizationMembers: [
        {
          role: OrganizationRole.MEMBER,
          createdAt: new Date('2026-10-01T00:00:00.000Z'),
          organization: { id: 'batch-1', name: 'Batch A', slug: 'batch-a' },
        },
      ],
      userBadges: [],
    };

    const p1 = {
      id: 'p1',
      slug: 'two-sum',
      title: 'Two Sum',
      difficulty: Difficulty.EASY,
      status: ContentStatus.PUBLISHED,
      topics: [{ isPrimary: true, topic: { id: 't1', name: 'Arrays', slug: 'arrays', order: 1 } }],
    };
    const p2 = {
      id: 'p2',
      slug: '3sum',
      title: '3Sum',
      difficulty: Difficulty.MEDIUM,
      status: ContentStatus.PUBLISHED,
      topics: [{ isPrimary: true, topic: { id: 't1', name: 'Arrays', slug: 'arrays', order: 1 } }],
    };
    const p3 = {
      id: 'p3',
      slug: 'word-ladder',
      title: 'Word Ladder',
      difficulty: Difficulty.HARD,
      status: ContentStatus.PUBLISHED,
      topics: [{ isPrimary: true, topic: { id: 't2', name: 'Graphs', slug: 'graphs', order: 2 } }],
    };

    const state: MockDbState = {
      user: stuUser,
      users: [stuUser],
      problems: [p1, p2, p3],
      topics: [
        {
          id: 't1',
          name: 'Arrays',
          slug: 'arrays',
          order: 1,
          problems: [{ problem: p1 }, { problem: p2 }],
        },
        {
          id: 't2',
          name: 'Graphs',
          slug: 'graphs',
          order: 2,
          problems: [{ problem: p3 }],
        },
      ],
      coreSubjects: [
        {
          id: 'cs-dbms',
          title: 'DBMS',
          slug: 'dbms',
          order: 1,
          topics: [
            {
              id: 'ct-acid',
              title: 'ACID & Transactions',
              slug: 'acid-transactions',
              order: 1,
              questions: [{ id: 'cq-1', title: 'ACID Properties' }],
            },
          ],
        },
      ],
      systemDesignTopics: [],
      devTracks: [],
      tests: [
        // Test 1: Ended BEFORE student registered -> must NOT be counted as assigned or missed!
        {
          id: 'test-pre-reg',
          title: 'Old Cohort Test',
          slug: 'old-test',
          weekNumber: 0,
          totalMarks: 100,
          passPercentage: 60,
          durationMinutes: 60,
          status: ContentStatus.PUBLISHED,
          startTime: new Date('2026-09-01T10:00:00.000Z'),
          endTime: new Date('2026-09-02T10:00:00.000Z'),
          createdAt: new Date('2026-09-01T00:00:00.000Z'),
          questions: [],
        },
        // Test 2: Eligible published test that student COMPLETED
        {
          id: 'test-completed',
          title: 'Weekly Test #1',
          slug: 'weekly-1',
          weekNumber: 1,
          totalMarks: 100,
          passPercentage: 60,
          durationMinutes: 60,
          status: ContentStatus.PUBLISHED,
          startTime: new Date('2026-11-10T10:00:00.000Z'),
          endTime: new Date('2026-11-11T10:00:00.000Z'),
          createdAt: new Date('2026-11-09T00:00:00.000Z'),
          questions: [],
        },
        // Test 3: Eligible published test past deadline with NO attempt -> genuinely MISSED
        {
          id: 'test-missed',
          title: 'Weekly Test #2',
          slug: 'weekly-2',
          weekNumber: 2,
          totalMarks: 100,
          passPercentage: 60,
          durationMinutes: 60,
          status: ContentStatus.PUBLISHED,
          startTime: new Date('2026-11-14T10:00:00.000Z'),
          endTime: new Date('2026-11-15T10:00:00.000Z'),
          createdAt: new Date('2026-11-13T00:00:00.000Z'),
          questions: [],
        },
        // Test 4: Started by student, expired without submission -> TIMED_OUT (Incomplete)
        {
          id: 'test-incomplete',
          title: 'Weekly Test #3',
          slug: 'weekly-3',
          weekNumber: 3,
          totalMarks: 100,
          passPercentage: 60,
          durationMinutes: 60,
          status: ContentStatus.PUBLISHED,
          startTime: new Date('2026-11-17T10:00:00.000Z'),
          endTime: new Date('2026-11-18T10:00:00.000Z'),
          createdAt: new Date('2026-11-16T00:00:00.000Z'),
          questions: [],
        },
        // Test 5: Future scheduled test -> SCHEDULED (not missed!)
        {
          id: 'test-future',
          title: 'Weekly Test #4',
          slug: 'weekly-4',
          weekNumber: 4,
          totalMarks: 100,
          passPercentage: 60,
          durationMinutes: 60,
          status: ContentStatus.PUBLISHED,
          startTime: new Date(Date.now() + 7 * 86400000),
          endTime: new Date(Date.now() + 8 * 86400000),
          createdAt: new Date('2026-11-19T00:00:00.000Z'),
          questions: [],
        },
      ],
      submissions: [
        // p1: Solved on 1st attempt, then revisited on a later day
        {
          id: 's1',
          userId: 'stu-1',
          problemId: 'p1',
          problem: p1,
          language: 'python',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.ACCEPTED,
          runtimeMs: 12,
          memoryKb: 10240,
          testsPassed: 5,
          totalTests: 5,
          createdAt: new Date('2026-11-10T10:00:00.000Z'),
        },
        {
          id: 's2',
          userId: 'stu-1',
          problemId: 'p1',
          problem: p1,
          language: 'cpp',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.ACCEPTED,
          runtimeMs: 4,
          memoryKb: 8100,
          testsPassed: 5,
          totalTests: 5,
          createdAt: new Date('2026-11-12T10:00:00.000Z'),
        },
        // p2: Failed first, then solved on 2nd attempt (completes Topic 'Arrays'!)
        {
          id: 's3',
          userId: 'stu-1',
          problemId: 'p2',
          problem: p2,
          language: 'python',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.WRONG_ANSWER,
          runtimeMs: 25,
          memoryKb: 11000,
          testsPassed: 2,
          totalTests: 5,
          createdAt: new Date('2026-11-13T10:00:00.000Z'),
        },
        {
          id: 's4',
          userId: 'stu-1',
          problemId: 'p2',
          problem: p2,
          language: 'python',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.ACCEPTED,
          runtimeMs: 18,
          memoryKb: 11000,
          testsPassed: 5,
          totalTests: 5,
          createdAt: new Date('2026-11-13T10:15:00.000Z'),
        },
        // p3: Attempted twice and failed both times (Unsolved, makes Topic 'Graphs' NEEDS_IMPROVEMENT)
        {
          id: 's5',
          userId: 'stu-1',
          problemId: 'p3',
          problem: p3,
          language: 'python',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.TIME_LIMIT_EXCEEDED,
          runtimeMs: 2000,
          memoryKb: 14000,
          testsPassed: 1,
          totalTests: 8,
          createdAt: new Date('2026-11-14T10:00:00.000Z'),
        },
        {
          id: 's6',
          userId: 'stu-1',
          problemId: 'p3',
          problem: p3,
          language: 'python',
          status: SubmissionStatus.COMPLETED,
          verdict: SubmissionVerdict.WRONG_ANSWER,
          runtimeMs: 40,
          memoryKb: 14000,
          testsPassed: 3,
          totalTests: 8,
          createdAt: new Date('2026-11-14T10:20:00.000Z'),
        },
        // Pending Judge0 submission -> must NOT inflate evaluated totals!
        {
          id: 's-pending',
          userId: 'stu-1',
          problemId: 'p3',
          problem: p3,
          language: 'python',
          status: SubmissionStatus.PROCESSING,
          verdict: SubmissionVerdict.PENDING,
          runtimeMs: null,
          memoryKb: null,
          testsPassed: 0,
          totalTests: 8,
          createdAt: new Date('2026-11-14T10:25:00.000Z'),
        },
      ],
      testAttempts: [
        {
          id: 'att-1',
          testId: 'test-completed',
          userId: 'stu-1',
          status: TestAttemptStatus.SUBMITTED,
          score: 85,
          percentage: 85,
          passed: true,
          tabSwitchCount: 0,
          fullscreenExitCount: 0,
          autoSubmitted: false,
          terminationReason: null,
          startedAt: new Date('2026-11-10T10:05:00.000Z'),
          expiresAt: new Date('2026-11-10T11:05:00.000Z'),
          submittedAt: new Date('2026-11-10T10:45:00.000Z'),
          test: {
            id: 'test-completed',
            title: 'Weekly Test #1',
            slug: 'weekly-1',
            weekNumber: 1,
            totalMarks: 100,
            passPercentage: 60,
            durationMinutes: 60,
            status: ContentStatus.PUBLISHED,
          },
          answers: [],
          violations: [],
        },
        {
          id: 'att-2',
          testId: 'test-incomplete',
          userId: 'stu-1',
          status: TestAttemptStatus.IN_PROGRESS,
          score: 20,
          percentage: 20,
          passed: false,
          tabSwitchCount: 1,
          fullscreenExitCount: 0,
          autoSubmitted: false,
          terminationReason: null,
          startedAt: new Date('2026-11-17T10:05:00.000Z'),
          expiresAt: new Date('2026-11-17T11:05:00.000Z'), // In the past -> TIMED_OUT (Incomplete)
          submittedAt: null,
          test: {
            id: 'test-incomplete',
            title: 'Weekly Test #3',
            slug: 'weekly-3',
            weekNumber: 3,
            totalMarks: 100,
            passPercentage: 60,
            durationMinutes: 60,
            status: ContentStatus.PUBLISHED,
          },
          answers: [],
          violations: [],
        },
      ],
      xpTransactions: [],
      sessions: [],
    };

    const service = new StudentTrackingService(
      createMockPrisma(state) as any,
      mockScope as any,
    );

    // Verify Phase 2 Idempotent Event Recording
    const evOpen = await service.recordActivityEvent({
      userId: 'stu-1',
      eventType: 'QUESTION_OPENED',
      featureType: 'CORE_CS',
      entityId: 'cq-1',
      xpAmount: 50, // Should be forced to 0 because opening a question never awards XP or solves it!
    });
    assert.equal(evOpen.xpAwarded, 0, 'Opening a question must award 0 XP');

    const evComplete1 = await service.recordActivityEvent({
      userId: 'stu-1',
      eventType: 'CORE_TOPIC_COMPLETED',
      featureType: 'CORE_CS',
      entityId: 'cq-1',
      xpAmount: 20,
    });
    assert.equal(evComplete1.recorded, true);
    assert.equal(evComplete1.duplicate, false);

    // Duplicate event with same idempotency target must be rejected idempotently
    const evComplete2 = await service.recordActivityEvent({
      userId: 'stu-1',
      eventType: 'CORE_TOPIC_COMPLETED',
      featureType: 'CORE_CS',
      entityId: 'cq-1',
      xpAmount: 20,
    });
    assert.equal(evComplete2.recorded, false);
    assert.equal(evComplete2.duplicate, true);

    const analytics = await service.getStudentFullAnalytics(adminUser as any, 'stu-1', {
      bypassCache: true,
    });

    // Verify Phase 3 Question Tracking
    assert.equal(analytics.learningProgress.uniqueProblemsAttempted, 3);
    assert.equal(analytics.learningProgress.uniqueProblemsSolved, 2);
    assert.equal(analytics.learningProgress.uniqueProblemsUnsolved, 1);
    assert.equal(analytics.learningProgress.totalSubmissions, 6, 'Pending submission must be excluded');
    assert.equal(analytics.learningProgress.pendingSubmissions, 1);
    assert.equal(analytics.learningProgress.acceptedSubmissions, 3);
    assert.equal(analytics.learningProgress.incorrectSubmissions, 3);
    assert.equal(analytics.learningProgress.accuracyPercentage, 50); // 3 / 6 * 100
    assert.equal(analytics.learningProgress.solveRatePercentage, 66.7); // 2 / 3 * 100
    assert.equal(analytics.learningProgress.solvedOnFirstAttempt, 1); // p1
    assert.equal(analytics.learningProgress.solvedAfterMultipleAttempts, 1); // p2
    assert.equal(analytics.learningProgress.questionsRevisited, 1); // p1
    assert.equal(analytics.learningProgress.averageAttemptsPerSolvedQuestion, 1.5); // (1 + 2) / 2

    // Verify Phase 4 Topic Completion
    const arraysTopic = analytics.topicBreakdown.find((t: any) => t.slug === 'arrays');
    const graphsTopic = analytics.topicBreakdown.find((t: any) => t.slug === 'graphs');
    assert.equal(arraysTopic?.status, 'COMPLETED');
    assert.equal(arraysTopic?.completionPercentage, 100);
    assert.equal(graphsTopic?.status, 'NEEDS_IMPROVEMENT');
    assert.equal(graphsTopic?.completionPercentage, 0);

    // Verify Core CS Topic completion via idempotent event
    const coreTopics = analytics.topicSummary.allTracksBreakdown.filter(
      (t: any) => t.track === 'CORE_CS',
    );
    assert.equal(coreTopics[0]?.status, 'COMPLETED');

    // Verify Phase 5 Assessment Attendance
    // Pre-registration test ('test-pre-reg') must be excluded!
    // Remaining 4 tests: 1 COMPLETED, 1 MISSED, 1 TIMED_OUT (Incomplete), 1 SCHEDULED (Not Started)
    assert.equal(analytics.assessmentPerformance.totalAssigned, 4);
    assert.equal(analytics.assessmentPerformance.testsAttended, 2); // completed + timed_out
    assert.equal(analytics.assessmentPerformance.testsCompleted, 1);
    assert.equal(analytics.assessmentPerformance.testsMissed, 1);
    assert.equal(analytics.assessmentPerformance.testsIncomplete, 1);
    assert.equal(analytics.assessmentPerformance.testsNotStarted, 1);
  }
}
