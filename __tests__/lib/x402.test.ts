import { describe, expect, it } from 'vitest';
import { extractPaymentTxHash } from '@/lib/x402';

describe('x402 helpers', () => {
  const txHash = `0x${'a'.repeat(64)}`;

  it('extracts a tx hash from x-payment-txhash first', () => {
    const req = new Request('https://example.com', {
      headers: {
        'x-payment-txhash': txHash,
        'x-payment': 'garbage-header',
      },
    });

    expect(extractPaymentTxHash(req)).toBe(txHash);
  });

  it('accepts a raw tx hash from x-payment as a compatibility fallback', () => {
    const req = new Request('https://example.com', {
      headers: {
        'x-payment': txHash,
      },
    });

    expect(extractPaymentTxHash(req)).toBe(txHash);
  });

  it('rejects opaque payment blobs that are not raw tx hashes', () => {
    const req = new Request('https://example.com', {
      headers: {
        'x-payment': 'base64-encoded-payment-proof',
      },
    });

    expect(extractPaymentTxHash(req)).toBeNull();
  });
});
