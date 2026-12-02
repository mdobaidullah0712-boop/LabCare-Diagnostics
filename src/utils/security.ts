import type { StaffMember } from '../types';

/**
 * FIPS-180-4 synchronous SHA-256 implementation (works in both HTTPS & non-HTTPS LAN origins
 * where window.crypto.subtle may be unavailable).
 */
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

function encodeUtf8Bytes(input: string): Uint8Array {
  if (textEncoder) {
    return textEncoder.encode(input);
  }
  const encoded = unescape(encodeURIComponent(input));
  const bytes = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    bytes[i] = encoded.charCodeAt(i);
  }
  return bytes;
}

export function sha256Hex(input: string): string {
  const bytes = encodeUtf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hi, false);
  view.setUint32(paddedLen - 4, lo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(n => n.toString(16).padStart(8, '0'))
    .join('');
}

export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let r = 0;
    do {
      window.crypto.getRandomValues(arr);
      r = arr[0];
    } while (r >= limit);
    return r % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function cryptoRandomToken(byteLength = 12): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

const HASH_ROUNDS = 1000;

/**
 * Generates a salted, stretched SHA-256 password hash in format:
 * `sha256$<rounds>$<saltHex>$<digestHex>`
 */
export function hashPassword(plainPassword: string, existingSalt?: string): string {
  const salt = existingSalt || cryptoRandomToken(16);
  let digest = sha256Hex(`labcare-sec-v1:${salt}:${plainPassword}`);
  for (let i = 1; i < HASH_ROUNDS; i++) {
    digest = sha256Hex(`${digest}:${salt}:${plainPassword}`);
  }
  return `sha256$${HASH_ROUNDS}$${salt}$${digest}`;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyStaffPassword(staff: Pick<StaffMember, 'loginPassword' | 'passwordHash'>, candidatePassword: string): boolean {
  if (!candidatePassword) return false;
  if (staff.passwordHash && staff.passwordHash.startsWith('sha256$')) {
    const parts = staff.passwordHash.split('$');
    if (parts.length !== 4) return false;
    const rounds = Math.min(5000, Math.max(1, Number(parts[1]) || HASH_ROUNDS));
    const salt = parts[2];
    const expectedHex = parts[3];
    let digest = sha256Hex(`labcare-sec-v1:${salt}:${candidatePassword}`);
    for (let i = 1; i < rounds; i++) {
      digest = sha256Hex(`${digest}:${salt}:${candidatePassword}`);
    }
    return constantTimeEqual(digest, expectedHex);
  }
  if (staff.loginPassword) {
    return constantTimeEqual(staff.loginPassword, candidatePassword);
  }
  return false;
}

export function validateStrongPassword(password: string): { valid: boolean; error?: string } {
  const trimmed = password || '';
  if (trimmed.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long under Security Mode.' };
  }
  if (!/[A-Za-z]/.test(trimmed) || !/[0-9]/.test(trimmed)) {
    return { valid: false, error: 'Password must include both letters and numbers for security.' };
  }
  return { valid: true };
}

/**
 * Ensures any StaffMember persisted or held in React state has a salted SHA-256 hash
 * and never exposes a plaintext password in storage or DOM state.
 */
export function migrateStaffRecordSecurity(member: StaffMember): StaffMember {
  if (member.passwordHash && member.passwordHash.startsWith('sha256$')) {
    return member.loginPassword ? { ...member, loginPassword: '' } : member;
  }
  if (member.loginPassword) {
    return {
      ...member,
      passwordHash: hashPassword(member.loginPassword),
      loginPassword: ''
    };
  }
  return member;
}

/**
 * Escapes HTML special characters before interpolating user/patient strings into printable HTML documents.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

/**
 * Validates URLs used inside printable HTML templates / iframes, blocking javascript: and executable schemes.
 */
export function sanitizeUrl(url: string | undefined | null, fallback = ''): string {
  const raw = (url || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();

  if (lower.startsWith('/') && !lower.startsWith('//')) {
    return raw;
  }
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    return raw;
  }
  if (lower.startsWith('data:image/')) {
    if (lower.startsWith('data:image/svg+xml')) {
      if (lower.includes('<script') || /\son\w+\s*=/.test(lower) || lower.includes('javascript:')) {
        return fallback;
      }
      return raw;
    }
    if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i.test(raw)) {
      return raw;
    }
    return fallback;
  }
  return fallback;
}

export function sanitizePlainText(value: unknown, maxLength = 500): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Safe JSON parsing for localStorage & sessionStorage so corrupted data never whitescreens the app.
 */
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback) && !Array.isArray(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function safeStorageSetItem(key: string, value: string): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return true;
    }
    return false;
  } catch (err) {
    console.warn(`Unable to persist localStorage key "${key}":`, err);
    return false;
  }
}

