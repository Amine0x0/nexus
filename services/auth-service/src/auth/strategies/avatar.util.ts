import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ALLOWED_HOST = 'cdn.intra.42.fr';
const MAX_BYTES = 2 * 1024 * 1024;
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

// Returns the public URL of the stored copy, or null on any failure.
// It never throws: a broken avatar must not block sign-in.
export async function mirrorIntraAvatar(
  sourceUrl: string,
  accessToken: string,
  providerId: string,
  dir: string,
  publicBase: string,
): Promise<string | null> {
  try {
    const url = new URL(sourceUrl);
    if (url.protocol !== 'https:' || url.hostname !== ALLOWED_HOST) return null;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    });
    if (!res.ok) return null;

    const type = res.headers.get('content-type')?.split(';')[0].trim() ?? '';
    const ext = EXT[type];
    if (!ext) return null;

    const declared = Number(res.headers.get('content-length') ?? 0);
    if (declared > MAX_BYTES) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_BYTES) return null;

    // The hash is in the file name, so the URL changes only when the picture
    // does. That also invalidates your cached profile payload correctly.
    const hash = createHash('sha256').update(buf).digest('hex').slice(0, 16);
    const name = `intra42-${providerId}-${hash}.${ext}`;

    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), buf);
    return `${publicBase}/${name}`;
  } catch {
    return null;
  }
}