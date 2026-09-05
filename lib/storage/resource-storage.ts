import { createClient } from "@/lib/supabase/client";

const BUCKET_NAME = "resource-files";

export type ResourceFolder =
  | "images"
  | "files"
  | "content";

export async function uploadResourceFile(
  file: File,
  folder: ResourceFolder,
): Promise<string> {
  const supabase = createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error(userError.message);
  }

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  const extension = file.name
    .split(".")
    .pop()
    ?.toLowerCase();

  if (!extension) {
    throw new Error(
      "File does not have an extension.",
    );
  }

  /*
   * Generate unique filename.
   */
  const fileName = `${crypto.randomUUID()}.${extension}`;

  /*
   * Storage structure:
   *
   * images/{userId}/file.png
   * files/{userId}/file.pdf
   * content/{userId}/file.png
   */
  const filePath =
    `${folder}/${user.id}/${fileName}`;

  /*
   * Upload file.
   */
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  /*
   * Get public URL.
   */
  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return data.publicUrl;
}
