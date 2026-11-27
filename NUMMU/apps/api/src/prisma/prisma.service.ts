import { Injectable, type OnModuleInit, type OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

const TRANSIENT_DB_ERROR_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export function isTransientPrismaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  if (code && TRANSIENT_DB_ERROR_CODES.has(code)) return true;
  const msg = String((err as { message?: string }).message || '');
  return (
    msg.includes("Can't reach database server") ||
    msg.includes('Server has closed the connection') ||
    msg.includes('Connection terminated unexpectedly') ||
    msg.includes('Timed out fetching a new connection')
  );
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(configService: ConfigService) {
    const dbUrl = configService.get<string>('DATABASE_URL') || process.env['DATABASE_URL'];
    super(
      dbUrl
        ? {
            datasources: {
              db: { url: dbUrl },
            },
          }
        : undefined,
    );
  }

  /**
   * Run a Prisma query with an automatic reconnect + single retry on transient cloud DB drops (P1001/P1017).
   */
  async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (isTransientPrismaError(err)) {
        this.logger.warn(
          `Transient DB connection drop (${(err as { code?: string }).code ?? 'NET'}). Reconnecting and retrying once...`,
        );
        try {
          await this.$connect();
        } catch {
          // ignore reconnect failure; retry fn() below so caller receives authoritative error
        }
        return await fn();
      }
      throw err;
    }
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL database');
    } catch (err) {
      this.logger.warn(
        `Database connection not established on boot: ${(err as Error).message}. Verify DATABASE_URL in .env if PostgreSQL is running.`,
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
