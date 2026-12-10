import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UsersService } from '../users/users.service';
import { ProgressService } from '../progress/progress.service';
import { GamificationService } from '../gamification/gamification.service';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Profiles')
@Controller('profile')
export class ProfilesController {
  constructor(
    private readonly usersService: UsersService,
    private readonly progressService: ProgressService,
    private readonly gamificationService: GamificationService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile with complete metrics' })
  @ApiResponse({ status: 200, description: 'Current user profile details' })
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    try {
      const userRecord = await this.usersService.findMe(user.id);
      return await this.enrichProfileWithStats(userRecord);
    } catch {
      return this.enrichProfileWithStats({
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name || user.username,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        createdAt: new Date(),
        profile: null,
      });
    }
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Updated profile details' })
  updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateMe(user.id, dto);
  }

  @Get(':username')
  @ApiOperation({ summary: 'Get public profile for a user with verified progress and metrics' })
  @ApiParam({ name: 'username', example: 'alexrivera', description: 'Username handle' })
  @ApiResponse({ status: 200, description: 'Public profile with stats' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserProfile(@Param('username') username: string) {
    try {
      const userRecord = await this.usersService.findByUsername(username);
      return await this.enrichProfileWithStats(userRecord);
    } catch (error: any) {
      if (error?.status === 404) {
        throw error;
      }
      return this.enrichProfileWithStats({
        id: username,
        email: '',
        username,
        name: username,
        role: 'STUDENT',
        isEmailVerified: false,
        createdAt: new Date(),
        profile: null,
      });
    }
  }

  private async enrichProfileWithStats(user: any) {
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
    const tzOffsetMinutes = -new Date().getTimezoneOffset();

    // Timeout helper to guarantee fast responses under any DB load (8s budget for cloud Postgres)
    const withTimeout = <T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> => {
      return Promise.race([
        promise,
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
      ]);
    };

    const [overview, topicProgress, activity, badges, history, userAttemptsRaw, publishedTestsRaw] =
      await Promise.all([
        withTimeout(this.progressService.getOverview(user.id).catch(() => null), 8000, null),
        withTimeout(this.progressService.getTopicProgress(user.id).catch(() => null), 8000, null),
        withTimeout(
          this.progressService
            .getActivitySummary(user.id, { startDate: oneYearAgo, tzOffsetMinutes })
            .catch(() => null),
          8000,
          null,
        ),
        withTimeout(this.gamificationService.getBadges(user.id, { page: 1, limit: 50 }).catch(() => null), 8000, null),
        withTimeout(this.progressService.getSubmissionHistory(user.id, { limit: 50 }).catch(() => null), 8000, null),
        withTimeout(
          this.prisma.testAttempt.findMany({
            where: { userId: user.id },
            include: {
              test: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  weekNumber: true,
                  startTime: true,
                  endTime: true,
                  totalMarks: true,
                  status: true,
                  createdAt: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          }).catch(() => []),
          8000,
          []
        ),
        withTimeout(
          this.prisma.test.findMany({
            where: { status: 'PUBLISHED' },
            select: {
              id: true,
              title: true,
              slug: true,
              weekNumber: true,
              startTime: true,
              endTime: true,
              totalMarks: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
          }).catch(() => []),
          6000,
          []
        ),
      ]);

    const problemsSolved = overview?.totalProblemsSolved ?? 0;
    const easySolved = overview?.difficulty.easy ?? 0;
    const mediumSolved = overview?.difficulty.medium ?? 0;
    const hardSolved = overview?.difficulty.hard ?? 0;
    const totalAvailable = overview?.totalAvailable.total ?? 7;
    const acceptanceRate = overview?.acceptanceRate ?? '0.0%';
    const totalSubmissions = overview?.totalSubmissions ?? 0;
    const dayStreak = activity?.currentStreak ?? 0;
    const maxStreak = activity?.longestStreak ?? 0;

    // Fast dynamic global rank calculation
    let globalRank = 1;
    if (problemsSolved > 0) {
      try {
        const betterSolvers = await withTimeout(
          this.prisma.submission.groupBy({
            by: ['userId'],
            where: { verdict: 'ACCEPTED' },
            having: {
              problemId: {
                _count: {
                  gt: problemsSolved,
                },
              },
            },
          }),
          1500,
          []
        );
        globalRank = Math.max(1, (betterSolvers?.length ?? 0) + 1);
      } catch {
        globalRank = 1;
      }
    }

    // Dynamic rating computed from accepted problems and verified activity
    const contestRating = Math.max(1200, 1200 + problemsSolved * 60 + Math.min(150, totalSubmissions * 4) + dayStreak * 15);

    const userAttempts = Array.isArray(userAttemptsRaw) ? userAttemptsRaw : [];
    const publishedTests = Array.isArray(publishedTestsRaw) ? publishedTestsRaw : [];
    const attemptByTestId = new Map(userAttempts.map((a) => [a.testId, a]));
    const nowTs = Date.now();
    const userCreatedAtTs = user.createdAt ? new Date(user.createdAt).getTime() : 0;

    // Authoritative test attendance & missed calculation:
    // - Exclude DRAFT / unpublished tests unless student has an actual attempt
    // - Exclude tests that ended before the student registered
    // - Only mark a test MISSED if its endTime has passed and no attempt was started
    const allEligibleTestsMap = new Map<string, any>();
    for (const t of publishedTests) {
      const endTs = t.endTime ? new Date(t.endTime).getTime() : null;
      if (endTs !== null && userCreatedAtTs > 0 && endTs < userCreatedAtTs && !attemptByTestId.has(t.id)) {
        continue; // Test concluded before student joined NUMU
      }
      allEligibleTestsMap.set(t.id, t);
    }
    for (const att of userAttempts) {
      if (att.test && !allEligibleTestsMap.has(att.testId)) {
        allEligibleTestsMap.set(att.testId, att.test);
      }
    }

    let testsAttended = 0;
    let testsCompleted = 0;
    let testsMissed = 0;
    const conductedTests: any[] = [];

    for (const [testId, test] of allEligibleTestsMap.entries()) {
      const attempt = attemptByTestId.get(testId);
      const endTs = test.endTime ? new Date(test.endTime).getTime() : null;
      const startTs = test.startTime ? new Date(test.startTime).getTime() : null;

      if (attempt) {
        testsAttended++;
        const isCompleted = attempt.status === 'SUBMITTED';
        if (isCompleted) testsCompleted++;

        conductedTests.push({
          id: testId,
          testName: test.title ?? `Weekly Assessment ${test.weekNumber ? `#${test.weekNumber}` : ''}`.trim(),
          type: test.weekNumber ? 'Weekly' : 'Assessment',
          status: isCompleted ? 'ATTENDED' : 'INCOMPLETE',
          date: new Date(attempt.startedAt || attempt.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          score: attempt.score ?? 0,
          accuracy: Math.round(attempt.percentage ?? 0),
          rank: null,
          ratingChange: attempt.passed ? 15 : 0,
          timeSpent:
            attempt.submittedAt && attempt.startedAt
              ? `${Math.max(1, Math.round((new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime()) / 60000))} mins`
              : '—',
          topic: 'Comprehensive Assessment',
        });
      } else if (endTs !== null && endTs < nowTs) {
        // Deadline passed without any attempt -> genuinely MISSED
        testsMissed++;
        conductedTests.push({
          id: testId,
          testName: test.title ?? `Weekly Assessment ${test.weekNumber ? `#${test.weekNumber}` : ''}`.trim(),
          type: test.weekNumber ? 'Weekly' : 'Assessment',
          status: 'MISSED',
          date: new Date(test.endTime).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          score: 0,
          accuracy: 0,
          rank: null,
          ratingChange: 0,
          timeSpent: '—',
          topic: 'Comprehensive Assessment',
        });
      } else if (startTs !== null && startTs > nowTs) {
        // Upcoming scheduled test: neither attended nor missed yet
        continue;
      }
    }

    const totalTestsConducted = testsAttended + testsMissed;

    return {
      ...user,
      stats: {
        problemsSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        totalAvailable,
        acceptanceRate,
        totalSubmissions,
        dayStreak,
        maxStreak,
        contestRating,
        totalTestsConducted,
        testsAttended,
        testsMissed,
        testsCompleted,
        projectsCompleted: 0,
        globalRank,
      },
      topicProgress: topicProgress?.topics ?? [],
      badges: badges ?? [],
      activity: activity ?? null,
      recentSubmissions: history?.items ?? [],
      tests: {
        totalConducted: totalTestsConducted,
        attended: testsAttended,
        missed: testsMissed,
        history: conductedTests,
      },
    };
  }
}
