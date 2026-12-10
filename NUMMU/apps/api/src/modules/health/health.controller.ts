import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Health check and database connectivity probe' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  async check() {
    let dbStatus = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'disconnected';
    }

    const isProd = process.env['NODE_ENV'] === 'production';

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      ...(!isProd && {
        uptime: process.uptime(),
        environment: process.env['NODE_ENV'] || 'development',
      }),
    };
  }
}
