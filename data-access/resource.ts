import "server-only";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { resolveResourceAssetUrl } from "@/lib/storage/resource-signed-url";
import {
  CurrentResourceType,
  Resource,
  ResourceCardItem,
} from "@/type/resource";

type GetPractitionerResourcesParams = {
  page: number;
  pageSize: number;
  search?: string;
  resourceType?: string;
  status?: string;
};

export async function getPractitionerResources({
  page,
  pageSize,
  search,
  resourceType,
  status,
}: GetPractitionerResourcesParams): Promise<{
  data: ResourceCardItem[] | null;
  count: number | null;
  error: Error | null;
}> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("resource")
    .select(
      `
        id,
        practitioner_id,
        title,
        description,
        category,
        resource_type,
        status,
        image_url,
        updated_at,
        author:user_profile!resource_practitioner_id_fkey (
          id,
          first_name,
          middle_name,
          last_name
        )
      `,
      { count: "exact" },
    )
    .eq("practitioner_id", userProfileId);

  if (search) {
    query = query.ilike("title", `%${search}%`);
  }

  if (resourceType) {
    query = query.eq("resource_type", resourceType);
  }

  if (status) {
    query = query.eq("status", status);
  }

  const {
    data: resources,
    count,
    error,
  } = await query.order("updated_at", { ascending: false }).range(from, to);

  const resolvedResources = await Promise.all(
    ((resources as unknown as ResourceCardItem[]) ?? []).map(async (item) => ({
      ...item,
      image_url:
        (await resolveResourceAssetUrl(supabase, item.image_url)) ??
        item.image_url,
    })),
  );

  return {
    data: resources ? resolvedResources : null,
    count,
    error,
  };
}

type GetPublishedResourcesParams = {
  page: number;
  pageSize: number;
  search?: string;
  resourceType?: string;
};

export async function getPublishedResources({
  page,
  pageSize,
  search,
  resourceType,
}: GetPublishedResourcesParams): Promise<{
  data: ResourceCardItem[] | null;
  count: number | null;
  error: Error | null;
}> {
  await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("resource")
    .select(
      `
        id,
        title,
        description,
        category,
        resource_type,
        status,
        image_url,
        updated_at,
        author:user_profile!resource_practitioner_id_fkey (
          id,
          first_name,
          middle_name,
          last_name
        )
      `,
      {
        count: "exact",
      },
    )
    .eq("status", "PUBLISHED");

  if (search) {
    query = query.ilike("title", `%${search}%`);
  }

  if (resourceType) {
    query = query.eq("resource_type", resourceType);
  }

  const {
    data: resources,
    count,
    error,
  } = await query.order("updated_at", { ascending: false }).range(from, to);

  const resolvedResources = await Promise.all(
    ((resources as unknown as ResourceCardItem[]) ?? []).map(async (item) => ({
      ...item,
      image_url:
        (await resolveResourceAssetUrl(supabase, item.image_url)) ??
        item.image_url,
    })),
  );

  return {
    data: resources ? resolvedResources : null,
    count,
    error,
  };
}

export async function getCurrentEditResource({
  id,
}: Readonly<{ id: string }>): Promise<{
  data: Resource | null;
  error: Error | null;
}> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();
  const { data: resource, error } = await supabase
    .from("resource")
    .select(
      ` id, practitioner_id, title, description, category, resource_type, status, image_url, file_url, content, created_at, updated_at `,
    )
    .eq("id", id)
    .eq("practitioner_id", userProfileId)
    .single();
  return { data: resource as unknown as Resource, error };
}

export async function getPractitionerResource({
  id,
}: Readonly<{ id: string }>): Promise<{
  data: (CurrentResourceType & { status: Resource["status"] }) | null;
  error: Error | null;
}> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();
  const { data: resource, error } = await supabase
    .from("resource")
    .select(
      `id, 
      title, 
      description, 
      category, 
      resource_type, 
      status,
      image_url, 
      file_url, 
      content, 
      created_at,
      updated_at, 
      author:user_profile!resource_practitioner_id_fkey (
        id,
        first_name,
        middle_name,
        last_name
        )
      `,
    )
    .eq("id", id)
    .eq("practitioner_id", userProfileId)
    .single();
  if (!resource) {
    return { data: null, error };
  }
  const resolved = resource as unknown as CurrentResourceType & {
    status: Resource["status"];
  };
  const [imageUrl, fileUrl] = await Promise.all([
    resolveResourceAssetUrl(supabase, resolved.image_url),
    resolveResourceAssetUrl(supabase, resolved.file_url),
  ]);
  return {
    data: {
      ...resolved,
      image_url: imageUrl ?? resolved.image_url,
      file_url: fileUrl,
    },
    error,
  };
}

export async function getCurrentResource({
  id,
}: Readonly<{ id: string }>): Promise<{
  data: CurrentResourceType | null;
  error: Error | null;
}> {
  await requireRole(["CLIENT"]);
  const supabase = await createClient();
  const { data: resource, error } = await supabase
    .from("resource")
    .select(
      `id, 
      title, 
      description, 
      category, 
      resource_type, 
      image_url, 
      file_url, 
      content, 
      created_at,
      updated_at, 
      author:user_profile!resource_practitioner_id_fkey (
        id,
        first_name,
        middle_name,
        last_name
        )
      `,
    )
    .eq("id", id)
    .eq("status", "PUBLISHED")
    .single();
  if (!resource) {
    return { data: null, error };
  }
  const resolved = resource as unknown as CurrentResourceType;
  const [imageUrl, fileUrl] = await Promise.all([
    resolveResourceAssetUrl(supabase, resolved.image_url),
    resolveResourceAssetUrl(supabase, resolved.file_url),
  ]);
  return {
    data: {
      ...resolved,
      image_url: imageUrl ?? resolved.image_url,
      file_url: fileUrl,
    },
    error,
  };
}
