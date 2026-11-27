/**
 * Submissions Service for NUMU Web Application
 * Connects directly to verified NestJS backend /submissions endpoints via apiClient.
 */

import { apiClient } from '@/lib/api/api-client';
import { ApiClient } from '@/lib/api/api-client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type {
  SubmitCodeInput,
  RunCodeInput,
  RunResult,
  SubmissionDetail,
  PaginatedSubmissionsResult,
  SubmissionQuery,
} from '@numu/types';

/**
 * Direct Execution API Client
 * In local development, calls the NestJS backend (`http://localhost:4000/api/v1`) directly with
 * `credentials: 'include'` (CORS enabled) to bypass Next.js dev rewrite proxy's 30s socket timeout
 * (`ECONNRESET` / `socket hang up`) during multi-testcase Judge0 runs.
 * Falls back transparently to the standard `apiClient` if direct connection is not applicable.
 */
const directExecutionClient =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? new ApiClient('http://localhost:4000/api/v1')
    : apiClient;

export const submissionsService = {
  /**
   * Run code against sample or custom test cases.
   */
  async runCode(payload: RunCodeInput): Promise<RunResult> {
    return directExecutionClient.post<RunResult>(ENDPOINTS.SUBMISSIONS.RUN, payload, {
      timeoutMs: 90000,
    });
  },

  /**
   * Submit code for full evaluation against hidden test cases.
   */
  async submitCode(payload: SubmitCodeInput): Promise<SubmissionDetail> {
    return directExecutionClient.post<SubmissionDetail>(ENDPOINTS.SUBMISSIONS.SUBMIT, payload, {
      timeoutMs: 90000,
    });
  },

  /**
   * Retrieve submission by ID with execution verdict and statistics.
   */
  async getSubmissionById(id: string): Promise<SubmissionDetail> {
    return apiClient.get<SubmissionDetail>(ENDPOINTS.SUBMISSIONS.BY_ID(id));
  },

  /**
   * Retrieve submission history for the authenticated user.
   */
  async getSubmissions(query?: SubmissionQuery): Promise<PaginatedSubmissionsResult> {
    const params: Record<string, string | number | undefined> = {};
    if (query?.page) params['page'] = query.page;
    if (query?.limit) params['limit'] = query.limit;
    if (query?.problemSlug) params['problemSlug'] = query.problemSlug;
    if (query?.verdict) params['verdict'] = query.verdict;

    return apiClient.get<PaginatedSubmissionsResult>(ENDPOINTS.SUBMISSIONS.LIST, { params });
  },
};
