import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import type { JSONContent } from "@tiptap/core";
import type { ResourceStatus, ResourceType } from "@/type/resource";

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

export interface CreateResourcePayload {
  title: string;
  description: string;
  resourceCategory: string;
  resourceType: ResourceType;
  status: ResourceStatus;
  content: JSONContent;
  imageUrl: string;
  fileUrl: string | null;
}

export interface UpdateResourcePayload {
  title: string;
  description: string;
  resourceCategory: string;
  resourceType: ResourceType;
  status: ResourceStatus;
  content: JSONContent;
  imageUrl?: string | null;
  fileUrl?: string | null;
}

const RESOURCE_BUCKET = "resource-files";

function getStoragePath(url: string | null | undefined) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = `/storage/v1/object/public/${RESOURCE_BUCKET}/`;
    const index = parsed.pathname.indexOf(marker);
    if (index === -1) return null;
    const rawPath = parsed.pathname.slice(index + marker.length);
    return decodeURIComponent(rawPath).replace(/^\/+/, "");
  } catch {
    return null;
  }
}

export async function createResource(
  values: CreateResourcePayload,
): Promise<CreateResourceState> {
  try {
    const { userProfileId } = await requireRole(["PRACTITIONER"]);
    const supabase = await createClient();

    const { error: insertError } = await supabase.from("resource").insert({
      practitioner_id: userProfileId,
      title: values.title,
      description: values.description,
      category: values.resourceCategory,
      resource_type: values.resourceType,
      status: values.status,
      image_url: values.imageUrl,
      file_url: values.fileUrl,
      content: values.content,
    });

    if (insertError) {
      return {
        success: false,
        error: "Failed to create resource.",
      };
    }

    return { success: true, error: null };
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
  values: UpdateResourcePayload,
): Promise<UpdateResourceState> {
  try {
    const { userProfileId } = await requireRole(["PRACTITIONER"]);
    const supabase = await createClient();

    const { data: resource, error: resourceError } = await supabase
      .from("resource")
      .select("id, practitioner_id, image_url, file_url")
      .eq("id", id)
      .eq("practitioner_id", userProfileId)
      .single();

    if (resourceError || !resource) {
      return {
        success: false,
        error: "Resource not found or you are not allowed to edit it.",
      };
    }

    const nextImageUrl = values.imageUrl || resource.image_url;
    const nextFileUrl =
      values.fileUrl !== undefined ? values.fileUrl : resource.file_url;

    const { error: updateError } = await supabase
      .from("resource")
      .update({
        title: values.title,
        description: values.description,
        category: values.resourceCategory,
        resource_type: values.resourceType,
        status: values.status,
        image_url: nextImageUrl,
        file_url: nextFileUrl,
        content: values.content,
      })
      .eq("id", id)
      .eq("practitioner_id", userProfileId);

    if (updateError) {
      return {
        success: false,
        error: "Failed to update resource.",
      };
    }

    // Clean up replaced storage files
    const pathsToRemove: string[] = [];
    if (values.imageUrl && resource.image_url && values.imageUrl !== resource.image_url) {
      const oldPath = getStoragePath(resource.image_url);
      if (oldPath) pathsToRemove.push(oldPath);
    }
    if (values.fileUrl && resource.file_url && values.fileUrl !== resource.file_url) {
      const oldPath = getStoragePath(resource.file_url);
      if (oldPath) pathsToRemove.push(oldPath);
    }
    if (pathsToRemove.length > 0) {
      await supabase.storage.from(RESOURCE_BUCKET).remove(pathsToRemove);
    }

    return { success: true, error: null };
  } catch (error) {
    console.error("Update resource error:", error);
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
    const { userProfileId } = await requireRole(["PRACTITIONER"]);
    const supabase = await createClient();

    const { data: resource, error: resourceError } = await supabase
      .from("resource")
      .select("image_url, file_url")
      .eq("id", resourceId)
      .eq("practitioner_id", userProfileId)
      .single();

    if (resourceError || !resource) {
      return {
        success: false,
        error: "Resource not found or you are not allowed to delete it.",
      };
    }

    const storagePaths = [
      getStoragePath(resource.image_url),
      getStoragePath(resource.file_url),
    ].filter((path): path is string => Boolean(path));

    const { error: deleteError } = await supabase
      .from("resource")
      .delete()
      .eq("id", resourceId)
      .eq("practitioner_id", userProfileId);

    if (deleteError) {
      console.error(deleteError);
      return { success: false, error: "Failed to delete resource." };
    }

    if (storagePaths.length > 0) {
      const { error: storageError } = await supabase.storage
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

    return { success: true, error: null };
  } catch (error) {
    console.error("Delete resource error:", error);
    return {
      success: false,
      error: "Something went wrong while deleting the resource.",
    };
  }
}
