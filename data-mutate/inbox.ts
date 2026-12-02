import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { ConversationStatus, MessageItem } from "@/type/inbox";

export type GetOrCreateConversationResult = {
  success: boolean;
  conversationId?: string;
  error?: string | null;
};

export type SendMessageResult = {
  success: boolean;
  message?: MessageItem;
  error?: string | null;
};

export type MutationResult = {
  success: boolean;
  error?: string | null;
};

/**
 * Ensures a 1-on-1 conversation exists between client and practitioner.
 */
export async function getOrCreateConversation({
  clientId,
  practitionerId,
}: {
  clientId: string;
  practitionerId: string;
}): Promise<GetOrCreateConversationResult> {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER"]);
  const supabase = await createClient();

  if (userProfileId !== clientId && userProfileId !== practitionerId) {
    return {
      success: false,
      error: "You can only initiate conversations where you are a participant.",
    };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("conversation")
    .select("id")
    .eq("client_id", clientId)
    .eq("practitioner_id", practitionerId)
    .maybeSingle();

  if (fetchErr && fetchErr.code !== "PGRST116") {
    return { success: false, error: fetchErr.message };
  }

  if (existing) {
    return { success: true, conversationId: existing.id };
  }

  const { data: created, error: insertErr } = await supabase
    .from("conversation")
    .insert({
      client_id: clientId,
      practitioner_id: practitionerId,
      status: "ACTIVE",
    })
    .select("id")
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      const { data: raceExisting } = await supabase
        .from("conversation")
        .select("id")
        .eq("client_id", clientId)
        .eq("practitioner_id", practitionerId)
        .maybeSingle();

      if (raceExisting) {
        return { success: true, conversationId: raceExisting.id };
      }
    }
    return { success: false, error: insertErr.message };
  }

  return { success: true, conversationId: created.id };
}

/**
 * Sends a message into an active conversation.
 */
export async function sendMessage({
  conversationId,
  messageText,
}: {
  conversationId: string;
  messageText: string;
}): Promise<SendMessageResult> {
  const trimmed = messageText.trim();
  if (!trimmed) {
    return { success: false, error: "Message cannot be empty." };
  }

  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER"]);
  const supabase = await createClient();

  const { data: inserted, error: sendErr } = await supabase
    .from("message")
    .insert({
      conversation_id: conversationId,
      sender_id: userProfileId,
      message_text: trimmed,
    })
    .select(
      `
        id,
        conversation_id,
        sender_id,
        message_text,
        is_read,
        read_at,
        created_at,
        sender:user_profile!message_sender_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          email,
          image,
          role
        )
      `,
    )
    .single();

  if (sendErr) {
    return { success: false, error: sendErr.message };
  }

  return {
    success: true,
    message: inserted as unknown as MessageItem,
  };
}

/**
 * Marks all incoming unread messages in a conversation as read.
 */
export async function markConversationAsRead(
  conversationId: string,
): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER"]);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("message")
    .update({
      is_read: true,
      read_at: nowIso,
    })
    .eq("conversation_id", conversationId)
    .neq("sender_id", userProfileId)
    .eq("is_read", false);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Toggles a conversation's status between 'ACTIVE' and 'ARCHIVED'.
 */
export async function toggleConversationStatus({
  conversationId,
  status,
}: {
  conversationId: string;
  status: ConversationStatus;
}): Promise<MutationResult> {
  await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("conversation")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
