import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Throttle } from '@nestjs/throttler';
import { OrganizationRole } from '@prisma/client';
import { AdminOnly } from '../../common/decorators/admin-only.decorator';

export class VerifySolutionTestCaseItemDto {
  @IsString()
  @MaxLength(20000)
  input!: string;

  @IsString()
  @MaxLength(20000)
  expectedOutput!: string;
}

export class VerifyProblemSolutionDto {
  @IsString()
  @MaxLength(32)
  language!: string;

  @IsString()
  @MaxLength(65535)
  code!: string;

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => VerifySolutionTestCaseItemDto)
  testCases!: VerifySolutionTestCaseItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  problemSlug?: string;
}

export class BulkProblemsPayloadDto {
  @IsArray()
  @ArrayMaxSize(500)
  records!: BulkProblemRecordInput[];

  @IsOptional()
  @IsBoolean()
  autoCreateMissingTopics?: boolean;

  @IsOptional()
  @IsBoolean()
  skipDuplicates?: boolean;
}
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator';
import { AdminService, type BulkProblemRecordInput } from './admin.service';
import { StudentTrackingService } from './student-tracking.service';
import {
  type FeatureType,
  type StudentEventType,
} from './tracking/tracking-types';

@ApiTags('Admin Management & Analytics')
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly studentTrackingService: StudentTrackingService,
  ) {}

  // ── Phase 1: System Audit Report ──
  @Get('analytics/audit-report')
  @ApiOperation({
    summary:
      'Admin: Live system audit report across Questions, Topics, Tests, Streaks, Activity, and Analytics',
  })
  getSystemAuditReport() {
    return this.studentTrackingService.getSystemAuditReport();
  }

  // ── Topics & Curriculum Distribution ──
  @Get('topics-curriculum')
  @ApiOperation({
    summary: 'Admin: Get all DSA topics with difficulty distribution & submission accuracy',
  })
  getTopicsCurriculum() {
    return this.adminService.getTopicsWithCurriculumStats();
  }

  // ── Solution & Test Case Verification Before Question Bank Save ──
  @Post('problems/verify-solution')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin: Verify reference solution against test cases via Judge0 before saving to Question Bank',
  })
  verifyProblemSolution(@Body() body: VerifyProblemSolutionDto) {
    return this.adminService.verifyProblemSolution(body);
  }

  // ── Bulk Problem Validation & Import ──
  @Post('problems/bulk/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin: Validate bulk problem JSON/CSV records before importing',
  })
  validateBulkProblems(@Body() body: BulkProblemsPayloadDto) {
    return this.adminService.validateBulkProblems(body?.records || []);
  }

  @Post('problems/bulk/import')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Admin: Import validated bulk problems into the shared question bank',
  })
  importBulkProblems(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: BulkProblemsPayloadDto,
  ) {
    return this.adminService.importBulkProblems(user.id, body?.records || [], {
      autoCreateMissingTopics: body?.autoCreateMissingTopics,
      skipDuplicates: body?.skipDuplicates,
    });
  }

  // ── Submissions & Judge0 Evaluation Management ──
  @Get('submissions')
  @ApiOperation({
    summary: 'Admin: Paginated list of all student submissions with verdict/language filters',
  })
  listSubmissions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('verdict') verdict?: string,
    @Query('status') status?: string,
    @Query('language') language?: string,
    @Query('problemId') problemId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.adminService.listAdminSubmissions(user, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
      verdict,
      status,
      language,
      problemId,
      userId,
    });
  }

  @Get('submissions/:id')
  @ApiOperation({
    summary: 'Admin: Get full submission details (code, stdout, stderr, compileError, runtime)',
  })
  getSubmissionById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.adminService.getAdminSubmissionById(user, id);
  }

  // ── Batches (Organizations) & Batch-Wise Analytics ──
  @Get('batches')
  @ApiOperation({
    summary: 'Admin: List all batches/colleges with student & trainer metrics',
  })
  listBatches(@CurrentUser() user: AuthenticatedUser) {
    return this.adminService.listBatches(user);
  }

  @Post('batches')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Admin: Create a new student batch / organization' })
  createBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { name: string; slug?: string; description?: string },
  ) {
    return this.adminService.createBatch(user, body);
  }

  @Patch('batches/:id')
  @ApiOperation({ summary: 'Admin: Update batch details' })
  updateBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string },
  ) {
    return this.adminService.updateBatch(user, id, body);
  }

  @Delete('batches/:id')
  @ApiOperation({ summary: 'Admin: Delete a batch' })
  deleteBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.adminService.deleteBatch(user, id);
  }

  @Get('batches/:id/analytics')
  @ApiOperation({
    summary:
      'Admin: Detailed batch analytics, topic performance, student comparisons, and attention alerts',
  })
  getBatchAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.adminService.getBatchAnalytics(user, id);
  }

  @Post('batches/:id/members')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin: Assign students or trainers to a batch',
  })
  assignBatchMembers(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { userIds: string[]; role?: OrganizationRole },
  ) {
    return this.adminService.assignBatchMembers(user, id, body);
  }

  @Delete('batches/:id/members/:userId')
  @ApiOperation({ summary: 'Admin: Remove a student or trainer from a batch' })
  removeBatchMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.adminService.removeBatchMember(user, id, userId);
  }

  // ── Phase 7 & 10: Complete Student-Wise 360° Analytics Endpoints ──

  @Get('students/:id/analytics')
  @ApiOperation({
    summary:
      'Admin: Complete 360° student analytics (overview, question ledger, topic completion across all tracks, test attendance, daily streak heatmap, weekly/monthly trends, and insights)',
  })
  getStudentAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('tzOffsetMinutes') tzOffsetMinutes?: string,
  ) {
    return this.studentTrackingService.getStudentFullAnalytics(user, id, {
      tzOffsetMinutes: tzOffsetMinutes !== undefined ? Number(tzOffsetMinutes) : undefined,
    });
  }

  @Get('students/:id/overview')
  @ApiOperation({
    summary: 'Admin: Student overview profile, registration, batches, streak summary, and top KPIs',
  })
  getStudentOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentOverview(user, id);
  }

  @Get('students/:id/activity')
  @ApiOperation({
    summary: 'Admin: Student chronological activity event stream and 365-day learning heatmap',
  })
  getStudentActivity(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentActivity(user, id);
  }

  @Get('students/:id/question-progress')
  @ApiOperation({
    summary:
      'Admin: Detailed question-level progress (unique attempted/solved/unsolved, first-try solves, revisited, difficulty breakdown, per-question ledger)',
  })
  getStudentQuestionProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentQuestionProgress(user, id);
  }

  @Get('students/:id/topic-progress')
  @ApiOperation({
    summary:
      'Admin: Topic completion tracking across DSA, Core CS, System Design, and Development tracks',
  })
  getStudentTopicProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentTopicProgress(user, id);
  }

  @Get('students/:id/assessment-history')
  @ApiOperation({
    summary:
      'Admin: Student assessment history with marks, percentages, duration, proctoring violations, and per-question answers',
  })
  getStudentAssessmentHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentAssessmentHistory(user, id);
  }

  @Get('students/:id/attendance')
  @ApiOperation({
    summary:
      'Admin: Student assessment attendance ledger (assigned, attended, completed, missed, incomplete, not started)',
  })
  getStudentAttendance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentAttendance(user, id);
  }

  @Get('students/:id/streaks')
  @ApiOperation({
    summary:
      'Admin: Student daily qualifying activity streaks, active/inactive days, and 365-day calendar',
  })
  getStudentStreaks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentStreaks(user, id);
  }

  @Get('students/:id/performance')
  @ApiOperation({
    summary:
      'Admin: Student weekly/monthly performance trends, strongest/weakest topics, and data-verified recommendations',
  })
  getStudentPerformance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.studentTrackingService.getStudentPerformance(user, id);
  }

  @Post('students/:id/activity-events')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin: Record an idempotent student activity event',
  })
  recordStudentActivityEvent(
    @Param('id') studentId: string,
    @Body()
    body: {
      eventType: StudentEventType;
      featureType: FeatureType;
      entityId: string;
      topicId?: string;
      assessmentId?: string;
      batchId?: string;
      idempotencyKey?: string;
      xpAmount?: number;
      metadata?: Record<string, unknown>;
    },
  ) {
    return this.studentTrackingService.recordActivityEvent({
      userId: studentId,
      ...body,
      source: 'admin',
    });
  }

  // ── Phase 8 & 10: Admin-Wide Student Analytics, Batch Comparisons & Topic Completion ──

  @Get('analytics/students')
  @ApiOperation({
    summary:
      'Admin: Platform-wide student tracking dashboard with leaderboards, attention alerts, and multi-dimensional filters',
  })
  getAdminWideStudentsAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('batchId') batchId?: string,
    @Query('topicSlug') topicSlug?: string,
    @Query('difficulty') difficulty?: string,
    @Query('assessmentId') assessmentId?: string,
    @Query('activityStatus') activityStatus?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.studentTrackingService.getAdminWideStudentAnalytics(user, {
      search,
      batchId,
      topicSlug,
      difficulty,
      assessmentId,
      activityStatus,
      startDate,
      endDate,
      sortBy,
      sortOrder,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('analytics/batches')
  @ApiOperation({
    summary: 'Admin: Batch-wise student participation, submissions, and test attempt analytics',
  })
  getAdminBatchesAnalytics(@CurrentUser() user: AuthenticatedUser) {
    return this.adminService.listBatches(user);
  }

  @Get('analytics/topics')
  @ApiOperation({
    summary: 'Admin: Topic-wise student completion and curriculum accuracy analytics',
  })
  getAdminTopicsAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Query('batchId') batchId?: string,
  ) {
    return this.studentTrackingService.getAdminTopicsAnalyticsSummary(user, batchId);
  }

  @Get('analytics/dashboard-intelligence')
  @ApiOperation({
    summary:
      'Admin: Executive dashboard intelligence (7d/30d/90d trends, WoW deltas, 4-track funnel, bottlenecks, batch readiness, exam attendance radar, and Judge0 health)',
  })
  getDashboardIntelligence(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
    @Query('batchId') batchId?: string,
    @Query('gradYear') gradYear?: string,
  ) {
    return this.adminService.getDashboardIntelligence(user, {
      days: days ? Number(days) : undefined,
      batchId: batchId || undefined,
      gradYear: gradYear ? Number(gradYear) : undefined,
    });
  }

  @Post('analytics/nudge-students')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin: Send targeted in-app intervention nudges/reminders to flagged students',
  })
  nudgeStudents(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      userIds: string[];
      title: string;
      message: string;
      linkUrl?: string;
      category?: 'ASSIGNMENTS' | 'TESTS' | 'SYSTEM';
    },
  ) {
    return this.adminService.nudgeStudents(user, body);
  }
}
