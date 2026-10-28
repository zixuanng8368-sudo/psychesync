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
 * Operates strictly within caller RLS context without server admin bypass:
 * 1. Invokes the PostgreSQL function (RPC) `send_in_app_notification`
 * 2. Falls back to direct client table insertion (validated by RLS "Authenticated users can insert notifications" policy)
 */
export async function createInAppNotification(
  input: CreateNotificationInput,
): Promise<NotificationMutationResult> {
  const supabase = createClient();

  // 1. Invoke the database server function (RPC) if present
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

  // 2. Direct client insert fallback (validated by RLS policy)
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

  let { error: insertError } = await supabase.from("notification").insert(payload);

  // Retry without link column if missing from legacy schema
  if (insertError && insertError.code === "42703" && "link" in payload) {
    delete payload.link;
    const retry = await supabase.from("notification").insert(payload);
    insertError = retry.error;
  }

  if (!insertError) {
    return { success: true };
  }

  const errorMsg =
    insertError?.message ||
    rpcError?.message ||
    "Failed to dispatch in-app notification.";

  console.error("Failed to create in-app notification:", {
    message: errorMsg,
    code: insertError?.code || rpcError?.code,
    details: insertError?.details || rpcError?.details,
    hint: insertError?.hint || rpcError?.hint,
  });

  return { success: false, error: errorMsg };
}

export interface NotifyTelehealthJoinedInput {
  appointmentId: string;
  recipientProfileId: string;
  senderName: string;
  isPractitioner: boolean;
}

/**
 * Dispatches an in-app notification when a practitioner or client enters the telehealth consultation room.
 * Operates purely client-side via createInAppNotification without server route handlers or admin bypass.
 */
export async function notifyTelehealthParticipantJoined(
  input: NotifyTelehealthJoinedInput,
): Promise<NotificationMutationResult> {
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
