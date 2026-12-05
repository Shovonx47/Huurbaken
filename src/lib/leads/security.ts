import 'server-only';

import crypto from 'node:crypto';

// Unambiguous uppercase alphabet excluding visually similar 0/O/1/I characters.
const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Derives a keyed HMAC-SHA256 digest so raw client IP addresses are never persisted. */
export function hashClientIp(ip: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(ip).digest('hex');
}

/** Reads the first client IP from `x-forwarded-for`, falling back safely when running locally. */
export function extractClientIp(headerList: Headers): string {
  const forwarded = headerList.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first && first.length <= 128) {
      return first;
    }
  }
  const realIp = headerList.get('x-real-ip')?.trim();
  if (realIp && realIp.length <= 128) {
    return realIp;
  }
  return '127.0.0.1';
}

export function generateCandidateReference(): string {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += REF_ALPHABET[crypto.randomInt(0, REF_ALPHABET.length)];
  }
  return `HB-${suffix}`;
}

export async function generateUniqueReference(
  existsFn: (ref: string) => Promise<boolean>,
): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = generateCandidateReference();
    if (!(await existsFn(candidate))) {
      return candidate;
    }
  }
  throw new Error('Could not allocate unique lead reference after multiple attempts');
}

/** Signs form mount timestamps with HMAC-SHA256 so `< 3s` bot timing cannot be forged client-side. */
export function signFormStartToken(timestampMs: number, secret: string): string {
  const payload = String(timestampMs);
  const sig = crypto.createHmac('sha256', secret).update(`form-start:${payload}`).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyFormStartToken(token: string | undefined, secret: string): number | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!/^\d{10,16}$/.test(payload) || !/^[a-f0-9]{64}$/.test(sig)) {
    return null;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`form-start:${payload}`)
    .digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) {
    return null;
  }
  const ts = Number.parseInt(payload, 10);
  const ageMs = Date.now() - ts;
  // Reject tokens older than 48 hours to avoid indefinite replay, or negative clock drift.
  if (!Number.isFinite(ts) || ageMs < 0 || ageMs > 48 * 3600 * 1000) {
    return null;
  }
  return ts;
}

/** Escapes HTML special characters explicitly for safe interpolation. */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strips CR/LF/control chars so user input cannot inject SMTP/email headers. */
export function stripHeaderControlChars(input: string): string {
  return input.replace(/[\r\n\0\u0000-\u001f]+/g, ' ').trim();
}
