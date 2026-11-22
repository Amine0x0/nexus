import { describe, expect, it } from 'vitest';
import { isDependencyUnavailable } from './prisma-errors.js';

const errorWith = (fields: Record<string, unknown>) =>
  Object.assign(new Error('boom'), fields);

describe('isDependencyUnavailable', () => {
  it('flags Prisma codes that mean the database is unreachable', () => {
    for (const code of [
      'P1000',
      'P1001',
      'P1002',
      'P1008',
      'P1010',
      'P1017',
      'P2024',
    ]) {
      expect(isDependencyUnavailable(errorWith({ code }))).toBe(true);
    }
  });

  it('flags the pgbouncer server_login_retry message', () => {
    // The exact wording pgbouncer returns once server_login_retry trips; this is
    // what a Postgres outage looked like in the reproduced incident.
    expect(
      isDependencyUnavailable(
        errorWith({
          code: 'P2010',
          message:
            'Invalid prisma.session.findUnique() invocation: Database error. Code: 08P01. Message: server login has been failing, try again later (server_login_retry)',
        }),
      ),
    ).toBe(true);
  });

  it('flags SQLSTATEs carried only in the message', () => {
    for (const state of [
      '08006',
      '08003',
      '08001',
      '57P01',
      '57P02',
      '57P03',
    ]) {
      expect(
        isDependencyUnavailable(
          errorWith({ message: `Database error. Code: ${state}.` }),
        ),
      ).toBe(true);
    }
  });

  it('flags socket-level connection failures', () => {
    expect(
      isDependencyUnavailable(errorWith({ message: 'connect ECONNREFUSED' })),
    ).toBe(true);
    expect(
      isDependencyUnavailable(
        errorWith({ message: 'Connection terminated unexpectedly' }),
      ),
    ).toBe(true);
    expect(
      isDependencyUnavailable(
        errorWith({ message: 'timeout exceeded when trying to connect' }),
      ),
    ).toBe(true);
  });

  it('flags node-postgres timeout messages thrown as bare Errors', () => {
    // `query_timeout` surfaces as a plain Error, not a Prisma error, so the
    // message is the only signal. Plain Error keeps the test valid across a
    // driver upgrade that only changes wording we do not depend on.
    expect(isDependencyUnavailable(new Error('Query read timeout'))).toBe(true);
    expect(
      isDependencyUnavailable(
        new Error('Connection terminated due to connection timeout'),
      ),
    ).toBe(true);
  });

  it('does not flag ordinary query and constraint errors', () => {
    expect(isDependencyUnavailable(errorWith({ code: 'P2002' }))).toBe(false);
    expect(isDependencyUnavailable(errorWith({ code: 'P2025' }))).toBe(false);
    expect(isDependencyUnavailable(new Error('Invalid password'))).toBe(false);
  });

  it('does not flag values that merely look like numbers', () => {
    // Guards against a bare substring match on "08006" style codes.
    expect(
      isDependencyUnavailable(errorWith({ message: 'user 1080060' })),
    ).toBe(false);
  });

  it('tolerates non-object throwables', () => {
    expect(isDependencyUnavailable('just a string')).toBe(false);
    expect(isDependencyUnavailable(null)).toBe(false);
    expect(isDependencyUnavailable(undefined)).toBe(false);
  });
});
