import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  extractResourceStoragePath,
  RESOURCE_BUCKET,
} from "./resource-path";

const SIGNED_URL_EXPIRY_SECONDS = 3600;

/**
 * Resolves a stored resource asset value into a usable URL:
 * - External URLs (YouTube/Vimeo/LINK) are returned as-is.
 * - Storage paths (and legacy public bucket URLs) are signed for authenticated access,
 *   falling back to publicUrl if signing is unavailable.
 */
export async function resolveResourceAssetUrl(
  supabase: SupabaseClient,
  value: string | null | undefined,
): Promise<string | null> {
  if (!value) return null;

  const storagePath = extractResourceStoragePath(value);
  if (!storagePath) {
    return value;
  }

  const { data, error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY_SECONDS);

  if (!error && data?.signedUrl) {
    return data.signedUrl;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(RESOURCE_BUCKET).getPublicUrl(storagePath);

  return publicUrl;
}
