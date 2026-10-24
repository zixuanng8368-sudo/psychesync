import imageCompression from "browser-image-compression";

/**
 * Compresses an image file before uploading to Supabase Storage.
 *
 * @param file - The original File object.
 * @param maxSizeMB - Maximum file size in MB (default 1MB).
 * @param maxWidthOrHeight - Maximum dimension in px (default 1920px).
 * @returns Compressed File object.
 */
export async function compressImage(
  file: File,
  maxSizeMB: number = 1,
  maxWidthOrHeight: number = 1920
): Promise<File> {
  const options = {
    maxSizeMB,
    maxWidthOrHeight,
    useWebWorker: true,
  };

  try {
    return await imageCompression(file, options);
  } catch (error) {
    console.warn("Image compression failed, falling back to original file:", error);
    return file;
  }
}

/**
 * Validates whether a file matches allowed mime types and size threshold.
 */
export function validateFile(
  file: File,
  allowedTypes: string[],
  maxSizeBytes: number
): { valid: boolean; error?: string } {
  if (!allowedTypes.some((type) => file.type.startsWith(type))) {
    return { valid: false, error: "Unsupported file type." };
  }

  if (file.size > maxSizeBytes) {
    const sizeInMB = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File size exceeds the ${sizeInMB}MB limit.` };
  }

  return { valid: true };
}
