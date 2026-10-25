"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ServiceMethod = "PHYSICAL" | "ONLINE";

export interface CreateServiceInput {
  serviceName: string;
  serviceCode: string;
  description: string;
  duration: number;
  isActive: boolean;
  bufferBeforeMinute: number;
  bufferAfterMinute: number;
  price: number;
  serviceModes: ServiceMethod[];
  practitionerIds: string[];
}

export interface UpdateServiceInput extends CreateServiceInput {
  id: string;
}

export type ActionResponse = {
  success: boolean;
  message?: string;
  error?: string;
};

/**
 * Creates a new service along with its service modes and practitioner links.
 */
export async function createService(
  input: CreateServiceInput,
): Promise<ActionResponse> {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  try {
    // 1. Insert main service record
    const { data: service, error: serviceError } = await supabase
      .from("service")
      .insert({
        service_name: input.serviceName.trim(),
        service_code: input.serviceCode.trim(),
        description: input.description.trim() || null,
        duration: input.duration,
        is_active: input.isActive,
        buffer_before_minute: input.bufferBeforeMinute,
        buffer_after_minute: input.bufferAfterMinute,
        price: input.price,
      })
      .select("id")
      .single();

    if (serviceError) {
      if (serviceError.code === "23505") {
        return {
          success: false,
          error: "A service with this name or service code already exists.",
        };
      }
      return { success: false, error: serviceError.message };
    }

    // 2. Prepare modes and practitioner links
    const serviceModeData = input.serviceModes.map((mode) => ({
      service_id: service.id,
      service_method: mode,
      is_active: true,
    }));

    const practitionerServiceData = input.practitionerIds.map((pId) => ({
      practitioner_id: pId,
      service_id: service.id,
    }));

    const [modeRes, practitionerRes] = await Promise.all([
      serviceModeData.length > 0
        ? supabase.from("service_mode").insert(serviceModeData)
        : Promise.resolve({ error: null }),
      practitionerServiceData.length > 0
        ? supabase.from("practitioner_service").insert(practitionerServiceData)
        : Promise.resolve({ error: null }),
    ]);

    if (modeRes.error || practitionerRes.error) {
      // Rollback created service record
      await supabase.from("service").delete().eq("id", service.id);
      return {
        success: false,
        error:
          modeRes.error?.message ||
          practitionerRes.error?.message ||
          "Failed to associate modes or practitioners to service.",
      };
    }

    revalidatePath("/admin/service");
    return { success: true, message: "Service created successfully." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

/**
 * Updates an existing service safely without breaking foreign keys on service_mode.
 */
export async function updateService(
  input: UpdateServiceInput,
): Promise<ActionResponse> {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  try {
    // 1. Update main service record
    const { error: serviceError } = await supabase
      .from("service")
      .update({
        service_name: input.serviceName.trim(),
        service_code: input.serviceCode.trim(),
        description: input.description.trim() || null,
        duration: input.duration,
        is_active: input.isActive,
        buffer_before_minute: input.bufferBeforeMinute,
        buffer_after_minute: input.bufferAfterMinute,
        price: input.price,
      })
      .eq("id", input.id);

    if (serviceError) {
      if (serviceError.code === "23505") {
        return {
          success: false,
          error: "A service with this name or service code already exists.",
        };
      }
      return { success: false, error: serviceError.message };
    }

    // 2. Safe service_mode update:
    // DO NOT delete service_mode rows because appointment records reference service_mode.id.
    // Instead, update is_active for existing modes and insert missing ones.
    const { data: existingModes, error: fetchModesError } = await supabase
      .from("service_mode")
      .select("id, service_method, is_active")
      .eq("service_id", input.id);

    if (fetchModesError) {
      return { success: false, error: fetchModesError.message };
    }

    const allMethods: ServiceMethod[] = ["PHYSICAL", "ONLINE"];

    for (const method of allMethods) {
      const existing = (existingModes ?? []).find(
        (m) => m.service_method === method,
      );
      const shouldBeActive = input.serviceModes.includes(method);

      if (existing) {
        if (existing.is_active !== shouldBeActive) {
          const { error: updateModeError } = await supabase
            .from("service_mode")
            .update({ is_active: shouldBeActive })
            .eq("id", existing.id);

          if (updateModeError) {
            return { success: false, error: updateModeError.message };
          }
        }
      } else if (shouldBeActive) {
        const { error: insertModeError } = await supabase
          .from("service_mode")
          .insert({
            service_id: input.id,
            service_method: method,
            is_active: true,
          });

        if (insertModeError) {
          return { success: false, error: insertModeError.message };
        }
      }
    }

    // 3. Update practitioner relations
    const { error: deletePractitionerError } = await supabase
      .from("practitioner_service")
      .delete()
      .eq("service_id", input.id);

    if (deletePractitionerError) {
      return { success: false, error: deletePractitionerError.message };
    }

    if (input.practitionerIds.length > 0) {
      const practitionerData = input.practitionerIds.map((pId) => ({
        practitioner_id: pId,
        service_id: input.id,
      }));

      const { error: insertPractitionerError } = await supabase
        .from("practitioner_service")
        .insert(practitionerData);

      if (insertPractitionerError) {
        return { success: false, error: insertPractitionerError.message };
      }
    }

    revalidatePath("/admin/service");
    return { success: true, message: "Service updated successfully." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

/**
 * Toggles a service's active status.
 */
export async function toggleServiceStatus(
  serviceId: string,
  isActive: boolean,
): Promise<ActionResponse> {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  try {
    const { error } = await supabase
      .from("service")
      .update({ is_active: isActive })
      .eq("id", serviceId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/service");
    return {
      success: true,
      message: isActive
        ? "Service activated successfully."
        : "Service deactivated successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

/**
 * Deletes a service, safely detecting foreign key constraint conflicts with appointments.
 */
export async function deleteService(
  serviceId: string,
): Promise<ActionResponse> {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  try {
    const { error } = await supabase
      .from("service")
      .delete()
      .eq("id", serviceId);

    if (error) {
      if (error.code === "23503") {
        return {
          success: false,
          error:
            "This service cannot be deleted because it is linked to existing appointment records. Consider deactivating the service instead.",
        };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/service");
    return { success: true, message: "Service deleted successfully." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}
