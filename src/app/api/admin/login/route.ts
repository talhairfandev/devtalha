import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSession,
} from '@/lib/adminSession';
import {
  getClientIp,
  getRetryAfterSeconds,
  recordFailure,
  resetFailures,
  type RateLimitOptions,
} from '@/lib/rateLimit';
import { verifySameOrigin } from '@/lib/security';

const LOGIN_LIMIT: RateLimitOptions = {
  maxFailures: 5,
  windowMs: 15 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
};

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function passwordsMatch(input: string, expected: string): boolean {
  return timingSafeEqual(sha256(input), sha256(expected));
}

function tooManyAttempts(retryAfter: number) {
  const minutes = Math.ceil(retryAfter / 60);
  return NextResponse.json(
    {
      error: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfter,
    },
    { status: 429, headers: { 'Retry-After': String(retryAfter), 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const key = `login:${getClientIp(req.headers)}`;

  const lockedFor = getRetryAfterSeconds(key);
  if (lockedFor > 0) return tooManyAttempts(lockedFor);

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: 'Admin login is not configured' }, { status: 500 });
  }

  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === 'string' && body.password.length <= 1024 ? body.password : '';

  if (password && passwordsMatch(password, expected)) {
    const session = await createAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Server is missing SESSION_SECRET (min 32 characters)' },
        { status: 500, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    resetFailures(key);
    const res = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
    res.cookies.set(ADMIN_COOKIE_NAME, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
      path: '/',
    });
    return res;
  }

  const newLock = recordFailure(key, LOGIN_LIMIT);
  if (newLock > 0) return tooManyAttempts(newLock);

  // Small fixed delay slows down scripted guessing
  await new Promise((resolve) => setTimeout(resolve, 600));
  return NextResponse.json(
    { error: 'Invalid password' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}
