import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy {
  constructor(configService: ConfigService) {
    const adapter = new PrismaPg(
      {
        connectionString: configService.getOrThrow<string>('DATABASE_URL'),
        max: 5,
      },
      {
        schema: 'auth',
      },
    );
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect(); // open the pool once at boot, fail fast if the DB is down
  }

  async onModuleDestroy() {
    await this.$disconnect(); // release pool connections on graceful shutdown
  }
}
