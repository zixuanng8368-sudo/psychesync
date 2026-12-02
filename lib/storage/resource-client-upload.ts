"use client";

import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/util/upload";
import { RESOURCE_BUCKET } from "./resource-path";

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

  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile?.id) {
    return {
      url: null,
      path: null,
      error: "Unable to resolve practitioner profile.",
    };
  }

  const fileToUpload =
    folder === "images" ? await compressImage(file, 1, 1920) : file;

  const uniqueName = `${crypto.randomUUID()}-${fileToUpload.name}`;
  const path = `${folder}/${profile.id}/${uniqueName}`;

  const { error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .upload(path, fileToUpload);

  if (error) {
    return { url: null, path: null, error: error.message };
  }

  // Store the relative object path in DB so private bucket signed URLs are generated server-side
  return { url: path, path, error: null };
}

export async function removeResourceAssets(paths: string[]) {
  if (paths.length === 0) return;
  const supabase = createClient();
  await supabase.storage.from(RESOURCE_BUCKET).remove(paths);
}
