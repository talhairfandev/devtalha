import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

import { getSectionTags } from '@/lib/admin/cache';
import {
  EDITABLE_FIELDS,
  REQUIRED_MULTI_ROW_FIELDS,
  isAdminSection,
  isMultiRowSection,
  isSingleRowSection,
  type AdminSection,
} from '@/lib/admin/sections';
import { isHomepageSectionKey } from '@/lib/admin/homepageSections';
import { createAdminClient } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/adminSession';
import { getRecordStorageImages, getManagedStoragePathFromUrl } from '@/lib/admin/uploads';
import {
  UUID_REGEX,
  isHttpUrl,
  isValidEmail,
  sanitizeHref,
  sanitizeMediaUrl,
  verifySameOrigin,
} from '@/lib/security';

const MAX_TEXT_LENGTH = 10_000;
const MAX_ARRAY_ITEMS = 100;

const MEDIA_SINGLE_FIELDS = new Set([
  'background_image_url',
  'mobile_background_image_url',
  'media_url',
  'portrait_image_url',
  'profile_image_url',
  'studio_image_url',
  'image_url',
  'hover_image_url',
]);

const MEDIA_LIST_FIELDS = new Set(['images', 'gallery_images']);

const ENUM_FIELDS: Record<string, readonly string[]> = {
  default_theme: ['light', 'dark'],
  background_mode: ['solid', 'image'],
  text_theme: ['light', 'dark'],
  media_type: ['image', 'video'],
};

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function isUnauthorized(req: NextRequest) {
  return !(await isAdminRequest(req));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringArray(value: unknown, maxItemLen = 500) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .slice(0, MAX_ARRAY_ITEMS)
    .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()).slice(0, maxItemLen))
    .filter(Boolean);
}

function toBoundedInt(value: unknown, min = 0, max = 10_000) {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

type SanitizeResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; error: string };

function sanitizePayload(section: AdminSection, raw: Record<string, unknown>): SanitizeResult {
  const editableFields = EDITABLE_FIELDS[section];
  const sanitized: Record<string, unknown> = {};

  for (const field of editableFields) {
    const value = raw[field];
    if (value === undefined) continue;

    if (field === 'overlay_opacity') {
      sanitized[field] = toBoundedInt(value, 0, 100);
      continue;
    }

    if (field === 'sort_order' || field === 'featured_count') {
      sanitized[field] = toBoundedInt(value, 0, 10_000);
      continue;
    }

    if (field in ENUM_FIELDS) {
      const normalized = (typeof value === 'string' ? value : String(value ?? '')).trim().toLowerCase();
      const allowed = ENUM_FIELDS[field];
      if (!allowed.includes(normalized)) {
        return { ok: false, error: `Invalid ${field}. Allowed values: ${allowed.join(', ')}` };
      }
      sanitized[field] = normalized;
      continue;
    }

    if (field === 'email') {
      const email = (typeof value === 'string' ? value : String(value ?? '')).trim();
      if (email && !isValidEmail(email)) {
        return { ok: false, error: 'Invalid email address format' };
      }
      sanitized[field] = email;
      continue;
    }

    if (field === 'project_url') {
      const url = (typeof value === 'string' ? value : String(value ?? '')).trim();
      if (url && !isHttpUrl(url)) {
        return { ok: false, error: 'project_url must be a valid http:// or https:// URL' };
      }
      sanitized[field] = url;
      continue;
    }

    if (field === 'cta_url') {
      const link = (typeof value === 'string' ? value : String(value ?? '')).trim();
      if (link && sanitizeHref(link, '') === '') {
        return { ok: false, error: 'Invalid cta_url link' };
      }
      sanitized[field] = link;
      continue;
    }

    if (MEDIA_SINGLE_FIELDS.has(field)) {
      const rawUrl = (typeof value === 'string' ? value : String(value ?? '')).trim();
      if (!rawUrl) {
        sanitized[field] = '';
        continue;
      }
      const safe = sanitizeMediaUrl(rawUrl);
      if (!safe) {
        return { ok: false, error: `Invalid media URL in ${field}` };
      }
      sanitized[field] = safe;
      continue;
    }

    if (MEDIA_LIST_FIELDS.has(field)) {
      const list = toStringArray(value, 2048);
      const cleaned: string[] = [];
      for (const item of list) {
        const safe = sanitizeMediaUrl(item);
        if (!safe) {
          return { ok: false, error: `Invalid media URL in ${field}` };
        }
        cleaned.push(safe);
      }
      sanitized[field] = cleaned;
      continue;
    }

    if (field === 'tags') {
      sanitized[field] = toStringArray(value, 120);
      continue;
    }

    if (field === 'section_key') {
      sanitized[field] = (typeof value === 'string' ? value : String(value ?? '')).trim().toLowerCase();
      continue;
    }

    if (field === 'stats') {
      sanitized[field] = Array.isArray(value)
        ? value.slice(0, MAX_ARRAY_ITEMS).map((item) => {
            const next = isRecord(item) ? item : {};
            const rawValue = next.value;
            const parsed = typeof rawValue === 'number' ? rawValue : Number(rawValue);
            return {
              value: Number.isFinite(parsed) ? parsed : 0,
              suffix: typeof next.suffix === 'string' ? next.suffix.slice(0, 20) : '',
              label: typeof next.label === 'string' ? next.label.slice(0, 200) : '',
            };
          })
        : [];
      continue;
    }

    if (field === 'socials') {
      if (!Array.isArray(value)) {
        sanitized[field] = [];
        continue;
      }
      const socials: { name: string; href: string }[] = [];
      for (const item of value.slice(0, MAX_ARRAY_ITEMS)) {
        const next = isRecord(item) ? item : {};
        const name = typeof next.name === 'string' ? next.name.trim().slice(0, 100) : '';
        const rawHref = typeof next.href === 'string' ? next.href.trim() : '#';
        const href = rawHref === '' ? '#' : sanitizeHref(rawHref, '');
        if (!href) {
          return { ok: false, error: 'Social links must use https://, http://, mailto:, tel:, or #' };
        }
        socials.push({ name, href });
      }
      sanitized[field] = socials;
      continue;
    }

    if (field === 'scope') {
      sanitized[field] = Array.isArray(value)
        ? value.slice(0, MAX_ARRAY_ITEMS).map((item) => {
            const next = isRecord(item) ? item : {};
            return {
              title: typeof next.title === 'string' ? next.title.slice(0, 200) : '',
              description: typeof next.description === 'string' ? next.description.slice(0, MAX_TEXT_LENGTH) : '',
            };
          })
        : [];
      continue;
    }

    const str = typeof value === 'string' ? value : String(value ?? '');
    sanitized[field] = str.slice(0, MAX_TEXT_LENGTH);
  }

  return { ok: true, data: sanitized };
}

