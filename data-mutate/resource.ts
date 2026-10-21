"use client";

import { createClient } from "@/lib/supabase/client";
import type { ResourceFormValues } from "@/type/resource";
import { toast } from "sonner";

export type CreateResourceState = {
  success: boolean;
  error: string | null;
};

export type UpdateResourceState = {
  success: boolean;
  error: string | null;
};

export type DeleteResourceState = {
  success: boolean;
  error: string | null;
};

const RESOURCE_BUCKET = "resource-files";

function getStoragePath(url: string | null) {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url);

    const marker =
      `/storage/v1/object/public/${RESOURCE_BUCKET}/`;

    const index = parsed.pathname.indexOf(marker);

    if (index === -1) {
      return null;
    }

    const rawPath = parsed.pathname.slice(
      index + marker.length,
    );

    return decodeURIComponent(rawPath).replace(/^\/+/, "");
  } catch {
    return null;
  }
}

async function getPractitionerProfile() {
  const supabase = createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      supabase,
      userProfileId: null,
      error: "You must be logged in.",
    };
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

  if (profileError || !profile) {
    return {
      supabase,
      userProfileId: null,
      error: "Unable to find your user profile.",
    };
  }

  if (profile.role !== "PRACTITIONER") {
    return {
      supabase,
      userProfileId: null,
      error: "You are not allowed to perform this action.",
    };
  }

  return {
    supabase,
    userProfileId: profile.id,
    error: null,
  };
}

