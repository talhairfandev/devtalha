import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/adminSession';
import { getSafeExtensionForMime, verifySameOrigin } from '@/lib/security';

const BUCKET = 'portfolio-images';
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024; // 200 MB

/**
 * Issues a one-time signed upload URL so the browser can send large files
 * straight to Supabase Storage. The file body never passes through Next.js,
 * which avoids the middleware (10 MB) and serverless (4.5 MB on Vercel)
 * request body limits.
 */
export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    contentType?: unknown;
    size?: unknown;
  } | null;

  const contentType = typeof body?.contentType === 'string' ? body.contentType : '';
  const size = typeof body?.size === 'number' ? body.size : 0;

  const ext = getSafeExtensionForMime(contentType, 'media');
  if (!ext) {
    return NextResponse.json(
      { error: 'Unsupported media format. Allowed: JPG, PNG, WebP, AVIF, GIF, MP4, WebM, MOV, OGG, M4V.' },
      { status: 400 }
    );
  }

  if (!Number.isFinite(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `File must be smaller than ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB` },
      { status: 400 }
    );
  }

  // Derive the extension strictly from the validated MIME type and use CSPRNG for the key.
  const path = `${Date.now()}-${randomBytes(8).toString('hex')}.${ext}`;

  const supabase = createAdminClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);

  if (error || !data) {
    if (error) console.error('Signed upload URL error:', error.message);
    return NextResponse.json({ error: 'Could not create upload URL' }, { status: 500 });
  }

  const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(data.path);

  return NextResponse.json(
    {
      path: data.path,
      token: data.token,
      publicUrl: urlData.publicUrl,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
