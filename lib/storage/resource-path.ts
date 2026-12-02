export const RESOURCE_BUCKET = "resource-files";

/**
 * Extracts the storage object path inside `resource-files` from either a raw
 * relative path (e.g. `images/uid/file.png`) or a legacy Supabase public/signed URL.
 * Returns null for external URLs (e.g. YouTube/Vimeo/external links).
 */
export function extractResourceStoragePath(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return trimmed.replace(/^\/+/, "");
  }

  try {
    const parsed = new URL(trimmed);
    const markers = [
      `/storage/v1/object/public/${RESOURCE_BUCKET}/`,
      `/storage/v1/object/sign/${RESOURCE_BUCKET}/`,
    ];

    for (const marker of markers) {
      const index = parsed.pathname.indexOf(marker);
      if (index !== -1) {
        const rawPath = parsed.pathname.slice(index + marker.length);
        return decodeURIComponent(rawPath).replace(/^\/+/, "");
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Converts a YouTube or Vimeo URL into an embeddable iframe URL.
 * Returns null if the URL is not a recognized YouTube/Vimeo video URL.
 */
export function parseVideoEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return `https://www.youtube.com${parsed.pathname}`;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const segments = parsed.pathname.split("/").filter(Boolean);
      const id = segments[segments.length - 1];
      return id && /^\d+$/.test(id)
        ? `https://player.vimeo.com/video/${id}`
        : null;
    }

    return null;
  } catch {
    return null;
  }
}