export async function createResource(
  values: ResourceFormValues,
): Promise<CreateResourceState> {
  try {
    const {
      supabase,
      userProfileId,
      error: profileError,
    } = await getPractitionerProfile();

    if (!userProfileId) {
      return {
        success: false,
        error: profileError,
      };
    }

    let imagePath: string | null = null;
    let filePath: string | null = null;

    // Upload image
    const uniqueImageName =
      `${crypto.randomUUID()}-${values.image.name}`;

    imagePath =
      `images/${userProfileId}/${uniqueImageName}`;

    const { error: imageUploadError } =
      await supabase.storage
        .from(RESOURCE_BUCKET)
        .upload(imagePath, values.image);

    if (imageUploadError) {
      console.error(imageUploadError);

      return {
        success: false,
        error: "Failed to upload resource image.",
      };
    }

    const {
      data: { publicUrl: imageUrl },
    } = supabase.storage
      .from(RESOURCE_BUCKET)
      .getPublicUrl(imagePath);

    let fileUrl: string | null = null;

    // Upload optional file
    if (values.file) {
      const uniqueFileName =
        `${crypto.randomUUID()}-${values.file.name}`;

      filePath =
        `files/${userProfileId}/${uniqueFileName}`;

      const { error: fileUploadError } =
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .upload(filePath, values.file);

      if (fileUploadError) {
        toast.error(fileUploadError.message);

        // Roll back image
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .remove([imagePath]);

        return {
          success: false,
          error: `${fileUploadError.message}`,
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(RESOURCE_BUCKET)
        .getPublicUrl(filePath);

      fileUrl = publicUrl;
    }

    // Insert resource
    const { error: insertError } = await supabase
      .from("resource")
      .insert({
        practitioner_id: userProfileId,
        title: values.title,
        description: values.description,
        category: values.resourceCategory,
        resource_type: values.resourceType,
        status: values.status,
        image_url: imageUrl,
        file_url: fileUrl,
        content: values.content,
      });

    if (insertError) {


      // Roll back uploaded objects
      const pathsToRemove = [
        imagePath,
        filePath,
      ].filter(
        (path): path is string => Boolean(path),
      );

      if (pathsToRemove.length > 0) {
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .remove(pathsToRemove);
      }

      return {
        success: false,
        error: "Failed to create resource.",
      };
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Create resource error:", error);

    return {
      success: false,
      error: "Something went wrong while creating the resource.",
    };
  }
}

export async function updateResource(
  id: string,
  values: ResourceFormValues,
): Promise<UpdateResourceState> {
  let newImagePath: string | null = null;
  let newFilePath: string | null = null;

  try {
    const {
      supabase,
      userProfileId,
      error: profileError,
    } = await getPractitionerProfile();

    if (!userProfileId) {
      return {
        success: false,
        error: profileError,
      };
    }

    // Get existing resource and verify ownership
    const { data: resource, error: resourceError } =
      await supabase
        .from("resource")
        .select(`
          id,
          practitioner_id,
          image_url,
          file_url
        `)
        .eq("id", id)
        .eq("practitioner_id", userProfileId)
        .single();

    if (resourceError || !resource) {
      return {
        success: false,
        error:
          "Resource not found or you are not allowed to edit it.",
      };
    }

    let imageUrl = resource.image_url;
    let fileUrl = resource.file_url;

    // Upload new image
    if (values.image) {
      const uniqueImageName =
        `${crypto.randomUUID()}-${values.image.name}`;

      newImagePath =
        `images/${userProfileId}/${uniqueImageName}`;

      const { error: imageUploadError } =
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .upload(newImagePath, values.image);

      if (imageUploadError) {
        console.error(imageUploadError);

        return {
          success: false,
          error: "Failed to upload image.",
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(RESOURCE_BUCKET)
        .getPublicUrl(newImagePath);

      imageUrl = publicUrl;
    }

    // Upload new file
    if (values.file) {
      const uniqueFileName =
        `${crypto.randomUUID()}-${values.file.name}`;

      newFilePath =
        `files/${userProfileId}/${uniqueFileName}`;

      const { error: fileUploadError } =
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .upload(newFilePath, values.file);

      if (fileUploadError) {
        console.error(fileUploadError);

        // Roll back newly uploaded image
        if (newImagePath) {
          await supabase.storage
            .from(RESOURCE_BUCKET)
            .remove([newImagePath]);
        }

        return {
          success: false,
          error: "Failed to upload file.",
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(RESOURCE_BUCKET)
        .getPublicUrl(newFilePath);

      fileUrl = publicUrl;
    }

    // Update database
    const { error: updateError } = await supabase
      .from("resource")
      .update({
        title: values.title,
        description: values.description,
        category: values.resourceCategory,
        resource_type: values.resourceType,
        status: values.status,
        image_url: imageUrl,
        file_url: fileUrl,
        content: values.content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("practitioner_id", userProfileId);

    if (updateError) {
      console.error(updateError);

      // Roll back newly uploaded objects
      const pathsToRemove = [
        newImagePath,
        newFilePath,
      ].filter(
        (path): path is string => Boolean(path),
      );

      if (pathsToRemove.length > 0) {
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .remove(pathsToRemove);
      }

      return {
        success: false,
        error: "Failed to update resource.",
      };
    }

    // Delete old image after successful update
    if (values.image) {
      const oldImagePath = getStoragePath(
        resource.image_url,
      );

      if (oldImagePath) {
        const { error: deleteError } =
          await supabase.storage
            .from(RESOURCE_BUCKET)
            .remove([oldImagePath]);

        if (deleteError) {
          console.error(deleteError);
        }
      }
    }

    // Delete old file after successful update
    if (values.file && resource.file_url) {
      const oldFilePath = getStoragePath(
        resource.file_url,
      );

      if (oldFilePath) {
        const { error: deleteError } =
          await supabase.storage
            .from(RESOURCE_BUCKET)
            .remove([oldFilePath]);

        if (deleteError) {
          console.error(deleteError);
        }
      }
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Update resource error:", error);

    const {
      supabase,
    } = await getPractitionerProfile();

    const pathsToRemove = [
      newImagePath,
      newFilePath,
    ].filter(
      (path): path is string => Boolean(path),
    );

    if (pathsToRemove.length > 0) {
      await supabase.storage
        .from(RESOURCE_BUCKET)
        .remove(pathsToRemove);
    }

    return {
      success: false,
      error: "Something went wrong while updating the resource.",
    };
  }
}

export async function deleteResource(
  resourceId: string,
): Promise<DeleteResourceState> {
  try {
    const {
      supabase,
      userProfileId,
      error: profileError,
    } = await getPractitionerProfile();

    if (!userProfileId) {
      return {
        success: false,
        error: profileError,
      };
    }

    // Get resource and verify ownership
    const { data: resource, error: resourceError } =
      await supabase
        .from("resource")
        .select("image_url, file_url")
        .eq("id", resourceId)
        .eq("practitioner_id", userProfileId)
        .single();

    if (resourceError || !resource) {
      return {
        success: false,
        error:
          "Resource not found or you are not allowed to delete it.",
      };
    }

    // Convert public URLs to Storage paths
    const storagePaths = [
      getStoragePath(resource.image_url),
      getStoragePath(resource.file_url),
    ].filter(
      (path): path is string => Boolean(path),
    );

    // Delete database record first
    const { error: deleteError } = await supabase
      .from("resource")
      .delete()
      .eq("id", resourceId)
      .eq("practitioner_id", userProfileId);

    if (deleteError) {
      console.error(deleteError);

      return {
        success: false,
        error: "Failed to delete resource.",
      };
    }

    // Delete associated Storage objects
    if (storagePaths.length > 0) {
      const { error: storageError } =
        await supabase.storage
          .from(RESOURCE_BUCKET)
          .remove(storagePaths);

      if (storageError) {
        console.error(storageError);

        return {
          success: false,
          error:
            "Resource was deleted, but some associated files could not be removed.",
        };
      }
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error("Delete resource error:", error);

    return {
      success: false,
      error: "Something went wrong while deleting the resource.",
    };
  }
}

