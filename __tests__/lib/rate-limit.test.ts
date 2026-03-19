import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('rate-limit', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('allows the first request', async () => {
    const { checkRateLimit: rl } = await import('@/lib/rate-limit');
    const result = rl('test-ip-1');
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(9);
    expect(result.retryAfterSeconds).toBeNull();
  });

  it('allows up to 10 requests in a window', async () => {
    const { checkRateLimit: rl } = await import('@/lib/rate-limit');
    const ip = 'test-ip-2';
    for (let i = 0; i < 10; i++) {
      const result = rl(ip);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9 - i);
    }
  });

  it('blocks the 11th request with retryAfterSeconds', async () => {
    const { checkRateLimit: rl } = await import('@/lib/rate-limit');
    const ip = 'test-ip-3';
    for (let i = 0; i < 10; i++) {
      rl(ip);
    }
    const blocked = rl(ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeTypeOf('number');
    expect(blocked.retryAfterSeconds!).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds!).toBeLessThanOrEqual(60);
  });

  it('tracks IPs independently', async () => {
    const { checkRateLimit: rl } = await import('@/lib/rate-limit');
    for (let i = 0; i < 10; i++) rl('ip-a');
    expect(rl('ip-a').allowed).toBe(false);
    expect(rl('ip-b').allowed).toBe(true);
  });

  it('prefers trusted platform headers for request identity', async () => {
    const { getRateLimitIdentifier } = await import('@/lib/rate-limit');
    const req = new Request('https://example.com', {
      headers: {
        'x-forwarded-for': '203.0.113.10',
        'x-vercel-forwarded-for': '198.51.100.5',
        'x-real-ip': '198.51.100.9',
      },
    });

    expect(getRateLimitIdentifier(req)).toBe('198.51.100.5');
  });

  it('clamps positive integers safely', async () => {
    const { clampPositiveInt } = await import('@/lib/rate-limit');

    expect(clampPositiveInt('5', 20, 50)).toBe(5);
    expect(clampPositiveInt('999', 20, 50)).toBe(50);
    expect(clampPositiveInt('0', 20, 50)).toBe(1);
    expect(clampPositiveInt('abc', 20, 50)).toBe(20);
  });

  it('enforces cooldown windows', async () => {
    const { checkCooldown } = await import('@/lib/rate-limit');
    const first = checkCooldown('cooldown-ip', 1000);
    const second = checkCooldown('cooldown-ip', 1000);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(false);
    expect(second.retryAfterSeconds).toBeGreaterThan(0);
  });
});
