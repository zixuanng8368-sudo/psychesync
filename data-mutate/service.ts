"use client";

import { createClient } from "@/lib/supabase/client";
import {
  CreateServiceInput,
  MutationResult,
  ServiceMethod,
  UpdateServiceInput,
} from "@/type/service";

/**
 * Creates a new counselling service along with its initial service modes and practitioner links.
 */
export async function createService(
  input: CreateServiceInput,
): Promise<MutationResult<{ id: string }>> {
  const supabase = createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    // Verify admin role
    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "ADMIN") {
      return {
        success: false,
        error: "Only administrators can create services.",
      };
    }

    // 1. Insert main service record
    const { data: service, error: serviceError } = await supabase
      .from("service")
      .insert({
        service_name: input.serviceName.trim(),
        service_code: input.serviceCode.trim().toUpperCase(),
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

    // 2. Insert service modes and practitioner assignments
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

    return {
      success: true,
      data: { id: service.id },
      error: null,
      message: "Service created successfully.",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return { success: false, error: message };
  }
}

/**
 * Updates an existing service safely without breaking foreign keys on service_mode.
 */
export async function updateService(
  input: UpdateServiceInput,
): Promise<MutationResult> {
  const supabase = createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "ADMIN") {
      return {
        success: false,
        error: "Only administrators can update services.",
      };
    }

    // 1. Update main service record
    const { error: serviceError } = await supabase
      .from("service")
      .update({
        service_name: input.serviceName.trim(),
        service_code: input.serviceCode.trim().toUpperCase(),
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

    return {
      success: true,
      error: null,
      message: "Service updated successfully.",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return { success: false, error: message };
  }
}

/**
 * Toggles a service's active status.
 */
export async function toggleServiceStatus(
  serviceId: string,
  isActive: boolean,
): Promise<MutationResult> {
  const supabase = createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "ADMIN") {
      return {
        success: false,
        error: "Only administrators can toggle service status.",
      };
    }

    const { error } = await supabase
      .from("service")
      .update({ is_active: isActive })
      .eq("id", serviceId);

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      error: null,
      message: isActive
        ? "Service activated successfully."
        : "Service deactivated successfully.",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return { success: false, error: message };
  }
}

/**
 * Deletes a service, safely handling foreign key constraint conflicts with appointments.
 */
export async function deleteService(
  serviceId: string,
): Promise<MutationResult> {
  const supabase = createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "ADMIN") {
      return {
        success: false,
        error: "Only administrators can delete services.",
      };
    }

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

    return {
      success: true,
      error: null,
      message: "Service deleted successfully.",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "An unexpected error occurred.";
    return { success: false, error: message };
  }
}
