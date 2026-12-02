"use client";

import { createClient } from "@/lib/supabase/client";

const RESOURCE_BUCKET = "resource-files";

export async function uploadResourceAsset(
  file: File,
  folder: "images" | "files",
): Promise<{ url: string | null; path: string | null; error: string | null }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { url: null, path: null, error: "Authentication required." };
  }

  const uniqueName = `${crypto.randomUUID()}-${file.name}`;
  const path = `${folder}/${user.id}/${uniqueName}`;

  const { error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .upload(path, file);

  if (error) {
    return { url: null, path: null, error: error.message };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(RESOURCE_BUCKET).getPublicUrl(path);

  return { url: publicUrl, path, error: null };
}

export async function removeResourceAssets(paths: string[]) {
  if (paths.length === 0) return;
  const supabase = createClient();
  await supabase.storage.from(RESOURCE_BUCKET).remove(paths);
}
