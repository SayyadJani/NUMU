import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import {
  ExecutionProvider,
  ExecutionJob,
  ExecutionResult,
} from './execution-provider.interface';
import { SubmissionVerdict } from '@numu/types';
import { LanguageRegistry } from '../registry/language.registry';
import { DriverRegistry } from '../registry/driver.registry';

/**
 * High-concurrency semaphore & deterministic execution result cache
 * to absorb 1,000+ simultaneous student submissions without overwhelming
 * Judge0 or PostgreSQL connection pools.
 */
class ExecutionConcurrencyPool {
  private active = 0;
  private readonly waitQueue: Array<() => void> = [];

  constructor(private readonly maxConcurrentBatches: number) {}

  async acquire(): Promise<void> {
    if (this.active < this.maxConcurrentBatches) {
      this.active++;
      return;
    }
    return new Promise<void>((resolve) => {
      this.waitQueue.push(() => {
        this.active++;
        resolve();
      });
    });
  }

  release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.waitQueue.shift();
    if (next) next();
  }
}

/**
 * Judge0 language ID mapping verified against Judge0 CE v1.13.1.
 */
const LANGUAGE_ID_MAP: Record<string, number> = {
  python: 71, // Python 3.8.1
  python3: 71,
  cpp: 54, // C++ (GCC 9.2.0)
  'cpp-gcc9': 54,
  'cpp-gcc7': 52, // C++ (GCC 7.4.0)
  java: 62, // Java (OpenJDK 13.0.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
  js: 63,
  node: 63,
  typescript: 74, // TypeScript (3.7.4)
  ts: 74,
};

interface Judge0Status {
  id: number;
  description: string;
}

interface Judge0Response {
  token: string;
  status_id?: number;
  status?: Judge0Status;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  exit_code?: number | null;
  time?: string | null;
  memory?: number | null;
}

@Injectable()
export class Judge0ExecutionProvider implements ExecutionProvider {
  private readonly logger = new Logger(Judge0ExecutionProvider.name);

  private readonly baseUrl: string;
  private readonly authToken: string;
  private readonly timeoutMs: number;
  private readonly pollIntervalMs: number;
  private readonly maxPollAttempts: number;
  private readonly batchPool = new ExecutionConcurrencyPool(32);
  private readonly executionCache = new Map<string, { result: ExecutionResult; expiresAt: number }>();
  private readonly inFlightJobs = new Map<string, Promise<ExecutionResult>>();
  private static readonly CACHE_TTL_MS = 120_000; // 2 min deterministic cache
  private static readonly MAX_CACHE_ENTRIES = 5000;

  private computeJobCacheKey(job: ExecutionJob): string {
    return createHash('sha256')
      .update(`${job.language}::${job.sourceCode}::${job.stdin}::${job.expectedOutput ?? ''}`)
      .digest('hex');
  }

