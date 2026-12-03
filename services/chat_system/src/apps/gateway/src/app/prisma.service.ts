import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../../../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      adapter: new PrismaPg(
        {
          connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL,
          max: Math.max(1, Number(process.env.DB_POOL_MAX ?? 10) || 10),
          connectionTimeoutMillis: 5000,
          idleTimeoutMillis: 30000,
        },
        {
          onPoolError: () => {},
          onConnectionError: () => {},
        },
      ),
    });
  }
  async onModuleInit() {
    for (let i = 1; i <= 5; i++) {
      try {
        await this.$connect();
        return;
      } catch {
        if (i < 5) await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  onModuleDestroy() {
    return this.$disconnect();
  }
}