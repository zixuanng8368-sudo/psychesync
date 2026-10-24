import { z } from "zod";

export type ConversationStatus = "ACTIVE" | "ARCHIVED";

export type UserProfileSummary = {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  image: string | null;
  role: "CLIENT" | "PRACTITIONER" | "ADMIN";
};

export type ConversationItem = {
  id: string;
  client_id: string;
  practitioner_id: string;
  status: ConversationStatus;
  last_message: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  other_party: UserProfileSummary;
  unread_count: number;
};

export type MessageItem = {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_text: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  sender?: UserProfileSummary;
};

export const sendMessageSchema = z.object({
  message_text: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message cannot exceed 2000 characters."),
});

export type SendMessageFormValues = z.infer<typeof sendMessageSchema>;
