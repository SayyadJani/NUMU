export type StudentEventType =
  | 'STUDENT_LOGIN'
  | 'LEARNING_SESSION_STARTED'
  | 'QUESTION_OPENED'
  | 'QUESTION_ATTEMPTED'
  | 'QUESTION_ANSWERED'
  | 'QUESTION_SOLVED'
  | 'QUESTION_FAILED'
  | 'QUESTION_REVISITED'
  | 'TOPIC_STARTED'
  | 'TOPIC_COMPLETED'
  | 'CORE_TOPIC_COMPLETED'
  | 'CORE_QUIZ_FAILED'
  | 'SYSDESIGN_TOPIC_COMPLETED'
  | 'DEV_MILESTONE_COMPLETED'
  | 'ASSESSMENT_STARTED'
  | 'ASSESSMENT_SUBMITTED'
  | 'ASSESSMENT_TIMED_OUT'
  | 'ASSESSMENT_MISSED'
  | 'ASSESSMENT_EVALUATED'
  | 'DSA_CODE_SUBMITTED'
  | 'DSA_SUBMISSION_ACCEPTED'
  | 'DSA_SUBMISSION_REJECTED'
  | 'MCQ_ANSWERED'
  | 'LEARNING_ACTIVITY_COMPLETED';

export type FeatureType =
  | 'DSA'
  | 'CORE_CS'
  | 'SYSTEM_DESIGN'
  | 'DEVELOPMENT'
  | 'ASSESSMENT'
  | 'AUTH'
  | 'GAMIFICATION';

export type TopicCompletionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NEEDS_IMPROVEMENT';

export type AssessmentAttendanceStatus =
  | 'ASSIGNED'
  | 'SCHEDULED'
  | 'NOT_STARTED'
  | 'STARTED'
  | 'SUBMITTED'
  | 'COMPLETED'
  | 'MISSED'
  | 'TIMED_OUT'
  | 'CANCELLED'
  | 'EVALUATION_PENDING';

export interface RecordActivityEventInput {
  userId: string;
  eventType: StudentEventType;
  featureType: FeatureType;
  entityId: string;
  topicId?: string;
  assessmentId?: string;
  batchId?: string;
  idempotencyKey?: string;
  xpAmount?: number;
  metadata?: Record<string, unknown>;
  source?: string;
}

export interface AuditReportItem {
  area: string;
  existingImplementation: string;
  problemIdentified: string;
  requiredFixApplied: string;
  status: 'VERIFIED' | 'FIXED';
  liveMetrics?: Record<string, number | string>;
}

export const QUALIFYING_XP_EVENT_TYPES = new Set<string>([
  'PROBLEM_SOLVED',
  'QUESTION_SOLVED',
  'DSA_SUBMISSION_ACCEPTED',
  'TOPIC_COMPLETED',
  'CORE_TOPIC_COMPLETED',
  'SYSDESIGN_TOPIC_COMPLETED',
  'DEV_MILESTONE_COMPLETED',
  'ASSESSMENT_SUBMITTED',
  'ASSESSMENT_EVALUATED',
  'LEARNING_ACTIVITY_COMPLETED',
]);

// Default timezone offset: Asia/Kolkata (UTC+05:30 -> -330 in JS Date.getTimezoneOffset convention)
export const DEFAULT_TZ_OFFSET_MINUTES = -330;
