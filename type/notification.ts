import { z } from "zod";

export enum NotificationType {
  GENERAL = "GENERAL",
  MESSAGE = "MESSAGE",
  APPOINTMENT = "APPOINTMENT",
  ASSESSMENT = "ASSESSMENT",
  CASE = "CASE",
  RESOURCE = "RESOURCE",
  BILLING = "BILLING",
  SYSTEM = "SYSTEM",
}

export type InAppNotification = {
  id: number;
  user_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  link: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NotificationFilter = "all" | "unread";

export const createNotificationSchema = z.object({
  userId: z.string().uuid("Invalid user ID."),
  title: z.string().trim().min(1, "Title is required.").max(120),
  message: z.string().trim().min(1, "Message is required.").max(500),
  notificationType: z
    .nativeEnum(NotificationType)
    .default(NotificationType.GENERAL),
  link: z.string().trim().nullable().optional(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
