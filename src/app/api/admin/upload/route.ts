import { NextRequest, NextResponse } from 'next/server';
import { getManagedStoragePathFromUrl } from '@/lib/admin/uploads';
import { createAdminClient } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/adminSession';
import { verifySameOrigin } from '@/lib/security';

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof body?.url === 'string' ? body.url : '';
  const objectPath = getManagedStoragePathFromUrl(url);

  if (!objectPath) {
    return NextResponse.json({ error: 'Only portfolio bucket media can be deleted' }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase.storage.from('portfolio-images').remove([objectPath]);

  if (error) {
    console.error('Storage delete error:', error.message);
    return NextResponse.json({ error: 'Failed to delete media' }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}
