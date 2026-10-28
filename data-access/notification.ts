import "server-only";

import { requireRole, UserRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CreateNotificationInput,
  InAppNotification,
  NotificationFilter,
  NotificationType,
} from "@/type/notification";
import { cache } from "react";

export function resolveNotificationLink(
  notification: { notification_type: string; link?: string | null },
  role: UserRole,
): string | null {
  if (notification.link && notification.link.trim().length > 0) {
    return notification.link;
  }

  const isClient = role === "CLIENT";

  switch (notification.notification_type) {
    case NotificationType.MESSAGE:
      return isClient ? "/portal/inbox" : "/dashboard/inbox";
    case NotificationType.APPOINTMENT:
      return isClient ? "/portal/appointments" : "/dashboard/appointment";
    case NotificationType.ASSESSMENT:
      return isClient ? "/portal/assessments" : "/dashboard/assessments";
    case NotificationType.CASE:
      return isClient ? "/portal" : "/dashboard/client";
    case NotificationType.RESOURCE:
      return isClient ? "/portal/resources" : "/dashboard/resources";
    case NotificationType.BILLING:
      return isClient ? "/portal/profile" : "/dashboard/client";
    case NotificationType.SYSTEM:
    case NotificationType.GENERAL:
    default:
      return null;
  }
}

export type GetNotificationsOptions = {
  limit?: number;
  offset?: number;
  filter?: NotificationFilter;
  notificationType?: NotificationType | "ALL";
};

export const getUserNotifications = cache(
  async (
    options: GetNotificationsOptions = {},
  ): Promise<{
    data: InAppNotification[] | null;
    error: string | null;
  }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "CLIENT",
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("notification")
        .select("*")
        .eq("user_id", userProfileId)
        .order("created_at", { ascending: false });

      if (options.filter === "unread") {
        query = query.eq("is_read", false);
      }

      if (options.notificationType && options.notificationType !== "ALL") {
        query = query.eq("notification_type", options.notificationType);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit ?? 10) - 1);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Failed to fetch user notifications:", error);
        return { data: null, error: error.message };
      }

      const formattedNotifications: InAppNotification[] = (data || []).map((row) => ({
        id: Number(row.id),
        user_id: row.user_id,
        title: row.title,
        message: row.message,
        notification_type: row.notification_type as NotificationType,
        link: resolveNotificationLink(row, role),
        is_read: Boolean(row.is_read),
        read_at: row.read_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));

      return { data: formattedNotifications, error: null };
    } catch (err) {
      console.error("Unexpected error in getUserNotifications:", err);
      return { data: null, error: "Failed to load notifications." };
    }
  },
);

export const getUnreadNotificationCount = cache(
  async (): Promise<number> => {
    try {
      const { userProfileId } = await requireRole([
        "CLIENT",
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      const { count, error } = await supabase
        .from("notification")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userProfileId)
        .eq("is_read", false);

      if (error) {
        console.error("Failed to fetch unread notification count:", error);
        return 0;
      }

      return count ?? 0;
    } catch {
      return 0;
    }
  },
);

/**
 * Creates and dispatches an in-app notification from server contexts
 * (Route Handlers, Server Actions/Components, background jobs, payment webhooks).
 */
export async function createInAppNotificationServer(
  input: CreateNotificationInput,
): Promise<{ success: boolean; error?: string | null }> {
  try {
    const supabase = await createClient();

    const payload: Record<string, unknown> = {
      user_id: input.userId,
      title: input.title,
      message: input.message,
      notification_type: input.notificationType ?? NotificationType.SYSTEM,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (input.link) {
      payload.link = input.link;
    }

    let { error } = await supabase.from("notification").insert(payload);

    // Fallback: If 'link' column hasn't been added yet to the DB, retry without 'link'
    if (error && error.code === "42703" && "link" in payload) {
      delete payload.link;
      const retry = await supabase.from("notification").insert(payload);
      error = retry.error;
    }

    // If server client insert failed due to RLS, retry with admin service role
    if (error) {
      try {
        const adminClient = createAdminClient();
        const { error: adminError } = await adminClient.from("notification").insert(payload);
        if (!adminError) {
          return { success: true };
        }
      } catch (adminErr) {
        console.error("Admin client fallback error:", adminErr);
      }
    }

    if (error) {
      console.error("Failed to create in-app notification on server:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    console.error("Unexpected error in createInAppNotificationServer:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

