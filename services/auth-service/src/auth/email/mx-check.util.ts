import { promises as dns } from 'node:dns';

export type MxResult = 'ok' | 'no_mail_domain' | 'unknown';

//  Cheap domain filter, NOT proof the mailbox exists.
//
// - 'ok'              the domain has MX records (mail can be delivered).
// - 'no_mail_domain'  DNS clearly says the domain does not exist or has no MX.
// - 'unknown'         the lookup timed out or DNS was unreachable.
//
//  We only reject signups on a clear 'no_mail_domain'. On 'unknown' we let the
//  request through, so a flaky resolver never blocks a real user. A domain with
//  an A record but no MX can still legally receive mail, so we treat "no MX but
//  NXDOMAIN is false" as acceptable too.

export async function checkMailDomain(domain: string): Promise<MxResult> {
  try {
    const records = await dns.resolveMx(domain);
    if (records.length > 0) return 'ok';
    return 'no_mail_domain';
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;

    if (code === 'ENOTFOUND' || code === 'ENODATA') {
      return 'no_mail_domain';
    }
    // Timeouts, EAI_AGAIN, resolver unreachable, etc.
    return 'unknown';
  }
}

export function domainOf(email: string): string {
  const at = email.lastIndexOf('@');
  return at === -1 ? '' : email.slice(at + 1).toLowerCase();
}
