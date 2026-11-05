import { Injectable } from '@nestjs/common';
import type { SeedEvent } from './seed-client.service.js';

type SeedOutboxWriter = {
  seedOutbox: {
    create(args: {
      data: { userId: number; userTagId: string; event: SeedEvent };
    }): Promise<unknown>;
  };
};

@Injectable()
export class SeedEventsService {
  async enqueue(
    tx: SeedOutboxWriter,
    userId: number,
    userTagId: string,
    event: SeedEvent,
  ): Promise<void> {
    await tx.seedOutbox.create({ data: { userId, userTagId, event } });
  }


  async enqueueIfChanged(
    tx: SeedOutboxWriter,
    before: { userId: number; userTagId: string } & Record<string, unknown>,
    after: { userId: number; userTagId: string } & Record<string, unknown>,
  ): Promise<void> {
    const fields = ['username', 'email', 'role', 'avatarUrl'] as const;
    const changed = fields.some((f) => before[f] !== after[f]);
    if (changed) {
      await this.enqueue(tx, after.userId, after.userTagId, 'updated');
    }
  }
}
