import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  ConversationItem,
  ConversationStatus,
  MessageItem,
  UserProfileSummary,
} from "@/type/inbox";
import { cache } from "react";

type RawConversationRecord = {
  id: string;
  client_id: string;
  practitioner_id: string;
  status: ConversationStatus;
  last_message: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  client: UserProfileSummary | null;
  practitioner: UserProfileSummary | null;
};

export const getUserConversations = cache(async (): Promise<{
  data: ConversationItem[] | null;
  error: string | null;
}> => {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  const { data: conversations, error: convError } = await supabase
    .from("conversation")
    .select(
      `
        id,
        client_id,
        practitioner_id,
        status,
        last_message,
        last_message_at,
        created_at,
        updated_at,
        client:user_profile!conversation_client_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          email,
          image,
          role
        ),
        practitioner:user_profile!conversation_practitioner_id_fkey (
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
    .or(`client_id.eq.${userProfileId},practitioner_id.eq.${userProfileId}`)
    .order("last_message_at", { ascending: false });

  if (convError) {
    return { data: null, error: convError.message };
  }

  if (!conversations || conversations.length === 0) {
    return { data: [], error: null };
  }

  const rawList = conversations as unknown as RawConversationRecord[];
  const conversationIds = rawList.map((c) => c.id);

  // Fetch unread messages count for this user across these conversations
  const { data: unreadMessages } = await supabase
    .from("message")
    .select("conversation_id")
    .in("conversation_id", conversationIds)
    .neq("sender_id", userProfileId)
    .eq("is_read", false);

  const unreadCountMap: Record<string, number> = {};
  if (unreadMessages) {
    for (const msg of unreadMessages) {
      unreadCountMap[msg.conversation_id] =
        (unreadCountMap[msg.conversation_id] || 0) + 1;
    }
  }

  const items: ConversationItem[] = rawList.map((conv) => {
    const isClient = conv.client_id === userProfileId;
    const otherParty = (isClient ? conv.practitioner : conv.client) ?? {
      id: isClient ? conv.practitioner_id : conv.client_id,
      first_name: "User",
      middle_name: null,
      last_name: "",
      email: null,
      image: null,
      role: isClient ? "PRACTITIONER" : "CLIENT",
    };

    return {
      id: conv.id,
      client_id: conv.client_id,
      practitioner_id: conv.practitioner_id,
      status: conv.status,
      last_message: conv.last_message,
      last_message_at: conv.last_message_at,
      created_at: conv.created_at,
      updated_at: conv.updated_at,
      other_party: otherParty,
      unread_count: unreadCountMap[conv.id] || 0,
    };
  });

  return { data: items, error: null };
});

export const getConversationById = cache(
  async (
    conversationId: string,
  ): Promise<{
    data: ConversationItem | null;
    error: string | null;
  }> => {
    const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("conversation")
      .select(
        `
          id,
          client_id,
          practitioner_id,
          status,
          last_message,
          last_message_at,
          created_at,
          updated_at,
          client:user_profile!conversation_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            role
          ),
          practitioner:user_profile!conversation_practitioner_id_fkey (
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
      .eq("id", conversationId)
      .single();

    if (error || !data) {
      return { data: null, error: error?.message ?? "Conversation not found" };
    }

    const raw = data as unknown as RawConversationRecord;
    const isParticipant =
      raw.client_id === userProfileId || raw.practitioner_id === userProfileId;

    if (!isParticipant) {
      return { data: null, error: "Unauthorized access to conversation" };
    }

    const { count: unreadCount } = await supabase
      .from("message")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", raw.id)
      .neq("sender_id", userProfileId)
      .eq("is_read", false);

    const isClient = raw.client_id === userProfileId;
    const otherParty = (isClient ? raw.practitioner : raw.client) ?? {
      id: isClient ? raw.practitioner_id : raw.client_id,
      first_name: "User",
      middle_name: null,
      last_name: "",
      email: null,
      image: null,
      role: isClient ? "PRACTITIONER" : "CLIENT",
    };

    return {
      data: {
        id: raw.id,
        client_id: raw.client_id,
        practitioner_id: raw.practitioner_id,
        status: raw.status,
        last_message: raw.last_message,
        last_message_at: raw.last_message_at,
        created_at: raw.created_at,
        updated_at: raw.updated_at,
        other_party: otherParty,
        unread_count: unreadCount ?? 0,
      },
      error: null,
    };
  },
);

export const getConversationMessages = cache(
  async (
    conversationId: string,
  ): Promise<{
    data: MessageItem[] | null;
    error: string | null;
  }> => {
    const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    // Verify conversation access
    const { data: conv, error: convError } = await supabase
      .from("conversation")
      .select("id, client_id, practitioner_id")
      .eq("id", conversationId)
      .single();

    if (convError || !conv) {
      return { data: null, error: convError?.message ?? "Conversation not found" };
    }

    if (conv.client_id !== userProfileId && conv.practitioner_id !== userProfileId) {
      return { data: null, error: "Unauthorized access to messages" };
    }

    const { data: messages, error: msgError } = await supabase
      .from("message")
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
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (msgError) {
      return { data: null, error: msgError.message };
    }

    return {
      data: (messages as unknown as MessageItem[]) ?? [],
      error: null,
    };
  },
);

export const getTotalUnreadCount = cache(async (): Promise<number> => {
  const { userProfileId } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  // Find conversations user is part of
  const { data: convs } = await supabase
    .from("conversation")
    .select("id")
    .or(`client_id.eq.${userProfileId},practitioner_id.eq.${userProfileId}`);

  if (!convs || convs.length === 0) {
    return 0;
  }

  const ids = convs.map((c) => c.id);
  const { count } = await supabase
    .from("message")
    .select("id", { count: "exact", head: true })
    .in("conversation_id", ids)
    .neq("sender_id", userProfileId)
    .eq("is_read", false);

  return count ?? 0;
});

export const checkClinicalRelationship = cache(
  async (
    targetProfileId: string,
  ): Promise<{
    hasRelationship: boolean;
    error: string | null;
  }> => {
    const { userProfileId, role } = await requireRole([
      "CLIENT",
      "PRACTITIONER",
      "ADMIN",
    ]);
    const supabase = await createClient();

    let clientId = "";
    let practitionerId = "";

    if (role === "CLIENT") {
      clientId = userProfileId;
      practitionerId = targetProfileId;
    } else {
      clientId = targetProfileId;
      practitionerId = userProfileId;
    }

    // Check appointment
    const { data: appt } = await supabase
      .from("appointment")
      .select("id")
      .eq("client_id", clientId)
      .eq("practitioner_id", practitionerId)
      .limit(1)
      .maybeSingle();

    if (appt) {
      return { hasRelationship: true, error: null };
    }

    // Check case
    const { data: caseRecord } = await supabase
      .from("case")
      .select("id")
      .eq("client_id", clientId)
      .eq("practitioner_id", practitionerId)
      .limit(1)
      .maybeSingle();

    if (caseRecord) {
      return { hasRelationship: true, error: null };
    }

    return { hasRelationship: false, error: null };
  },
);
