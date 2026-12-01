export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;

export const SAFE_IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export const SAFE_VIDEO_MIME_TO_EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/ogg": "ogg",
  "video/x-m4v": "m4v",
};

export const SAFE_MEDIA_MIME_TO_EXT: Record<string, string> = {
  ...SAFE_IMAGE_MIME_TO_EXT,
  ...SAFE_VIDEO_MIME_TO_EXT,
};

export const SAFE_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
export const SAFE_VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime,video/ogg,video/x-m4v";
export const SAFE_MEDIA_ACCEPT = `${SAFE_IMAGE_ACCEPT},${SAFE_VIDEO_ACCEPT}`;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return !CONTROL_CHARS_RE.test(trimmed) && trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
}

export function isHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Sanitizes general hrefs (navigation/CTA/social links).
 * Permits http(s) URLs, single-slash site paths (/...), hash anchors (#...), mailto:, and tel:.
 * Rejects javascript:, data:, vbscript:, protocol-relative //, and control characters.
 */
export function sanitizeHref(value: string | null | undefined, fallback = "#"): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return fallback;

  if (trimmed === "#" || /^#[a-zA-Z0-9_-][\w-]*$/.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }

  if (/^mailto:/i.test(trimmed)) {
    const addr = trimmed.slice(7).split("?")[0];
    return isValidEmail(addr) ? trimmed : fallback;
  }

  if (/^tel:/i.test(trimmed)) {
    const phone = trimmed.slice(4).trim();
    return /^[+0-9().\-\s]{3,30}$/.test(phone) ? trimmed : fallback;
  }

  return isHttpUrl(trimmed) ? trimmed : fallback;
}

/**
 * Sanitizes external project URLs. Only http(s) URLs (or bare domains normalized to https://)
 * are allowed; unsafe schemes like javascript:/data: return fallback.
 */
export function sanitizeExternalHttpUrl(value: string | null | undefined, fallback = ""): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return fallback;

  if (/^https?:\/\//i.test(trimmed)) {
    return isHttpUrl(trimmed) ? trimmed : fallback;
  }

  // Reject any explicit URI scheme (e.g., javascript:, data:, vbscript:, file:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return fallback;
  }

  const candidate = `https://${trimmed}`;
  return isHttpUrl(candidate) ? candidate : fallback;
}

/**
 * Sanitizes stored media URLs (persisted images/videos).
 * Permits http(s) URLs and site-relative /... paths (not //).
 */
export function sanitizeMediaUrl(value: string | null | undefined): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  return isHttpUrl(trimmed) ? trimmed : "";
}

/**
 * Serializes JSON for safe embedding inside <script> tags (e.g. application/ld+json),
 * preventing </script> breakout and HTML parser injection.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Strips characters that could break out of inline code spans or inject Markdown syntax. */
export function sanitizeMarkdownPath(pathname: string): string {
  return pathname
    .replace(/[\r\n\t`<>]/g, "")
    .slice(0, 200);
}

export function getSafeExtensionForMime(
  mimeType: string,
  kind: "image" | "video" | "media" = "media"
): string | null {
  const normalized = mimeType.split(";")[0].trim().toLowerCase();
  if (kind === "image") return SAFE_IMAGE_MIME_TO_EXT[normalized] ?? null;
  if (kind === "video") return SAFE_VIDEO_MIME_TO_EXT[normalized] ?? null;
  return SAFE_MEDIA_MIME_TO_EXT[normalized] ?? null;
}

/**
 * Defense-in-depth CSRF check for browser-initiated state-changing requests.
 */
export function verifySameOrigin(req: { headers: Headers; url: string }): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host")?.trim();
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) return false;
      if (!host && originHost !== new URL(req.url).host) return false;
    } catch {
      return false;
    }
  }

  return true;
}