/**
 * Resizes & compresses uploaded photos/signatures before storing in state/localStorage
 * so large camera images don't lag rendering or trigger QuotaExceededError.
 */
export function compressImageFileToDataUrl(
  file: File,
  options: { maxDimension?: number; preserveTransparency?: boolean; quality?: number } = {}
): Promise<string> {
  const { maxDimension = 480, preserveTransparency = false, quality = 0.82 } = options;
  return new Promise((resolve, reject) => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      reject(new Error('Unsupported image format. Only PNG, JPG, or WebP images are permitted.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read uploaded image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = preserveTransparency || file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// -------------------- Brute-Force Rate Limiting --------------------

interface RateLimitEntry {
  failures: number;
  lockedUntil: number;
}

const LOGIN_LIMITS_KEY = 'ldms_sec_login_limits';
const PORTAL_LIMIT_KEY = 'ldms_sec_portal_limit';

function getLimitMap(storageKey: string): Record<string, RateLimitEntry> {
  if (typeof window === 'undefined') return {};
  return safeJsonParse<Record<string, RateLimitEntry>>(localStorage.getItem(storageKey), {});
}

function saveLimitMap(storageKey: string, map: Record<string, RateLimitEntry>): void {
  safeStorageSetItem(storageKey, JSON.stringify(map));
}

export function checkLoginRateLimit(identifier: string): { allowed: boolean; remainingSeconds: number; failures: number } {
  const key = identifier.trim().toLowerCase() || '__global__';
  const map = getLimitMap(LOGIN_LIMITS_KEY);
  const entry = map[key] || map['__global__'];
  if (!entry) return { allowed: true, remainingSeconds: 0, failures: 0 };

  const now = Date.now();
  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      remainingSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      failures: entry.failures
    };
  }
  return { allowed: true, remainingSeconds: 0, failures: entry.failures };
}

export function recordFailedLoginAttempt(identifier: string): { locked: boolean; remainingSeconds: number; attemptsRemaining: number } {
  const MAX_FAILURES = 5;
  const LOCK_DURATION_MS = 5 * 60 * 1000;
  const key = identifier.trim().toLowerCase() || '__global__';
  const map = getLimitMap(LOGIN_LIMITS_KEY);
  const current = map[key] || { failures: 0, lockedUntil: 0 };
  const now = Date.now();

  const nextFailures = current.lockedUntil > 0 && current.lockedUntil <= now ? 1 : current.failures + 1;
  const shouldLock = nextFailures >= MAX_FAILURES;
  const lockedUntil = shouldLock ? now + LOCK_DURATION_MS : 0;

  map[key] = { failures: nextFailures, lockedUntil };
  saveLimitMap(LOGIN_LIMITS_KEY, map);

  return {
    locked: shouldLock,
    remainingSeconds: shouldLock ? Math.ceil(LOCK_DURATION_MS / 1000) : 0,
    attemptsRemaining: Math.max(0, MAX_FAILURES - nextFailures)
  };
}

export function clearLoginRateLimit(identifier: string): void {
  const key = identifier.trim().toLowerCase() || '__global__';
  const map = getLimitMap(LOGIN_LIMITS_KEY);
  if (map[key]) {
    delete map[key];
    saveLimitMap(LOGIN_LIMITS_KEY, map);
  }
}

export function checkPortalLookupRateLimit(): { allowed: boolean; remainingSeconds: number } {
  if (typeof window === 'undefined') return { allowed: true, remainingSeconds: 0 };
  const entry = safeJsonParse<RateLimitEntry>(sessionStorage.getItem(PORTAL_LIMIT_KEY), { failures: 0, lockedUntil: 0 });
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { allowed: false, remainingSeconds: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  return { allowed: true, remainingSeconds: 0 };
}

export function recordPortalLookupFailure(): { locked: boolean; remainingSeconds: number } {
  if (typeof window === 'undefined') return { locked: false, remainingSeconds: 0 };
  const MAX_PORTAL_FAILURES = 6;
  const LOCK_MS = 60 * 1000;
  const entry = safeJsonParse<RateLimitEntry>(sessionStorage.getItem(PORTAL_LIMIT_KEY), { failures: 0, lockedUntil: 0 });
  const now = Date.now();
  const nextFailures = entry.lockedUntil > 0 && entry.lockedUntil <= now ? 1 : entry.failures + 1;
  const shouldLock = nextFailures >= MAX_PORTAL_FAILURES;
  const next: RateLimitEntry = {
    failures: nextFailures,
    lockedUntil: shouldLock ? now + LOCK_MS : 0
  };
  try {
    sessionStorage.setItem(PORTAL_LIMIT_KEY, JSON.stringify(next));
  } catch {}
  return { locked: shouldLock, remainingSeconds: shouldLock ? 60 : 0 };
}

export function clearPortalLookupRateLimit(): void {
  try {
    sessionStorage.removeItem(PORTAL_LIMIT_KEY);
  } catch {}
}
