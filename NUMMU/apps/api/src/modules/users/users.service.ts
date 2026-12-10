import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
  type OnModuleInit,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordService } from '../auth/services/password.service';
import { type CreateUserDto, type AdminUpdateUserDto } from './dto/create-user.dto';
import { type UpdateProfileDto } from './dto/update-profile.dto';
import { type AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { OrganizationRole, Role, type Prisma } from '@prisma/client';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

  async onModuleInit(): Promise<void> {
    // SEC-02: Never auto-seed default admin with a static password in production unless explicitly opted-in
    const isProd = process.env['NODE_ENV'] === 'production';
    const allowSeed = !isProd || process.env['SEED_DEFAULT_ADMIN'] === 'true';
    if (!allowSeed) {
      return;
    }

    try {
      const existing = await this.prisma.user.findUnique({
        where: { email: 'admin@numu.edu' },
      });
      if (!existing) {
        const seedPassword =
          process.env['INITIAL_ADMIN_PASSWORD'] ||
          (isProd ? crypto.randomBytes(18).toString('base64url') : 'Admin@123');
        const passwordHash = await this.passwordService.hash(seedPassword);
        const created = await this.prisma.user.create({
          data: {
            email: 'admin@numu.edu',
            username: 'numu_admin',
            name: 'NUMU Platform Admin',
            passwordHash,
            role: Role.PLATFORM_ADMIN,
            isActive: true,
            isEmailVerified: true,
          },
        });
        await this.prisma.profile.create({
          data: {
            userId: created.id,
            headline: 'NUMU Platform Administrator',
            college: 'NUMU EdTech',
          },
        });
      }
    } catch {
      // Ignore if DB is not yet migrated
    }
  }

  /**
   * SEC-08: Resolves user IDs managed by a non-PLATFORM_ADMIN staff member (TRAINER / COLLEGE_ADMIN).
   */
  private async getManagedStudentIdsForActor(actor?: AuthenticatedUser): Promise<string[] | null> {
    if (!actor || actor.role === Role.PLATFORM_ADMIN) {
      return null;
    }
    const memberships = await this.prisma.organizationMember.findMany({
      where: {
        userId: actor.id,
        role: { in: [OrganizationRole.OWNER, OrganizationRole.ADMIN, OrganizationRole.TRAINER] },
      },
      select: { organizationId: true },
    });
    const orgIds = memberships.map((m) => m.organizationId);
    if (orgIds.length === 0) {
      return [];
    }
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: { in: orgIds } },
      select: { userId: true },
      distinct: ['userId'],
    });
    return members.map((m) => m.userId);
  }

  /**
   * Retrieves public profile for a user by username (or user ID / email prefix fallback).
   */
  async findByUsername(username: string) {
    const cleanUsername = username.toLowerCase().trim();
    const selectShape = {
      id: true,
      username: true,
      name: true,
      role: true,
      createdAt: true,
      profile: {
        select: {
          bio: true,
          headline: true,
          avatarUrl: true,
          college: true,
          gradYear: true,
          githubUrl: true,
          linkedinUrl: true,
          websiteUrl: true,
          location: true,
          skills: true,
        },
      },
    };

    const user = await this.prisma.withRetry(async () => {
      const byUsername = await this.prisma.user.findUnique({
        where: { username: cleanUsername },
        select: selectShape,
      });
      if (byUsername) return byUsername;

      return this.prisma.user.findFirst({
        where: {
          OR: [
            { id: username.trim() },
            { email: cleanUsername },
            { username: { equals: cleanUsername, mode: 'insensitive' } },
          ],
        },
        select: selectShape,
      });
    });

    if (!user) {
      throw new NotFoundException(`User with username "@${cleanUsername}" not found`);
    }

    return user;
  }

  /**
   * Retrieves current authenticated user's complete profile.
   */
  async findMe(userId: string) {
    const user = await this.prisma.withRetry(() =>
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          username: true,
          name: true,
          role: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
          profile: true,
          organizationMembers: {
            select: {
              id: true,
              role: true,
              organization: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  logoUrl: true,
                },
              },
            },
          },
        },
      }),
    );

    if (!user) {
      throw new NotFoundException(`User not found`);
    }

    return user;
  }

  /**
   * Updates permissible profile and user fields for current user.
   */
  async updateMe(userId: string, dto: UpdateProfileDto) {
    const {
      name,
      bio,
      headline,
      avatarUrl,
      college,
      gradYear,
      githubUrl,
      linkedinUrl,
      websiteUrl,
      location,
      skills,
    } = dto;

    await this.prisma.$transaction(async (tx) => {
      if (name !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { name },
        });
      }

      await tx.profile.upsert({
        where: { userId },
        update: {
          ...(bio !== undefined && { bio }),
          ...(headline !== undefined && { headline }),
          ...(avatarUrl !== undefined && { avatarUrl }),
          ...(college !== undefined && { college }),
          ...(gradYear !== undefined && { gradYear }),
          ...(githubUrl !== undefined && { githubUrl }),
          ...(linkedinUrl !== undefined && { linkedinUrl }),
          ...(websiteUrl !== undefined && { websiteUrl }),
          ...(location !== undefined && { location }),
          ...(skills !== undefined && { skills }),
        },
        create: {
          userId,
          bio: bio || null,
          headline: headline || null,
          avatarUrl: avatarUrl || null,
          college: college || null,
          gradYear: gradYear || null,
          githubUrl: githubUrl || null,
          linkedinUrl: linkedinUrl || null,
          websiteUrl: websiteUrl || null,
          location: location || null,
          skills: skills || [],
        },
      });
    });

    return this.findMe(userId);
  }

  /**
   * Lists users with search, role/status filters, and pagination for administrative operations.
   */
  async findAll(
    page = 1,
    limit = 20,
    filters?: { search?: string; role?: Role; isActive?: string },
    actor?: AuthenticatedUser,
  ) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;
    const where: Prisma.UserWhereInput = {};

    // SEC-08: Restrict non-PLATFORM_ADMIN staff to students in batches they manage (if any batches are assigned)
    const managedIds = await this.getManagedStudentIdsForActor(actor);
    if (managedIds !== null && managedIds.length > 0) {
      where.id = { in: managedIds };
    } else if (actor && actor.role !== Role.PLATFORM_ADMIN) {
      // Non-platform admins cannot list other PLATFORM_ADMIN accounts
      where.role = { not: Role.PLATFORM_ADMIN };
    }

    if (filters?.role) {
      if (actor && actor.role !== Role.PLATFORM_ADMIN && filters.role === Role.PLATFORM_ADMIN) {
        throw new ForbiddenException('Insufficient privileges to query PLATFORM_ADMIN accounts');
      }
      where.role = filters.role;
    }

    if (filters?.isActive === 'true') {
      where.isActive = true;
    } else if (filters?.isActive === 'false') {
      where.isActive = false;
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { username: { contains: q, mode: 'insensitive' } },
        { profile: { college: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          name: true,
          role: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          _count: {
            select: {
              submissions: true,
              testAttempts: true,
            },
          },
          profile: {
            select: {
              avatarUrl: true,
              college: true,
              gradYear: true,
              headline: true,
            },
          },
          organizationMembers: {
            select: {
              role: true,
              organization: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map((u) => ({
        ...u,
        submissionsCount: u._count.submissions,
        testAttemptsCount: u._count.testAttempts,
        batches: u.organizationMembers.map((m) => ({
          id: m.organization.id,
          name: m.organization.name,
          slug: m.organization.slug,
          role: m.role,
        })),
      })),
      pagination: {
        page,
        pageSize: limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  /**
   * Retrieves single user by internal ID with recent submissions and test attempts.
   */
  async findOne(id: string, actor?: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        createdAt: true,
        profile: true,
        organizationMembers: {
          select: {
            id: true,
            role: true,
            createdAt: true,
            organization: {
              select: { id: true, name: true, slug: true, description: true },
            },
          },
        },
        testAttempts: {
          orderBy: { startedAt: 'desc' },
          take: 20,
          select: {
            id: true,
            status: true,
            score: true,
            percentage: true,
            passed: true,
            tabSwitchCount: true,
            fullscreenExitCount: true,
            autoSubmitted: true,
            terminationReason: true,
            startedAt: true,
            submittedAt: true,
            test: {
              select: {
                id: true,
                title: true,
                slug: true,
                totalMarks: true,
              },
            },
          },
        },
        submissions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            language: true,
            verdict: true,
            runtimeMs: true,
            testsPassed: true,
            totalTests: true,
            createdAt: true,
            problem: {
              select: {
                id: true,
                title: true,
                slug: true,
                difficulty: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    // SEC-01 & SEC-08: Non-platform admins cannot inspect PLATFORM_ADMIN accounts
    if (actor && actor.role !== Role.PLATFORM_ADMIN && user.role === Role.PLATFORM_ADMIN) {
      throw new ForbiddenException('Insufficient privileges to inspect PLATFORM_ADMIN account');
    }

    return user;
  }

  /**
   * Admin creation of user (student, trainer, or admin) with optional password & profile.
   */
  async create(dto: CreateUserDto, actor?: AuthenticatedUser) {
    const requestedRole = dto.role ?? Role.STUDENT;

    // SEC-01: Only PLATFORM_ADMIN can create non-STUDENT accounts (TRAINER, COLLEGE_ADMIN, PLATFORM_ADMIN)
    if (actor && actor.role !== Role.PLATFORM_ADMIN && requestedRole !== Role.STUDENT) {
      throw new ForbiddenException(
        `Role "${actor.role}" is only authorized to create STUDENT accounts`,
      );
    }

    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictException(`User with email "${email}" already exists`);
    }

    const cleanUsername =
      dto.username?.toLowerCase().trim() ||
      email.split('@')[0]?.replace(/[^a-z0-9_]/g, '') + '_' + Math.floor(100 + Math.random() * 900);

    // SEC-02: Generate cryptographically strong random initial password if none was provided
    const rawPassword =
      dto.password && dto.password.trim().length >= 8
        ? dto.password
        : crypto.randomBytes(16).toString('base64url');
    const passwordHash = await this.passwordService.hash(rawPassword);

    return this.prisma.user.create({
      data: {
        email,
        username: cleanUsername,
        name: dto.name?.trim() || cleanUsername,
        passwordHash,
        role: requestedRole,
        isActive: dto.isActive ?? true,
        isEmailVerified: true,
        profile: {
          create: {
            college: dto.college || null,
            gradYear: dto.gradYear || null,
          },
        },
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        isActive: true,
        profile: true,
        createdAt: true,
      },
    });
  }

  /**
   * Admin update of user account (role, status, credentials, college/profile).
   */
  async adminUpdate(id: string, dto: AdminUpdateUserDto, actor?: AuthenticatedUser) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    // SEC-01: Prevent privilege escalation by TRAINER or COLLEGE_ADMIN
    if (actor && actor.role !== Role.PLATFORM_ADMIN) {
      if (existing.role !== Role.STUDENT) {
        throw new ForbiddenException(
          'Only a PLATFORM_ADMIN can modify staff or administrator accounts',
        );
      }
      if (dto.role !== undefined && dto.role !== Role.STUDENT) {
        throw new ForbiddenException(
          'Only a PLATFORM_ADMIN can promote a user to a staff or administrator role',
        );
      }
    }

    const passwordHash = dto.password
      ? await this.passwordService.hash(dto.password)
      : undefined;

    const shouldRevokeSessions =
      passwordHash !== undefined ||
      dto.isActive === false ||
      (dto.role !== undefined && dto.role !== existing.role);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(dto.email !== undefined && { email: dto.email.toLowerCase().trim() }),
          ...(dto.name !== undefined && { name: dto.name.trim() }),
          ...(dto.username !== undefined && { username: dto.username.toLowerCase().trim() }),
          ...(dto.role !== undefined && { role: dto.role }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(passwordHash !== undefined && { passwordHash }),
        },
      });

      if (dto.college !== undefined || dto.gradYear !== undefined) {
        await tx.profile.upsert({
          where: { userId: id },
          update: {
            ...(dto.college !== undefined && { college: dto.college || null }),
            ...(dto.gradYear !== undefined && { gradYear: dto.gradYear || null }),
          },
          create: {
            userId: id,
            college: dto.college || null,
            gradYear: dto.gradYear || null,
          },
        });
      }

      // Immediately revoke all active sessions & refresh tokens on password reset, deactivation, or role change
      if (shouldRevokeSessions) {
        await tx.session.updateMany({
          where: { userId: id, isRevoked: false },
          data: { isRevoked: true, revokedAt: new Date() },
        });
        await tx.refreshToken.updateMany({
          where: { userId: id, isRevoked: false },
          data: { isRevoked: true },
        });
      }
    });

    return this.findOne(id, actor);
  }

  /**
   * Removes user by ID.
   * Protects historical assessment attempts, submissions, and authored content:
   * if the user has learning/authoring history, soft-deactivates instead of destructive deletion.
   */
  async remove(id: string, actor?: AuthenticatedUser) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            submissions: true,
            testAttempts: true,
            authoredProblems: true,
            authoredTests: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    // SEC-01: Prevent non-PLATFORM_ADMIN from deleting/deactivating staff or admin accounts
    if (actor && actor.role !== Role.PLATFORM_ADMIN && existing.role !== Role.STUDENT) {
      throw new ForbiddenException('Only a PLATFORM_ADMIN can remove staff or administrator accounts');
    }
    if (actor && actor.id === id) {
      throw new ForbiddenException('You cannot delete your own active administrator account');
    }

    const totalHistory =
      existing._count.submissions +
      existing._count.testAttempts +
      existing._count.authoredProblems +
      existing._count.authoredTests;

    if (totalHistory > 0) {
      await this.prisma.user.update({
        where: { id },
        data: { isActive: false },
      });
      return {
        softDeactivated: true,
        message:
          'User has historical submissions or assessment records and was safely deactivated instead of permanently deleted.',
      };
    }

    await this.prisma.user.delete({
      where: { id },
    });
    return { softDeactivated: false, message: 'User account deleted.' };
  }
}