async function readBody(req: NextRequest) {
  const contentType = req.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json')) {
    return { ok: false as const, error: 'Content-Type must be application/json' };
  }

  try {
    const parsed = await req.json();
    if (!isRecord(parsed)) {
      return { ok: false as const, error: 'Invalid JSON body' };
    }

    return { ok: true as const, body: parsed };
  } catch {
    return { ok: false as const, error: 'Malformed JSON body' };
  }
}

function revalidatePortfolio(section: string) {
  for (const tag of getSectionTags(section)) {
    revalidateTag(tag, 'max');
  }
  revalidatePath('/');
  revalidatePath('/projects');
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  if (await isUnauthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { section } = await params;
  if (!isAdminSection(section)) {
    return NextResponse.json({ error: 'Invalid section' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const supabase = createAdminClient();

  if (isSingleRowSection(section)) {
    const { data, error } = await supabase
      .from(section)
      .select('*')
      .order('updated_at', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error(`Admin GET ${section} error:`, error.message);
      return NextResponse.json({ error: 'Failed to load section data' }, { status: 500, headers: NO_STORE_HEADERS });
    }
    if (!data) return NextResponse.json({ error: 'No data found' }, { status: 404, headers: NO_STORE_HEADERS });
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  }

  const { data, error } = await supabase.from(section).select('*').order('sort_order', { ascending: true });
  if (error) {
    console.error(`Admin GET ${section} error:`, error.message);
    return NextResponse.json({ error: 'Failed to load section list' }, { status: 500, headers: NO_STORE_HEADERS });
  }
  return NextResponse.json(data ?? [], { headers: NO_STORE_HEADERS });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  if (await isUnauthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { section } = await params;
  if (!isMultiRowSection(section)) {
    return NextResponse.json({ error: 'POST is only allowed for list sections' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsedBody = await readBody(req);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const sanitized = sanitizePayload(section, parsedBody.body);
  if (!sanitized.ok) {
    return NextResponse.json({ error: sanitized.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const insertPayload = sanitized.data;
  if (typeof insertPayload.id === 'string' && insertPayload.id.trim() === '') {
    delete insertPayload.id;
  }

  for (const requiredField of REQUIRED_MULTI_ROW_FIELDS[section] ?? []) {
    const value = insertPayload[requiredField];
    if (typeof value !== 'string' || value.trim() === '') {
      return NextResponse.json({ error: `${requiredField} is required` }, { status: 400, headers: NO_STORE_HEADERS });
    }
  }

  if (section === 'section_order') {
    const sectionKey = insertPayload.section_key;
    if (typeof sectionKey !== 'string' || !isHomepageSectionKey(sectionKey)) {
      return NextResponse.json({ error: 'Invalid section_key' }, { status: 400, headers: NO_STORE_HEADERS });
    }
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(section)
    .insert({ ...insertPayload, updated_at: new Date().toISOString() })
    .select()
    .single();

  if (error) {
    console.error(`Admin POST ${section} error:`, error.message);
    return NextResponse.json({ error: 'Failed to create record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
  revalidatePortfolio(section);
  return NextResponse.json(data, { headers: NO_STORE_HEADERS });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  if (await isUnauthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { section } = await params;
  if (!isAdminSection(section)) {
    return NextResponse.json({ error: 'Invalid section' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsedBody = await readBody(req);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const sanitized = sanitizePayload(section, parsedBody.body);
  if (!sanitized.ok) {
    return NextResponse.json({ error: sanitized.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const supabase = createAdminClient();

  if (isSingleRowSection(section)) {
    const updates = sanitized.data;
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const { data: existing, error: fetchError } = await supabase
      .from(section)
      .select('id')
      .order('updated_at', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();
    if (fetchError) {
      console.error(`Admin PUT lookup ${section} error:`, fetchError.message);
      return NextResponse.json({ error: 'Failed to update section' }, { status: 500, headers: NO_STORE_HEADERS });
    }
    if (!existing) {
      return NextResponse.json({ error: 'No data found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const { data, error } = await supabase
      .from(section)
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      console.error(`Admin PUT ${section} error:`, error.message);
      return NextResponse.json({ error: 'Failed to update section' }, { status: 500, headers: NO_STORE_HEADERS });
    }
    revalidatePortfolio(section);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  }

  const rawId = parsedBody.body.id;
  if (typeof rawId !== 'string' || rawId.trim() === '') {
    return NextResponse.json({ error: 'ID is required for list sections' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (!UUID_REGEX.test(rawId)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const updates = sanitized.data;
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (section === 'section_order' && updates.section_key !== undefined) {
    if (typeof updates.section_key !== 'string' || !isHomepageSectionKey(updates.section_key)) {
      return NextResponse.json({ error: 'Invalid section_key' }, { status: 400, headers: NO_STORE_HEADERS });
    }
  }

  const { data, error } = await supabase
    .from(section)
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', rawId)
    .select()
    .maybeSingle();

  if (error) {
    console.error(`Admin PUT ${section} error:`, error.message);
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
  if (!data) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }
  revalidatePortfolio(section);
  return NextResponse.json(data, { headers: NO_STORE_HEADERS });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  if (await isUnauthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { section } = await params;
  if (!isMultiRowSection(section)) {
    return NextResponse.json({ error: 'DELETE is only allowed for list sections' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsedBody = await readBody(req);
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const id = parsedBody.body.id;
  if (typeof id !== 'string' || id.trim() === '') {
    return NextResponse.json({ error: 'ID is required' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const supabase = createAdminClient();

  // 1. Fetch the existing record to find associated storage images
  const { data: record, error: fetchError } = await supabase
    .from(section)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    console.error(`Admin DELETE lookup ${section} error:`, fetchError.message);
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }

  // 2. If the record exists, scan and clean up its storage images
  if (record) {
    const imageUrls = getRecordStorageImages(record);
    const objectPaths = imageUrls
      .map(getManagedStoragePathFromUrl)
      .filter(Boolean) as string[];

    if (objectPaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from('portfolio-images')
        .remove(objectPaths);

      if (storageError) {
        console.error(
          `Failed to remove storage images for section ${section}, id ${id}:`,
          storageError.message
        );
      }
    }
  }

  // 3. Delete the database row
  const { error } = await supabase.from(section).delete().eq('id', id);
  if (error) {
    console.error(`Admin DELETE ${section} error:`, error.message);
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }

  revalidatePortfolio(section);
  return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
}
