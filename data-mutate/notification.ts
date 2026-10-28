"use client";

import { createClient } from "@/lib/supabase/client";
import { CreateNotificationInput, NotificationType } from "@/type/notification";

export type NotificationMutationResult = {
  success: boolean;
  error?: string | null;
};

async function getCurrentUserProfileId(): Promise<{
  profileId: string | null;
  error: string | null;
}> {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { profileId: null, error: "You must be signed in." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) {
    return { profileId: null, error: "Unable to find user profile." };
  }

  return { profileId: profile.id, error: null };
}

/**
 * Marks a specific in-app notification as read.
 */
export async function markNotificationAsRead(
  notificationId: number,
  providedProfileId?: string,
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  let profileId = providedProfileId;

  if (!profileId) {
    const { profileId: currentProfileId, error: profileError } =
      await getCurrentUserProfileId();
    if (profileError || !currentProfileId) {
      return { success: false, error: profileError || "Authentication required." };
    }
    profileId = currentProfileId;
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("notification")
    .update({
      is_read: true,
      read_at: now,
      updated_at: now,
    })
    .eq("id", notificationId)
    .eq("user_id", profileId);

  if (error) {
    console.error("Failed to mark notification as read:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Marks all unread in-app notifications as read for the current user.
 */
export async function markAllNotificationsAsRead(
  providedProfileId?: string,
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  let profileId = providedProfileId;

  if (!profileId) {
    const { profileId: currentProfileId, error: profileError } =
      await getCurrentUserProfileId();
    if (profileError || !currentProfileId) {
      return { success: false, error: profileError || "Authentication required." };
    }
    profileId = currentProfileId;
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("notification")
    .update({
      is_read: true,
      read_at: now,
      updated_at: now,
    })
    .eq("user_id", profileId)
    .eq("is_read", false);

  if (error) {
    console.error("Failed to mark all notifications as read:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Permanently deletes a single notification for the current user.
 */
export async function deleteNotification(
  notificationId: number,
  providedProfileId?: string,
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  let profileId = providedProfileId;

  if (!profileId) {
    const { profileId: currentProfileId, error: profileError } =
      await getCurrentUserProfileId();
    if (profileError || !currentProfileId) {
      return { success: false, error: profileError || "Authentication required." };
    }
    profileId = currentProfileId;
  }

  const { data, error } = await supabase
    .from("notification")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", profileId)
    .select("id");

  if (error) {
    console.error("Failed to delete notification:", error);
    return { success: false, error: error.message };
  }

  if (!data || data.length === 0) {
    console.warn(
      `Delete notification ${notificationId} returned 0 rows affected. RLS DELETE policy may be missing or mismatched profile.`,
    );
    return {
      success: false,
      error:
        "Unable to delete notification from the database. Please ensure database RLS DELETE policy is applied.",
    };
  }

  return { success: true };
}

/**
 * Permanently deletes all notifications for the current user.
 */
export async function clearAllNotifications(
  providedProfileId?: string,
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  let profileId = providedProfileId;

  if (!profileId) {
    const { profileId: currentProfileId, error: profileError } =
      await getCurrentUserProfileId();
    if (profileError || !currentProfileId) {
      return { success: false, error: profileError || "Authentication required." };
    }
    profileId = currentProfileId;
  }

  const { error } = await supabase
    .from("notification")
    .delete()
    .eq("user_id", profileId);

  if (error) {
    console.error("Failed to clear all notifications:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Creates and dispatches an in-app notification to any target user.
 * Invokes the database server function (RPC) `send_in_app_notification` with elevated definer privileges,
 * falling back to direct table insertion if the RPC has not yet been executed in the DB.
 */
export async function createInAppNotification(
  input: CreateNotificationInput,
): Promise<NotificationMutationResult> {
  const supabase = createClient();

  // 1. Invoke the database server function (RPC)
  const { error: rpcError } = await supabase.rpc("send_in_app_notification", {
    p_user_id: input.userId,
    p_title: input.title,
    p_message: input.message,
    p_notification_type: input.notificationType ?? NotificationType.GENERAL,
    p_link: input.link || null,
  });

  if (!rpcError) {
    return { success: true };
  }

  // 2. Fallback to direct client insert if RPC function is not yet created in DB
  const payload: Record<string, unknown> = {
    user_id: input.userId,
    title: input.title,
    message: input.message,
    notification_type: input.notificationType ?? NotificationType.GENERAL,
    is_read: false,
    created_at: new Date().toISOString(),
  };

  if (input.link) {
    payload.link = input.link;
  }

  let { error } = await supabase.from("notification").insert(payload);

  // Fallback: If 'link' column hasn't been migrated yet to the DB, retry without 'link'
  if (error && error.code === "42703" && "link" in payload) {
    delete payload.link;
    const retry = await supabase.from("notification").insert(payload);
    error = retry.error;
  }

  if (error) {
    console.error("Failed to create in-app notification:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

export interface NotifyTelehealthJoinedInput {
  appointmentId: string;
  recipientProfileId: string;
  senderName: string;
  isPractitioner: boolean;
}

/**
 * Dispatches an in-app notification when a practitioner or client enters the telehealth consultation room.
 * Attempts server-side dispatch route first (bypassing client RLS), then falls back to direct client insertion.
 */
export async function notifyTelehealthParticipantJoined(
  input: NotifyTelehealthJoinedInput,
): Promise<NotificationMutationResult> {
  // 1. Attempt authoritative server route dispatch
  try {
    const res = await fetch(`/api/appointments/${input.appointmentId}/notify-join`, {
      method: "POST",
    });
    if (res.ok) {
      return { success: true };
    }
  } catch (routeErr) {
    console.warn("Server notify-join route unreachable, falling back to direct client dispatch:", routeErr);
  }

  // 2. Direct client-side fallback
  const supabase = createClient();

  const title = input.isPractitioner
    ? "Practitioner Joined Telehealth Session"
    : "Client Joined Telehealth Session";

  const link = input.isPractitioner
    ? `/portal/appointments/${input.appointmentId}/call`
    : `/dashboard/appointment/${input.appointmentId}/call`;

  const message = `${input.senderName} has entered the consultation room for your appointment.`;

  try {
    // Check if an unread join notification for this appointment already exists for the recipient
    const { data: existing, error: checkError } = await supabase
      .from("notification")
      .select("id")
      .eq("user_id", input.recipientProfileId)
      .eq("notification_type", NotificationType.APPOINTMENT)
      .eq("is_read", false)
      .ilike("title", "%Joined Telehealth Session%")
      .limit(1);

    if (checkError) {
      console.warn("Could not check existing notifications:", checkError.message);
    } else if (existing && existing.length > 0) {
      // Unread notification already active for this recipient, skip duplicate insertion
      return { success: true };
    }

    return await createInAppNotification({
      userId: input.recipientProfileId,
      title,
      message: `${message} (${input.appointmentId})`,
      notificationType: NotificationType.APPOINTMENT,
      link,
    });
  } catch (err: unknown) {
    console.error("Exception in notifyTelehealthParticipantJoined:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to dispatch notification.",
    };
  }
}
