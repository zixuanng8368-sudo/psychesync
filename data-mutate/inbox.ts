"use client";

import { createClient } from "@/lib/supabase/client";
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
 * Ensures a 1-on-1 conversation exists between client and practitioner.
 * If already existing, returns its ID; if not, inserts a new conversation row.
 */
export async function getOrCreateConversation({
  clientId,
  practitionerId,
}: {
  clientId: string;
  practitionerId: string;
}): Promise<GetOrCreateConversationResult> {
  const supabase = createClient();
  const { profileId, error: profileErr } = await getCurrentUserProfileId();

  if (profileErr || !profileId) {
    return { success: false, error: profileErr ?? "Unauthorized" };
  }

  // Pre-validate that the calling user is one of the participants
  if (profileId !== clientId && profileId !== practitionerId) {
    return {
      success: false,
      error: "You can only initiate conversations where you are a participant.",
    };
  }

  // 1. Check if conversation already exists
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

  // 2. Create new conversation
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
    // In case of concurrent insertion race condition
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

  const supabase = createClient();
  const { profileId, error: profileErr } = await getCurrentUserProfileId();

  if (profileErr || !profileId) {
    return { success: false, error: profileErr ?? "Unauthorized" };
  }

  const { data: inserted, error: sendErr } = await supabase
    .from("message")
    .insert({
      conversation_id: conversationId,
      sender_id: profileId,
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
  const supabase = createClient();
  const { profileId, error: profileErr } = await getCurrentUserProfileId();

  if (profileErr || !profileId) {
    return { success: false, error: profileErr };
  }

  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("message")
    .update({
      is_read: true,
      read_at: nowIso,
    })
    .eq("conversation_id", conversationId)
    .neq("sender_id", profileId)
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
  const supabase = createClient();
  const { profileId, error: profileErr } = await getCurrentUserProfileId();

  if (profileErr || !profileId) {
    return { success: false, error: profileErr };
  }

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
