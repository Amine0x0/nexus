import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../../../generated/prisma/client';

const dbLog = new Logger('PrismaService');

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly log = dbLog;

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
          onPoolError: (err) => dbLog.warn(`PG pool error: ${err.message}`),
          onConnectionError: (err) => dbLog.warn(`PG connection error: ${err.message}`),
        },
      ),
    });
  }
  async onModuleInit() {
    for (let i = 1; i <= 5; i++) {
      try {
        await this.$connect();
        return;
      } catch (e) {
        this.log.warn(`DB connect attempt ${i}/5 failed: ${(e as Error).message}`);
        if (i < 5) await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  onModuleDestroy() {
    return this.$disconnect();
  }
}