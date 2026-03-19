/**
 * Simple in-memory rate limiter for API functions.
 * Best-effort only — durable/shared rate limiting should live outside the process.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number | null;
}

const cache = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS = 10;

let lastCleanup = Date.now();
let lastTimestampCleanup = Date.now();
const CLEANUP_INTERVAL_MS = 60000;

function cleanupExpired() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  cache.forEach((entry, key) => {
    if (now > entry.resetAt) {
      cache.delete(key);
    }
  });
}

export function checkRateLimit(identifier: string): RateLimitResult {
  cleanupExpired();

  const now = Date.now();
  const entry = cache.get(identifier);

  if (entry && now > entry.resetAt) {
    cache.delete(identifier);
  }

  const current = cache.get(identifier);

  if (!current) {
    cache.set(identifier, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS - 1, retryAfterSeconds: null };
  }

  if (current.count >= MAX_REQUESTS) {
    const retryAfterMs = current.resetAt - now;
    const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  current.count++;
  cache.set(identifier, current);
  return { allowed: true, remaining: MAX_REQUESTS - current.count, retryAfterSeconds: null };
}

export const rateLimit = checkRateLimit;

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(',')[0]?.trim();
  return first || null;
}

/**
 * Prefer trusted platform headers over user-controlled forwarding headers.
 * Do not use x-forwarded-for unless your edge explicitly sanitizes it.
 */
export function getRateLimitIdentifier(req: Request): string {
  const vercelForwardedFor = firstHeaderValue(req.headers.get('x-vercel-forwarded-for'));
  if (vercelForwardedFor) return vercelForwardedFor;

  const realIp = firstHeaderValue(req.headers.get('x-real-ip'));
  if (realIp) return realIp;

  const cfConnectingIp = firstHeaderValue(req.headers.get('cf-connecting-ip'));
  if (cfConnectingIp) return cfConnectingIp;

  return 'unknown';
}

export function clampPositiveInt(
  value: string | null,
  fallback: number,
  max: number,
  min = 1
): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

const timestampCache = new Map<string, number>();

export function checkCooldown(identifier: string, cooldownMs: number): {
  allowed: boolean;
  retryAfterSeconds: number | null;
} {
  cleanupTimestampCache(cooldownMs);

  const now = Date.now();
  const lastRequest = timestampCache.get(identifier) || 0;
  if (now - lastRequest < cooldownMs) {
    const retryAfter = Math.ceil((cooldownMs - (now - lastRequest)) / 1000);
    return { allowed: false, retryAfterSeconds: retryAfter };
  }

  timestampCache.set(identifier, now);
  return { allowed: true, retryAfterSeconds: null };
}

function cleanupTimestampCache(cooldownMs: number) {
  const now = Date.now();
  if (now - lastTimestampCleanup < CLEANUP_INTERVAL_MS) return;
  lastTimestampCleanup = now;

  timestampCache.forEach((timestamp, key) => {
    if (now - timestamp > cooldownMs) {
      timestampCache.delete(key);
    }
  });
}
