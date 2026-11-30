import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class PresenceReader implements OnModuleDestroy {
  private readonly redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { maxRetriesPerRequest: 3 });

  constructor() {
    this.redis.on('error', (err) => console.error('Redis error:', err.message));
  }

  async statuses(ids: bigint[]) {  
    const offline = new Map(ids.map((id) => [String(id), 'offline']));  
    if (!ids.length) return offline;  
    let values: (string | null)[];  
    try {  
      values = await this.redis.mget(ids.map((id) => `user:${id}:presence`));  
    } catch (e) {  
      console.error('presence mget failed, defaulting to offline:', e);  
      return offline;                       // Redis down -> everyone shows offline, no 500  
    }  
    return new Map(ids.map((id, index) => {  
      const value = values[index];  
      let status = 'offline';  
      if (value) {
        try { status = JSON.parse(value).status ?? 'offline'; } catch { status = 'offline'; }  
      }  
      return [String(id), ['online', 'idle', 'dnd'].includes(status) ? status : 'offline'];  
    }));  
  }  

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
