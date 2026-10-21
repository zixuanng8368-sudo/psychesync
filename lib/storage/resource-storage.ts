import "server-only";

import { createClient } from "@/lib/supabase/server";

type UploadFileParams = {
  bucket: string;
  file: File;
  folder: string;
};

type UploadFileResult = {
  path: string | null;
  url: string | null;
  error: Error | null;
};

export async function uploadFile({
  bucket,
  file,
  folder,
}: UploadFileParams): Promise<UploadFileResult> {
  const supabase = await createClient();

  const extension = file.name.includes(".")
    ? `.${file.name.split(".").pop()}`
    : "";

  const fileName = `${crypto.randomUUID()}${extension}`;
  const path = `${folder}/${fileName}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file);

  if (error) {
    return {
      path: null,
      url: null,
      error,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);

  return {
    path,
    url: publicUrl,
    error: null,
  };
}

type DeleteFileParams = {
  bucket: string;
  path: string;
};

export async function deleteFile({
  bucket,
  path,
}: DeleteFileParams): Promise<{
  error: Error | null;
}> {
  const supabase = await createClient();

  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);

  return {
    error,
  };
}

