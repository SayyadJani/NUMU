export type TestStatus = 'ongoing' | 'upcoming' | 'past';

export interface TestCase {
  input: string;
  expectedOutput: string;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestQuestion {
  id: string;
  number: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  type: 'coding' | 'mcq';
  tags: string[];
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  boilerplate: Record<string, string>;
  testCases: TestCase[];
  mcqOptions?: { id: string; text: string }[];
}

export interface TestItem {
  id: string;
  slug?: string;
  title: string;
  status: TestStatus;
  dateBadge: string;
  fullDate: string;
  questionsCount: number;
  durationMinutes: number;
  typeBadge: string;
  passPercentage: number;
  syllabusTags: string[];
  endsIn?: string | undefined;
  startsIn?: string | undefined;
  score?: number | undefined;
  userRank?: number | undefined;
  questions: TestQuestion[];
}

export interface UserQuestionAnswer {
  questionNumber: number;
  code?: string;
  language?: string;
  mcqOptionId?: string;
  status: 'answered' | 'marked' | 'unanswered';
  timeSpentSeconds: number;
  isMarkedForReview?: boolean;
  isSubmitted?: boolean;
  verdict?: string | null;
  testsPassed?: number;
  totalTests?: number;
  marksAwarded?: number;
}

export interface AttemptQuestion {
  id: string;
  number: number;
  problemId: string;
  slug: string;
  title: string;
  difficulty: string;
  marks: number;
  description: string;
  constraints: string[];
  hints: string[];
  boilerplate: Record<string, string>;
  topics: string[];
  examples: {
    input: string;
    output: string;
    explanation?: string;
  }[];
  testCases: {
    input: string;
    expectedOutput: string;
  }[];
}

export interface AttemptMcqQuestion {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
  topic?: string;
}

export interface McqAnswerState {
  selectedOptionIndex: number | null;
  isMarkedForReview?: boolean;
  timeSpentSeconds?: number;
}

export interface McqResultItem {
  id: string;
  number: number;
  prompt: string;
  options: string[];
  selectedOptionIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  marks: number;
  marksAwarded: number;
  explanation?: string;
  topic?: string;
}

export interface TestAttemptState {
  attemptId: string;
  test: {
    id: string;
    slug: string;
    title: string;
    testType?: 'CODING' | 'MCQ' | 'HYBRID';
    durationMinutes: number;
    passPercentage: number;
    totalMarks: number;
    totalQuestions: number;
    maxTabSwitches?: number;
    requireFullscreen?: boolean;
    disableCopyPaste?: boolean;
  };
  startedAt: string;
  expiresAt: string;
  totalSecondsLeft: number;
  currentQuestion: number;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';
  tabSwitchCount?: number;
  fullscreenExitCount?: number;
  autoSubmitted?: boolean;
  terminationReason?: string | null;
  questions: AttemptQuestion[];
  mcqQuestions?: AttemptMcqQuestion[];
  mcqAnswers?: Record<string, McqAnswerState>;
  answers: Record<number, {
    code: string;
    language: string;
    isMarkedForReview: boolean;
    isSubmitted: boolean;
    status: string;
    verdict?: string | null;
    testsPassed?: number;
    totalTests?: number;
    marksAwarded?: number;
    timeSpentSeconds?: number;
  }>;
}

export interface AutosaveAnswerPayload {
  problemSlug?: string;
  code?: string;
  language?: string;
  mcqId?: string;
  selectedOptionIndex?: number | null;
  isMarkedForReview?: boolean;
  timeSpentSeconds?: number;
  currentQuestionIndex?: number;
}

export interface RunTestCodePayload {
  problemSlug: string;
  language: string;
  code: string;
  customInput?: string;
}

export interface SubmitQuestionPayload {
  problemSlug: string;
  language: string;
  code: string;
}

export interface QuestionSubmissionResult {
  submissionId: string;
  verdict: string;
  testsPassed: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  marksAwarded: number;
  maxMarks: number;
  compileError?: string;
  stdout?: string;
  stderr?: string;
}

export interface FinalizeTestResult {
  attemptId: string;
  testId: string;
  testSlug: string;
  testTitle: string;
  testType?: 'CODING' | 'MCQ' | 'HYBRID';
  status: string;
  score: number;
  codingScore?: number;
  mcqScore?: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
  totalMinutesSpent?: number;
  tabSwitchCount?: number;
  fullscreenExitCount?: number;
  autoSubmitted?: boolean;
  terminationReason?: string | null;
  stats?: {
    totalQuestions: number;
    correctCount: number;
    partialCount: number;
    incorrectCount: number;
    unattemptedCount: number;
  };
  mcqResults?: McqResultItem[];
  questions?: {
    number: number;
    title: string;
    slug: string;
    difficulty: string;
    maxMarks: number;
    marksAwarded: number;
    status: string;
    verdict?: string | null;
    testsPassed: number;
    totalTests: number;
    code?: string | null;
    language: string;
    timeSpentSeconds: number;
  }[];
}
