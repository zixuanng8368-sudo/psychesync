"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { ConversationItem, MessageItem } from "@/type/inbox";
import { formatFullName } from "@/util/formatter";
import { cn } from "@/lib/utils";
import { ConversationCard } from "./conversation-card";
import { ChatThread } from "./chat-thread";
import { EmptyState } from "./empty-state";

type InboxShellProps = {
  initialConversations: ConversationItem[];
  currentUserId: string;
  currentUserRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
  defaultConversationId?: string;
};

export function InboxShell({
  initialConversations,
  currentUserId,
  currentUserRole,
  defaultConversationId,
}: Readonly<InboxShellProps>) {
  const [conversations, setConversations] =
    useState<ConversationItem[]>(initialConversations);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (defaultConversationId) {
      const match = initialConversations.find(
        (c) => c.id === defaultConversationId,
      );
      if (match) return match.id;
    }
    return initialConversations[0]?.id ?? null;
  });
  const [activeTab, setActiveTab] = useState<"active" | "archived">(() => {
    if (defaultConversationId) {
      const match = initialConversations.find(
        (c) => c.id === defaultConversationId,
      );
      if (match?.status === "ARCHIVED") return "archived";
    }
    return "active";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isMobileThreadOpen, setIsMobileThreadOpen] = useState(
    Boolean(defaultConversationId),
  );

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId],
  );

  // Filter conversations by active/archived tab and search term
  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const matchesTab =
        activeTab === "active"
          ? conv.status === "ACTIVE"
          : conv.status === "ARCHIVED";

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;

      const otherName = formatFullName(
        conv.other_party.first_name,
        conv.other_party.last_name,
        conv.other_party.middle_name,
      ).toLowerCase();

      return otherName.includes(searchQuery.trim().toLowerCase());
    });
  }, [conversations, activeTab, searchQuery]);

  const [prevSelectedId, setPrevSelectedId] = useState(selectedId);
  if (selectedId !== prevSelectedId) {
    setPrevSelectedId(selectedId);
    if (!selectedId) {
      setMessages([]);
    } else {
      setIsLoadingMessages(true);
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedId ? { ...c, unread_count: 0 } : c)),
      );
    }
  }

  // Load messages whenever selected conversation changes
  useEffect(() => {
    if (!selectedId) {
      return;
    }

    let isCancelled = false;

    const supabase = createClient();
    supabase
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
      .eq("conversation_id", selectedId)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (!isCancelled) {
          if (!error && data) {
            setMessages(data as unknown as MessageItem[]);
          }
          setIsLoadingMessages(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedId]);

  // Realtime subscription for incoming messages in active conversation
  useEffect(() => {
    if (!selectedId) return;

    const supabase = createClient();
    const channelName = `realtime:inbox_thread:${selectedId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "message",
          filter: `conversation_id=eq.${selectedId}`,
        },
        async (payload) => {
          const newMsg = payload.new as MessageItem;

          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          // Update conversation last_message in local state
          setConversations((prev) =>
            prev.map((c) =>
              c.id === selectedId
                ? {
                    ...c,
                    last_message: newMsg.message_text,
                    last_message_at: newMsg.created_at,
                  }
                : c,
            ),
          );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "message",
          filter: `conversation_id=eq.${selectedId}`,
        },
        (payload) => {
          const updatedMsg = payload.new as MessageItem;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updatedMsg.id
                ? { ...m, is_read: updatedMsg.is_read, read_at: updatedMsg.read_at }
                : m,
            ),
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedId]);

  // Realtime subscription for conversation updates (status, last message across all user threads)
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("realtime:conversations_overview")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversation",
        },
        (payload) => {
          const updated = payload.new as {
            id: string;
            status: "ACTIVE" | "ARCHIVED";
            last_message: string | null;
            last_message_at: string;
          };

          setConversations((prev) =>
            prev.map((c) =>
              c.id === updated.id
                ? {
                    ...c,
                    status: updated.status,
                    last_message: updated.last_message,
                    last_message_at: updated.last_message_at,
                  }
                : c,
            ),
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleSelectConversation = (id: string) => {
    setSelectedId(id);
    setIsMobileThreadOpen(true);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("id", id);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const handleMessageSent = (newMessage: MessageItem) => {
    setMessages((prev) => [...prev, newMessage]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === newMessage.conversation_id
          ? {
              ...c,
              last_message: newMessage.message_text,
              last_message_at: newMessage.created_at,
            }
          : c,
      ),
    );
  };

  const handleStatusChanged = (newStatus: "ACTIVE" | "ARCHIVED") => {
    if (!selectedId) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedId ? { ...c, status: newStatus } : c,
      ),
    );
  };

  return (
    <div className="flex h-[calc(100vh-11rem)] min-h-[580px] w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {/* Left Pane: Conversation List */}
      <div
        className={cn(
          "flex w-full flex-col border-r border-border bg-card md:w-80 lg:w-96 shrink-0",
          isMobileThreadOpen ? "hidden md:flex" : "flex",
        )}
      >
        {/* Search & Tabs Header */}
        <div className="space-y-3 p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="pl-9 text-xs h-9"
            />
          </div>

          <div className="grid grid-cols-2 rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={cn(
                "rounded-md py-1.5 font-medium transition-colors",
                activeTab === "active"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("archived")}
              className={cn(
                "rounded-md py-1.5 font-medium transition-colors",
                activeTab === "archived"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Archived
            </button>
          </div>
        </div>

        {/* Scrollable Conversation List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredConversations.length === 0 ? (
            <EmptyState
              type="no-conversations"
              title={
                activeTab === "archived"
                  ? "No archived conversations"
                  : "No conversations yet"
              }
              description={
                searchQuery
                  ? "No conversations match your search query."
                  : activeTab === "archived"
                    ? "Archived consultation threads will appear here."
                    : "Conversations start when you message your practitioner or client."
              }
            />
          ) : (
            filteredConversations.map((conv) => (
              <ConversationCard
                key={conv.id}
                conversation={conv}
                isSelected={conv.id === selectedId}
                onClick={() => handleSelectConversation(conv.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Right Pane: Active Chat Thread */}
      <div
        className={cn(
          "flex-1 flex flex-col bg-background",
          !isMobileThreadOpen ? "hidden md:flex" : "flex",
        )}
      >
        {selectedConversation ? (
          isLoadingMessages ? (
            <div className="flex h-full items-center justify-center p-8">
              <span className="text-xs text-muted-foreground animate-pulse">
                Loading messages...
              </span>
            </div>
          ) : (
            <ChatThread
              conversation={selectedConversation}
              messages={messages}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              onBack={() => setIsMobileThreadOpen(false)}
              onMessageSent={handleMessageSent}
              onStatusChanged={handleStatusChanged}
            />
          )
        ) : (
          <EmptyState type="select-conversation" />
        )}
      </div>
    </div>
  );
}
