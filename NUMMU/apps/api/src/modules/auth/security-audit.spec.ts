jest.mock('@nestjs/jwt', () => ({
  JwtService: class MockJwtService {
    sign = jest.fn().mockReturnValue('signed_jwt');
    verify = jest.fn();
  },
}));

import { ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { Role, ContentStatus } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { PracticeService } from '../practice/practice.service';
import { ProblemsService } from '../problems/problems.service';
import { TokenService } from './services/token.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

describe('Phase 2 Security Audit Regression Tests (SEC-01 .. SEC-18)', () => {
  describe('SEC-01: Privilege Escalation Prevention in UsersService', () => {
    const mockPrisma: any = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      profile: {
        upsert: jest.fn(),
      },
      session: {
        updateMany: jest.fn(),
      },
      refreshToken: {
        updateMany: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn(mockPrisma)),
    };
    const mockPasswordService: any = {
      hash: jest.fn().mockResolvedValue('hashed_pw'),
    };

    const trainerActor = {
      id: 'trainer-1',
      email: 'trainer@numu.edu',
      username: 'trainer1',
      name: 'Trainer',
      role: Role.TRAINER,
      isActive: true,
      isEmailVerified: true,
    };

    let usersService: UsersService;

    beforeEach(() => {
      jest.clearAllMocks();
      usersService = new UsersService(mockPrisma, mockPasswordService);
    });

    it('blocks a TRAINER from creating a PLATFORM_ADMIN user', async () => {
      await expect(
        usersService.create(
          {
            email: 'attacker@numu.edu',
            role: Role.PLATFORM_ADMIN,
          },
          trainerActor,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('blocks a TRAINER from promoting a STUDENT to PLATFORM_ADMIN via adminUpdate', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'student-1',
        role: Role.STUDENT,
      });

      await expect(
        usersService.adminUpdate(
          'student-1',
          { role: Role.PLATFORM_ADMIN },
          trainerActor,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('blocks a TRAINER from resetting a PLATFORM_ADMIN password', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'admin-1',
        role: Role.PLATFORM_ADMIN,
      });

      await expect(
        usersService.adminUpdate(
          'admin-1',
          { password: 'CompromisedPassword123' },
          trainerActor,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('SEC-03: TokenService Production JWT Secret Enforcement', () => {
    const origNodeEnv = process.env['NODE_ENV'];

    afterEach(() => {
      process.env['NODE_ENV'] = origNodeEnv;
    });

    it('throws on startup in production if JWT_ACCESS_SECRET is missing or uses the dev placeholder', () => {
      process.env['NODE_ENV'] = 'production';
      const weakConfig = {
        get: jest.fn().mockReturnValue('numu_dev_super_secret_jwt_access_key_min_32_characters'),
      } as unknown as ConfigService;

      expect(() => new TokenService(new JwtService(), weakConfig)).toThrow(/SEC-03/);
    });
  });

  describe('SEC-07: JwtAuthGuard Blocks State-Mutating Requests During DB Outage', () => {
    it('throws 503 ServiceUnavailableException on POST requests when DB throws P1001', async () => {
      const mockReflector = {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector;
      const mockTokenService = {
        verifyAccessToken: jest.fn().mockReturnValue({
          sub: 'user-1',
          email: 'u@numu.edu',
          username: 'u1',
          role: Role.STUDENT,
          sid: 'sess-1',
        }),
      } as unknown as TokenService;
      const mockPrisma = {
        user: {
          findUnique: jest.fn().mockRejectedValue({
            code: 'P1001',
            message: "Can't reach database server",
          }),
        },
      } as any;

      const guard = new JwtAuthGuard(mockReflector, mockTokenService, mockPrisma);
      const mockContext: any = {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({
            method: 'POST',
            originalUrl: '/api/v1/submissions',
            headers: { authorization: 'Bearer valid_jwt' },
            cookies: {},
          }),
        }),
      };

      await expect(guard.canActivate(mockContext)).rejects.toThrow(ServiceUnavailableException);
    });
  });

  describe('SEC-11: ProblemsService Blocks isTestOnly Problems & Hides Solutions During Active Exam', () => {
    const studentUser = {
      id: 'student-1',
      email: 's@numu.edu',
      username: 's1',
      name: 'Student',
      role: Role.STUDENT,
      isActive: true,
      isEmailVerified: true,
    };

    it('rejects student access to isTestOnly problems on GET /problems/:slug', async () => {
      const mockPrisma: any = {
        problem: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'prob-exam-1',
            slug: 'secret-exam-problem',
            status: ContentStatus.PUBLISHED,
            isTestOnly: true,
            topics: [],
            examples: [],
            testCases: [],
            solutions: [{ id: 'sol-1', language: 'python', code: 'print(42)' }],
          }),
        },
      };
      const service = new ProblemsService(mockPrisma);

      await expect(service.findBySlug('secret-exam-problem', studentUser)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('strips reference solutions and editorial when student has an active IN_PROGRESS test containing the problem', async () => {
      const mockPrisma: any = {
        problem: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'prob-1',
            slug: 'two-sum',
            title: 'Two Sum',
            difficulty: 'EASY',
            status: ContentStatus.PUBLISHED,
            isTestOnly: false,
            description: 'Find two numbers',
            constraints: [],
            hints: ['Hint 1'],
            editorial: 'Full editorial solution',
            boilerplate: {},
            topics: [],
            examples: [],
            testCases: [],
            solutions: [{ id: 'sol-1', language: 'python', code: 'return [0,1]' }],
          }),
        },
        testAttempt: {
          findFirst: jest.fn().mockResolvedValue({ id: 'active-attempt-1' }),
        },
      };

      const service = new ProblemsService(mockPrisma);
      const res = await service.findBySlug('two-sum', studentUser);

      expect(res.solutions).toEqual([]);
      expect(res.editorial).toBeNull();
      expect(res.hints).toEqual([]);
    });
  });

  describe('SEC-15: PracticeService Ignores Client-Spoofed xpAmount & idempotencyKey', () => {
    it('awards server-policy XP (15) instead of client-supplied xpAmount (99999)', async () => {
      let capturedCreateData: any = null;
      const mockPrisma: any = {
        xpTransaction: {
          create: jest.fn().mockImplementation(({ data }) => {
            capturedCreateData = data;
            return Promise.resolve({
              id: 'xp-1',
              amount: data.amount,
              createdAt: new Date(),
            });
          }),
        },
      };

      const service = new PracticeService(mockPrisma);
      const result = await service.recordStudentPracticeEvent('student-1', {
        eventType: 'CORE_QUIZ_PASSED',
        featureType: 'CORE_CS',
        entityId: 'dbms-q1',
        xpAmount: 99999,
        idempotencyKey: 'attacker-forged-key',
      });

      expect(result.xpAwarded).toBe(15);
      expect(capturedCreateData.amount).toBe(15);
      expect(capturedCreateData.idempotencyKey).toBe('core_quiz_passed:student-1:core_cs:dbms-q1');
    });
  });
});