  private getCachedJobResult(key: string): ExecutionResult | null {
    const entry = this.executionCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.executionCache.delete(key);
      return null;
    }
    return entry.result;
  }

  private setCachedJobResult(key: string, result: ExecutionResult): void {
    if (result.verdict === 'INTERNAL_ERROR' || result.verdict === 'TIME_LIMIT_EXCEEDED') {
      return;
    }
    if (this.executionCache.size >= Judge0ExecutionProvider.MAX_CACHE_ENTRIES) {
      const oldestKey = this.executionCache.keys().next().value;
      if (oldestKey) this.executionCache.delete(oldestKey);
    }
    this.executionCache.set(key, {
      result,
      expiresAt: Date.now() + Judge0ExecutionProvider.CACHE_TTL_MS,
    });
  }

  constructor(
    private readonly configService: ConfigService,
    private readonly languageRegistry: LanguageRegistry,
    private readonly driverRegistry: DriverRegistry,
  ) {
    this.baseUrl = (
      this.configService.get<string>('JUDGE0_BASE_URL') || 'http://127.0.0.1:2358'
    ).replace(/\/+$/, '');
    this.authToken = this.configService.get<string>('JUDGE0_AUTH_TOKEN') || '';
    this.timeoutMs = Number(this.configService.get<number>('JUDGE0_TIMEOUT_MS')) || 15000;
    this.pollIntervalMs =
      Number(this.configService.get<number>('JUDGE0_POLL_INTERVAL_MS')) || 350;
    this.maxPollAttempts =
      Number(this.configService.get<number>('JUDGE0_MAX_POLL_ATTEMPTS')) || 60;
  }

  /**
   * Executes a single test case (used for 'Run Code' or ad-hoc runs).
   * Deduplicates identical in-flight runs and serves deterministic cached results.
   */
  async runSingle(job: ExecutionJob): Promise<ExecutionResult> {
    const cacheKey = this.computeJobCacheKey(job);
    const cached = this.getCachedJobResult(cacheKey);
    if (cached) return cached;

    const existingInFlight = this.inFlightJobs.get(cacheKey);
    if (existingInFlight) return existingInFlight;

    const promise = (async () => {
      await this.batchPool.acquire();
      try {
        const token = await this.dispatchSubmission(job);
        const res = await this.pollUntilTerminal(token, job.expectedOutput);
        this.setCachedJobResult(cacheKey, res);
        return res;
      } finally {
        this.batchPool.release();
        this.inFlightJobs.delete(cacheKey);
      }
    })();

    this.inFlightJobs.set(cacheKey, promise);
    return promise;
  }

  /**
   * Submits a batch of test cases for evaluation (used for formal 'Submit Code').
   * Uses Judge0's native POST /submissions/batch endpoint (single HTTP call for up to 20 test cases)
   * bounded by the concurrency semaphore so 1,000 simultaneous student submits queue cleanly.
   */
  async submitBatch(jobs: ExecutionJob[]): Promise<{ tokens: string[] }> {
    if (jobs.length === 0) return { tokens: [] };

    await this.batchPool.acquire();
    try {
      const submissions = jobs.map((job) => this.buildSubmissionPayload(job));
      const url = `${this.baseUrl}/submissions/batch?base64_encoded=true`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (this.authToken) {
        headers['X-Auth-Token'] = this.authToken;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ submissions }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (response.ok) {
        const data = (await response.json()) as Array<{ token?: string }>;
        if (Array.isArray(data) && data.length === jobs.length && data.every((d) => Boolean(d.token))) {
          return { tokens: data.map((d) => d.token!) };
        }
      }
    } catch (err) {
      this.logger.warn(`Batch submission endpoint fallback to parallel single dispatch: ${err}`);
    } finally {
      this.batchPool.release();
    }

    const tokens = await Promise.all(
      jobs.map(async (job) => {
        try {
          return await this.dispatchSubmission(job);
        } catch (err) {
          this.logger.error(`Failed to dispatch batch job: ${err}`);
          return `error_dispatch_${Date.now()}`;
        }
      }),
    );

    return { tokens };
  }

  /**
   * Retrieves results for a batch of previously dispatched jobs using Judge0's
   * native GET /submissions/batch?tokens=...&base64_encoded=true endpoint in a single poll loop.
   */
  async getBatchResults(
    tokens: string[],
    expectedOutputs?: string[],
  ): Promise<{ isComplete: boolean; results: ExecutionResult[] }> {
    if (tokens.length === 0) return { isComplete: true, results: [] };

    const validIndices: number[] = [];
    const validTokens: string[] = [];
    const finalResults: (ExecutionResult | null)[] = tokens.map((token, idx) => {
      if (token.startsWith('error_dispatch_')) {
        return {
          stdout: null,
          stderr: 'Failed to dispatch job to Judge0 execution engine',
          compileOutput: null,
          runtimeMs: null,
          memoryKb: null,
          statusId: 13,
          verdict: 'INTERNAL_ERROR' as const,
        };
      }
      validIndices.push(idx);
      validTokens.push(token);
      return null;
    });

    if (validTokens.length === 0) {
      return { isComplete: true, results: finalResults as ExecutionResult[] };
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (this.authToken) {
      headers['X-Auth-Token'] = this.authToken;
    }

    const pendingTokenSet = new Set<string>(validTokens);
    const tokenToIndex = new Map<string, number>();
    validTokens.forEach((t, i) => tokenToIndex.set(t, validIndices[i]!));

    for (let attempt = 1; attempt <= this.maxPollAttempts && pendingTokenSet.size > 0; attempt++) {
      try {
        const activeTokens = Array.from(pendingTokenSet);
        const batchUrl = `${this.baseUrl}/submissions/batch?tokens=${activeTokens.join(',')}&base64_encoded=true`;
        const response = await fetch(batchUrl, {
          method: 'GET',
          headers,
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (response.ok) {
          const payload = (await response.json()) as { submissions?: Judge0Response[] };
          const list = payload.submissions || [];
          for (const item of list) {
            if (!item || !item.token) continue;
            const statusId = item.status?.id ?? item.status_id ?? 1;
            if (statusId >= 3) {
              const origIdx = tokenToIndex.get(item.token);
              if (origIdx !== undefined) {
                finalResults[origIdx] = this.normalizeResult(item, expectedOutputs?.[origIdx]);
                pendingTokenSet.delete(item.token);
              }
            }
          }
        }
      } catch (err) {
        this.logger.warn(`Batch poll attempt ${attempt} failed: ${err}`);
      }

      if (pendingTokenSet.size > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.pollIntervalMs));
      }
    }

    // Fill any remaining timed-out tokens
    for (let i = 0; i < finalResults.length; i++) {
      if (!finalResults[i]) {
        finalResults[i] = {
          stdout: null,
          stderr: `Execution timed out waiting for result after ${this.maxPollAttempts * this.pollIntervalMs}ms`,
          compileOutput: null,
          runtimeMs: null,
          memoryKb: null,
          statusId: 5,
          verdict: 'TIME_LIMIT_EXCEEDED',
        };
      }
    }

    return { isComplete: true, results: finalResults as ExecutionResult[] };
  }

  /**
   * Builds Base64-encoded Judge0 submission payload for a single ExecutionJob.
   */
  private buildSubmissionPayload(job: ExecutionJob): Record<string, any> {
    const langConfig = this.languageRegistry.get(job.language);
    const languageId = langConfig?.judge0Id ?? this.resolveLanguageId(job.language);
    const prepared = this.driverRegistry.prepareCode(job.language, job.sourceCode);
    const base64Source = Buffer.from(prepared.sourceCode, 'utf-8').toString('base64');
    const base64Stdin = job.stdin
      ? Buffer.from(job.stdin, 'utf-8').toString('base64')
      : '';

    const cpuTimeLimit = job.cpuTimeLimitMs
      ? job.cpuTimeLimitMs / 1000
      : langConfig?.defaultCpuLimitMs
        ? langConfig.defaultCpuLimitMs / 1000
        : 2.0;
    const memoryLimit = job.memoryLimitKb ?? (langConfig?.defaultMemoryLimitKb ?? 262144);

    const payload: Record<string, any> = {
      language_id: languageId,
      source_code: base64Source,
      stdin: base64Stdin,
      cpu_time_limit: Math.min(5.0, Math.max(0.5, cpuTimeLimit)),
      wall_time_limit: Math.min(10.0, Math.max(2.0, cpuTimeLimit * 2.5)),
      memory_limit: memoryLimit,
      max_file_size: 1024,
      enable_network: false,
    };

    if (prepared.compilerOptions) {
      payload['compiler_options'] = prepared.compilerOptions;
    }

    return payload;
  }

  /**
   * Dispatches a single code execution job to Judge0 with Base64 encoding.
   */
  private async dispatchSubmission(job: ExecutionJob): Promise<string> {
    const payload = this.buildSubmissionPayload(job);

    const url = `${this.baseUrl}/submissions?base64_encoded=true&wait=false`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (this.authToken) {
      headers['X-Auth-Token'] = this.authToken;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Judge0 submission creation failed with HTTP ${response.status}: ${errorText}`,
      );
    }

    const data = (await response.json()) as { token: string };
    if (!data.token) {
      throw new Error('Judge0 response missing submission token');
    }

    return data.token;
  }

  /**
   * Bounded polling loop querying Judge0 until a terminal status is returned.
   */
  private async pollUntilTerminal(
    token: string,
    expectedOutput?: string,
  ): Promise<ExecutionResult> {
    const url = `${this.baseUrl}/submissions/${token}?base64_encoded=true`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (this.authToken) {
      headers['X-Auth-Token'] = this.authToken;
    }

    for (let attempt = 1; attempt <= this.maxPollAttempts; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers,
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (!response.ok) {
          throw new Error(`Judge0 poll returned HTTP ${response.status}`);
        }

        const data = (await response.json()) as Judge0Response;
        const statusId = data.status?.id ?? data.status_id ?? 1;

        // Status ID >= 3 indicates terminal state
        if (statusId >= 3) {
          return this.normalizeResult(data, expectedOutput);
        }
      } catch (err) {
        this.logger.warn(`Polling attempt ${attempt} for token ${token} failed: ${err}`);
      }

      await new Promise((resolve) => setTimeout(resolve, this.pollIntervalMs));
    }

    // Polling deadline exceeded
    return {
      stdout: null,
      stderr: `Execution timed out waiting for result after ${
        this.maxPollAttempts * this.pollIntervalMs
      }ms`,
      compileOutput: null,
      runtimeMs: null,
      memoryKb: null,
      statusId: 5,
      verdict: 'TIME_LIMIT_EXCEEDED',
    };
  }

  private static readonly MAX_OUTPUT_CHARS = 16384;

  private decodeAndBoundBase64(b64?: string | null): string | null {
    if (!b64) return null;
    const decoded = Buffer.from(b64, 'base64').toString('utf-8');
    if (decoded.length > Judge0ExecutionProvider.MAX_OUTPUT_CHARS) {
      return (
        decoded.slice(0, Judge0ExecutionProvider.MAX_OUTPUT_CHARS) +
        '\n...[output truncated at 16KB limit]'
      );
    }
    return decoded;
  }

  /**
   * Decodes Base64 outputs and normalizes Judge0 status into NUMU ExecutionResult.
   */
  private normalizeResult(
    raw: Judge0Response,
    expectedOutput?: string,
  ): ExecutionResult {
    const statusId = raw.status?.id ?? raw.status_id ?? 13;

    const stdout = this.decodeAndBoundBase64(raw.stdout);
    const stderr = this.decodeAndBoundBase64(raw.stderr);
    const compileOutput = this.decodeAndBoundBase64(raw.compile_output);

    const runtimeMs = raw.time ? Math.round(parseFloat(raw.time) * 1000) : null;
    const memoryKb = raw.memory ?? null;

    let verdict: SubmissionVerdict;

    switch (statusId) {
      case 3: // Accepted
        if (expectedOutput !== undefined && expectedOutput !== null && expectedOutput.trim() !== '') {
          const cleanUser = stdout ? stdout.trim() : '';
          const cleanExpected = expectedOutput.trim();
          verdict = cleanUser === cleanExpected ? 'ACCEPTED' : 'WRONG_ANSWER';
        } else {
          verdict = 'ACCEPTED';
        }
        break;
      case 4:
        verdict = 'WRONG_ANSWER';
        break;
      case 5:
        verdict = 'TIME_LIMIT_EXCEEDED';
        break;
      case 6:
        verdict = 'COMPILATION_ERROR';
        break;
      case 7:
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
        verdict = 'RUNTIME_ERROR';
        break;
      case 13:
      default:
        verdict = 'INTERNAL_ERROR';
        break;
    }

    return {
      stdout,
      stderr,
      compileOutput,
      runtimeMs,
      memoryKb,
      statusId,
      verdict,
    };
  }

  /**
   * Resolves NUMU language slug to Judge0 ID.
   */
  private resolveLanguageId(slug: string): number {
    const normalized = slug.toLowerCase().trim();
    const id = LANGUAGE_ID_MAP[normalized];
    if (!id) {
      throw new Error(`Unsupported language slug: "${slug}"`);
    }
    return id;
  }

  /**
   * Prepares and adapts source code for target execution runtime via DriverRegistry.
   */
  private prepareSourceCode(job: ExecutionJob): string {
    return this.driverRegistry.prepareCode(job.language, job.sourceCode).sourceCode;
  }
}


