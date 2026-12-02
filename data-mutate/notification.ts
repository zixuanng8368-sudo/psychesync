import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createInAppNotificationServer } from "@/data-access/notification";
import { CreateNotificationInput, NotificationType } from "@/type/notification";

export type NotificationMutationResult = {
  success: boolean;
  error?: string | null;
};

/**
 * Marks a specific in-app notification as read.
 */
export async function markNotificationAsRead(
  notificationId: number,
  providedProfileId?: string,
): Promise<NotificationMutationResult> {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const profileId = providedProfileId || userProfileId;
  const supabase = await createClient();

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
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const profileId = providedProfileId || userProfileId;
  const supabase = await createClient();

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
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const profileId = providedProfileId || userProfileId;
  const supabase = await createClient();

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
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const profileId = providedProfileId || userProfileId;
  const supabase = await createClient();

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

export async function createInAppNotification(
  input: CreateNotificationInput,
): Promise<NotificationMutationResult> {
  return createInAppNotificationServer(input);
}

export interface NotifyTelehealthJoinedInput {
  appointmentId: string;
  recipientProfileId: string;
  senderName: string;
  isPractitioner: boolean;
}

const joinDebounceMap = new Map<string, number>();

/**
 * Dispatches an in-app notification when a practitioner or client enters the telehealth consultation room.
 */
export async function notifyTelehealthParticipantJoined(
  input: NotifyTelehealthJoinedInput,
): Promise<NotificationMutationResult> {
  await requireRole(["CLIENT", "PRACTITIONER"]);

  const debounceKey = `${input.recipientProfileId}:${input.appointmentId}`;
  const now = Date.now();
  const lastDispatched = joinDebounceMap.get(debounceKey);

  if (lastDispatched && now - lastDispatched < 120000) {
    return { success: true };
  }
  joinDebounceMap.set(debounceKey, now);

  const title = input.isPractitioner
    ? "Practitioner Joined Telehealth Session"
    : "Client Joined Telehealth Session";

  const link = input.isPractitioner
    ? `/portal/appointments/${input.appointmentId}/call`
    : `/dashboard/appointment/${input.appointmentId}/call`;

  const message = `${input.senderName} has entered the consultation room for your appointment.`;

  try {
    return await createInAppNotificationServer({
      userId: input.recipientProfileId,
      title,
      message,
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
