import { createHash } from 'node:crypto';

// tokens are never stored in the clear. presisting sha256(token) and comapre by hadshing the presented value, in case of database leak
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
