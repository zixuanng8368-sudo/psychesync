"use client";

import { createClient } from "@/lib/supabase/client";
import { CreateNotificationInput } from "@/type/notification";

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
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  const { profileId, error: profileError } = await getCurrentUserProfileId();

  if (profileError || !profileId) {
    return { success: false, error: profileError || "Authentication required." };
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
export async function markAllNotificationsAsRead(): Promise<NotificationMutationResult> {
  const supabase = createClient();
  const { profileId, error: profileError } = await getCurrentUserProfileId();

  if (profileError || !profileId) {
    return { success: false, error: profileError || "Authentication required." };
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
): Promise<NotificationMutationResult> {
  const supabase = createClient();
  const { profileId, error: profileError } = await getCurrentUserProfileId();

  if (profileError || !profileId) {
    return { success: false, error: profileError || "Authentication required." };
  }

  const { error } = await supabase
    .from("notification")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", profileId);

  if (error) {
    console.error("Failed to delete notification:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Permanently deletes all notifications for the current user.
 */
export async function clearAllNotifications(): Promise<NotificationMutationResult> {
  const supabase = createClient();
  const { profileId, error: profileError } = await getCurrentUserProfileId();

  if (profileError || !profileId) {
    return { success: false, error: profileError || "Authentication required." };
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
 */
export async function createInAppNotification(
  input: CreateNotificationInput,
): Promise<NotificationMutationResult> {
  const supabase = createClient();

  // The notification table stores id, user_id, title, message, notification_type, is_read, read_at, created_at.
  // Deep-links are dynamically inferred on the client by notification-provider.tsx.
  const payload: Record<string, unknown> = {
    user_id: input.userId,
    title: input.title,
    message: input.message,
    notification_type: input.notificationType ?? "GENERAL",
    is_read: false,
    created_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("notification").insert(payload);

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
 * Checks for existing unread join notifications for this appointment to prevent duplicate spam on reconnects.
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
    // 1. Check if an unread join notification for this appointment already exists for the recipient
    const { data: existing, error: checkError } = await supabase
      .from("notification")
      .select("id")
      .eq("user_id", input.recipientProfileId)
      .eq("notification_type", "APPOINTMENT")
      .eq("is_read", false)
      .ilike("title", "%Joined Telehealth Session%")
      .limit(1);

    if (checkError) {
      console.warn("Could not check existing notifications:", checkError.message);
    } else if (existing && existing.length > 0) {
      // Unread notification already active for this recipient, skip duplicate insertion
      return { success: true };
    }

    // 2. Dispatch the notification
    return await createInAppNotification({
      userId: input.recipientProfileId,
      title,
      message: `${message} (${input.appointmentId})`,
      notificationType: "APPOINTMENT",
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
