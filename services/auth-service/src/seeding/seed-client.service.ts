import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SeedEvent = 'created' | 'updated';

export type SeedPayload = {
  userTagId: string;
  username: string;
  email: string;
  avatarUrl: string | null;
};

export type SeedResult =
  | { ok: true; created: number; updated: number }
  | { ok: false; retryable: boolean; error: string };

// Subset of the documented response bodies we care about. The seeder returns
// `{ status, code, message, ... }` on successes and errors alike.
type SeedResponseBody = {
  code?: string;
  message?: string;
  userTagId?: string;
  tables?: { total?: number; created?: number; updated?: number };
};

const DEFAULT_SCHEMAS = 'chat,study,schedule';

const parseBody = (text: string): SeedResponseBody | undefined => {
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as SeedResponseBody)
      : undefined;
  } catch {
    return undefined;
  }
};


@Injectable()
export class SeedClient {
  private readonly endpoint?: string;
  private readonly secret?: string;

  constructor(private readonly config: ConfigService) {
    const base = this.config.get<string>('SEEDER_URL')?.trim().replace(/\/+$/, '');

    const schemas = (this.config.get<string>('SEEDER_SCHEMAS') ?? DEFAULT_SCHEMAS)
      .split(',')
      .map((schema) => schema.trim())
      .filter(Boolean);
    // Commas stay literal, like the README examples (`?schemas=study,chat`);
    // each name is still escaped in case one ever needs it.
    const selector =
      schemas.length > 0
        ? `?schemas=${schemas.map((schema) => encodeURIComponent(schema)).join(',')}`
        : '';

    this.endpoint = base ? `${base}/seed${selector}` : undefined;
    this.secret =
      this.config.get<string>('SEEDER_SHARED_SECRET')?.trim() || undefined;
  }

  get configured(): boolean {
    return Boolean(this.endpoint);
  }

  async send(payload: SeedPayload): Promise<SeedResult> {
    if (!this.endpoint) {
      return { ok: false, retryable: true, error: 'SEEDER_URL is not set' };
    }

    const headers: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json',
    };
    if (this.secret) headers['x-seeder-key'] = this.secret;

    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });

      const text = await res.text().catch(() => '');
      const body = parseBody(text);
      const detail = body?.message ?? text;

      if (!res.ok) {
        const retryable =
          res.status >= 500 ||
          res.status === 429 ||
          (res.status === 404 && body?.code === 'no_user_tables');
        return {
          ok: false,
          retryable,
          error: `${res.status} ${body?.code ?? res.statusText} ${detail}`
            .trim()
            .slice(0, 500),
        };
      }

      if (body?.userTagId && body.userTagId !== payload.userTagId) {
        return {
          ok: false,
          retryable: false,
          error: `seeder stored userTagId ${body.userTagId} but ${payload.userTagId} was sent`,
        };
      }

      return {
        ok: true,
        created: body?.tables?.created ?? 0,
        updated: body?.tables?.updated ?? 0,
      };
    } catch (err) {
      // Timeout or connection refused: transient, safe to retry.
      return { ok: false, retryable: true, error: (err as Error).message };
    }
  }
}
