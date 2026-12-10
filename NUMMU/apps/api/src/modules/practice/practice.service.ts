import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { hydrateSubjectForResponse } from '../admin/core-cs-bulk.helper';

@Injectable()
export class PracticeService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Daily Challenge ────────────────────────────────────────────────────────

  async getTodayDailyChallenge(userId?: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Look for scheduled challenge for today
    let schedule = await this.prisma.dailyChallengeSchedule.findFirst({
      where: {
        date: today,
        isActive: true,
      },
      include: {
        problem: {
          select: {
            id: true,
            title: true,
            slug: true,
            difficulty: true,
            acceptanceRate: true,
            topics: {
              include: {
                topic: {
                  select: { id: true, name: true, slug: true },
                },
              },
            },
          },
        },
      },
    });

    // Fallback: look for nearest active schedule, or first problem
    if (!schedule) {
      schedule = await this.prisma.dailyChallengeSchedule.findFirst({
        where: { isActive: true },
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              slug: true,
              difficulty: true,
              acceptanceRate: true,
              topics: {
                include: {
                  topic: {
                    select: { id: true, name: true, slug: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { date: 'desc' },
      });
    }

    if (!schedule) {
      const fallbackProblem = await this.prisma.problem.findFirst({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          title: true,
          slug: true,
          difficulty: true,
          acceptanceRate: true,
          topics: {
            include: {
              topic: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
      });

      return {
        problem: fallbackProblem,
        xpBonus: 50,
        instructions: 'Complete daily challenge to sustain your consistency streak!',
        isSolved: false,
      };
    }

    // Check if user solved it
    let isSolved = false;
    if (userId) {
      const acceptedSub = await this.prisma.submission.findFirst({
        where: {
          userId,
          problemId: schedule.problemId,
          verdict: 'ACCEPTED',
        },
      });
      isSolved = Boolean(acceptedSub);
    }

    return {
      id: schedule.id,
      date: schedule.date,
      problem: schedule.problem,
      xpBonus: schedule.xpBonus,
      instructions: schedule.instructions,
      isSolved,
    };
  }

  // ─── Today's Practice Curated List ──────────────────────────────────────────

  async getCuratedPractice(userId?: string) {
    const list = await this.prisma.curatedPracticeProblem.findMany({
      include: {
        problem: {
          select: {
            id: true,
            title: true,
            slug: true,
            difficulty: true,
            acceptanceRate: true,
            topics: {
              include: {
                topic: {
                  select: { id: true, name: true, slug: true },
                },
              },
            },
          },
        },
      },
      orderBy: { orderIndex: 'asc' },
      take: 10,
    });

    // If no curated entries yet, fallback to top problems
    if (list.length === 0) {
      const fallbackProblems = await this.prisma.problem.findMany({
        where: { status: 'PUBLISHED' },
        take: 5,
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          title: true,
          slug: true,
          difficulty: true,
          acceptanceRate: true,
          topics: {
            include: {
              topic: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
      });

      return fallbackProblems.map((p, idx) => ({
        id: `curated-${p.id}`,
        orderIndex: idx,
        isPinned: idx === 0,
        problem: p,
        isSolved: false,
      }));
    }

    // If user is authenticated, check solved statuses
    let solvedSlugs = new Set<string>();
    if (userId) {
      const solved = await this.prisma.submission.findMany({
        where: {
          userId,
          verdict: 'ACCEPTED',
        },
        select: { problem: { select: { slug: true } } },
      });
      solvedSlugs = new Set(solved.map((s) => s.problem.slug));
    }

    return list.map((item) => ({
      id: item.id,
      orderIndex: item.orderIndex,
      isPinned: item.isPinned,
      problem: item.problem,
      isSolved: solvedSlugs.has(item.problem.slug),
    }));
  }

  // ─── Development Track ──────────────────────────────────────────────────────

  async getDevelopmentTracks() {
    return this.prisma.devTrack.findMany({
      include: {
        projects: {
          where: { status: 'PUBLISHED' },
          include: {
            milestones: {
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        modules: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { order: 'asc' },
    });
  }

  // ─── System Design Track ────────────────────────────────────────────────────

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

  // ─── Core CS Track ──────────────────────────────────────────────────────────

  async getCoreSubjects() {
    const raw = await this.prisma.coreSubject.findMany({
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
    return raw
      .map((s) => hydrateSubjectForResponse(s, { publishedOnly: true }))
      .filter((s) => !s.status || s.status === 'PUBLISHED');
  }

  // ─── Idempotent Student Practice Activity Event Tracking ────────────────────

  async recordStudentPracticeEvent(
    userId: string,
    payload: {
      eventType: string;
      featureType: string;
      entityId: string;
      topicId?: string;
      xpAmount?: number;
      metadata?: Record<string, unknown>;
      idempotencyKey?: string;
    },
  ) {
    const eventType = String(payload.eventType || 'LEARNING_ACTIVITY_COMPLETED')
      .trim()
      .toUpperCase();
    const featureType = String(payload.featureType || 'CORE_CS')
      .trim()
      .toUpperCase();
    const entityId = String(payload.entityId || '').trim();

    if (!entityId) {
      return { recorded: false, duplicate: false };
    }

    const isNonQualifying =
      eventType === 'QUESTION_OPENED' ||
      eventType === 'TOPIC_STARTED' ||
      eventType === 'CORE_QUIZ_FAILED';

    // SEC-15: Server-authoritative XP reward table. Never trust client-supplied xpAmount or idempotencyKey.
    const SERVER_EVENT_XP_POLICY: Record<string, number> = {
      QUESTION_OPENED: 0,
      TOPIC_STARTED: 0,
      CORE_QUIZ_FAILED: 0,
      CORE_QUIZ_PASSED: 15,
      CORE_TOPIC_COMPLETED: 20,
      SYSTEM_DESIGN_COMPLETED: 25,
      DEV_MILESTONE_COMPLETED: 25,
      DEV_MODULE_COMPLETED: 20,
      LEARNING_ACTIVITY_COMPLETED: 15,
    };

    const xpAmount = SERVER_EVENT_XP_POLICY[eventType] ?? (isNonQualifying ? 0 : 15);

    // Deterministic server-enforced idempotency key per (userId, featureType, entityId, eventType)
    const idempotencyKey = `${eventType.toLowerCase()}:${userId}:${featureType.toLowerCase()}:${entityId.slice(0, 80)}`;

    const compactMeta = JSON.stringify({
      v: '2.0',
      ...(payload.topicId ? { topicId: payload.topicId } : {}),
      ...(payload.metadata || {}),
    }).slice(0, 190);

    try {
      const created = await this.prisma.xpTransaction.create({
        data: {
          userId,
          amount: xpAmount,
          eventType,
          sourceType: featureType,
          sourceId: entityId,
          idempotencyKey,
          policyVersion: compactMeta,
        },
      });

      return {
        recorded: true,
        duplicate: false,
        eventId: created.id,
        xpAwarded: created.amount,
        timestamp: created.createdAt.toISOString(),
      };
    } catch {
      return {
        recorded: false,
        duplicate: true,
        eventId: null,
        xpAwarded: 0,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async getStudentPracticeCompletions(userId: string) {
    const events = await this.prisma.xpTransaction.findMany({
      where: {
        userId,
        sourceType: { in: ['CORE_CS', 'CORE_TOPIC', 'CORE_QUESTION', 'SYSTEM_DESIGN', 'DEVELOPMENT'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const coreCompletedIds = Array.from(
      new Set(
        events
          .filter(
            (e) =>
              (e.sourceType === 'CORE_CS' ||
                e.sourceType === 'CORE_TOPIC' ||
                e.sourceType === 'CORE_QUESTION') &&
              e.eventType !== 'QUESTION_OPENED' &&
              e.eventType !== 'TOPIC_STARTED' &&
              e.eventType !== 'CORE_QUIZ_FAILED',
          )
          .map((e) => e.sourceId),
      ),
    );

    const systemDesignCompletedIds = Array.from(
      new Set(
        events
          .filter(
            (e) =>
              e.sourceType === 'SYSTEM_DESIGN' &&
              e.eventType !== 'QUESTION_OPENED' &&
              e.eventType !== 'TOPIC_STARTED',
          )
          .map((e) => e.sourceId),
      ),
    );

    const devCompletedIds = Array.from(
      new Set(
        events
          .filter(
            (e) =>
              e.sourceType === 'DEVELOPMENT' &&
              e.eventType !== 'QUESTION_OPENED' &&
              e.eventType !== 'TOPIC_STARTED',
          )
          .map((e) => e.sourceId),
      ),
    );

    return {
      coreCompletedIds,
      systemDesignCompletedIds,
      devCompletedIds,
    };
  }
}

