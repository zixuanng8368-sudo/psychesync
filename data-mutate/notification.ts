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

  const payload: Record<string, unknown> = {
    user_id: input.userId,
    title: input.title,
    message: input.message,
    notification_type: input.notificationType ?? "GENERAL",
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

  if (error) {
    console.error("Failed to create in-app notification:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}
