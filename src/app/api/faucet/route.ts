import { NextRequest, NextResponse } from 'next/server';
import { isAddress } from 'viem';
import { checkCooldown, checkRateLimit, getRateLimitIdentifier } from '@/lib/rate-limit';

const FAUCET_COOLDOWN_MS = 60000;

export async function POST(req: NextRequest) {
  const identifier = getRateLimitIdentifier(req);

  const cooldown = checkCooldown(identifier, FAUCET_COOLDOWN_MS);
  if (!cooldown.allowed) {
    return NextResponse.json(
      { error: `Faucet cooldown. Try again in ${cooldown.retryAfterSeconds}s.` },
      { status: 429, headers: { 'Retry-After': String(cooldown.retryAfterSeconds) } }
    );
  }

  const rateLimitResult = checkRateLimit(identifier);
  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rateLimitResult.retryAfterSeconds || 60) } }
    );
  }

  const apiKeyId = process.env.CDP_API_KEY_ID;
  const apiKeySecret = process.env.CDP_API_KEY_SECRET;

  if (!apiKeyId || !apiKeySecret) {
    return NextResponse.json({ error: 'Faucet not configured' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const { address, token } = body;

    if (!address || typeof address !== 'string' || !isAddress(address)) {
      return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
    }

    const selectedToken = ['eth', 'usdc'].includes(token) ? token : 'eth';

    const { CdpClient } = await import('@coinbase/cdp-sdk');
    const cdp = new CdpClient({
      apiKeyId: apiKeyId.trim(),
      apiKeySecret: apiKeySecret.trim(),
    });

    const result = await cdp.evm.requestFaucet({
      address: address as `0x${string}`,
      network: 'base-sepolia',
      token: selectedToken,
    });

    return NextResponse.json({
      success: true,
      transactionHash: result.transactionHash,
      token: selectedToken,
      network: 'base-sepolia',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[faucet]', message);
    return NextResponse.json({ error: 'Faucet request failed' }, { status: 500 });
  }
}
