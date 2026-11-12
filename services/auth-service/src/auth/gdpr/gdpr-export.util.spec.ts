import { describe, expect, it } from 'vitest';
import { isExportFormat, toCsv, toPdf } from './gdpr-export.util.js';

const snapshot = {
  meta: { service: 'auth-service', formats: ['json', 'csv', 'pdf'] },
  account: { username: 'alice', emailVerified: true, avatarUrl: null },
  sessions: [{ ipAddress: '127.0.0.1', userAgent: 'curl/8' }],
};

describe('gdpr-export.util', () => {
  it('recognises only the supported formats', () => {
    expect(isExportFormat('json')).toBe(true);
    expect(isExportFormat('csv')).toBe(true);
    expect(isExportFormat('pdf')).toBe(true);
    expect(isExportFormat('xml')).toBe(false);
    expect(isExportFormat(undefined)).toBe(false);
  });

  it('renders a CSV with a header and section/field/value rows', () => {
    const csv = toCsv({
      ...snapshot,
      account: { ...snapshot.account, note: 'hello, world' },
    });
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('Section,Field,Value');
    expect(lines).toContain('account,username,alice');
    expect(lines).toContain('account,emailVerified,yes');
    expect(lines).toContain('account,avatarUrl,');
    expect(lines).toContain('sessions,[1].ipAddress,127.0.0.1');
    // Commas inside a value are quoted.
    expect(lines).toContain('account,note,"hello, world"');
  });

  it('produces a real PDF (magic bytes, non-empty, terminated)', async () => {
    const pdf = await toPdf(snapshot);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(500);
    expect(pdf.includes(Buffer.from('%%EOF'))).toBe(true);
  });
});
