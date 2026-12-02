"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  CheckCheck,
  Loader2,
  Lock,
  Send,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConversationItem, MessageItem } from "@/type/inbox";
import { formatFullName } from "@/util/formatter";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { EmptyState } from "./empty-state";

type ChatThreadProps = {
  conversation: ConversationItem;
  messages: MessageItem[];
  currentUserId: string;
  currentUserRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
  onBack?: () => void;
  onMessageSent: (newMessage: MessageItem) => void;
  onStatusChanged: (newStatus: "ACTIVE" | "ARCHIVED") => void;
};

function formatMessageTime(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateSeparator(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function ChatThread({
  conversation,
  messages,
  currentUserId,
  currentUserRole,
  onBack,
  onMessageSent,
  onStatusChanged,
}: Readonly<ChatThreadProps>) {
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isTogglingStatus, startTransition] = useTransition();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const other = conversation.other_party;
  const fullName = formatFullName(
    other.first_name,
    other.last_name,
    other.middle_name,
  );
  const initials = getInitials(fullName);
  const isArchived = conversation.status === "ARCHIVED";
  const isPractitionerOrAdmin =
    currentUserRole === "PRACTITIONER" || currentUserRole === "ADMIN";

  // Auto-scroll to bottom on messages load / new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Mark incoming messages as read when viewing
  useEffect(() => {
    if (conversation.id && conversation.unread_count > 0) {
      fetch(`/api/inbox/conversations/${conversation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read" }),
      }).catch(() => {});
    }
  }, [conversation.id, conversation.unread_count]);

  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || isSending || isArchived) return;

    setIsSending(true);
    try {
      const response = await fetch(`/api/inbox/conversations/${conversation.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageText: trimmed }),
      });
      const res = await response.json();

      if (!response.ok || !res.success || !res.message) {
        toast.error(res.error ?? "Failed to send message. Please try again.");
        return;
      }

      setInputText("");
      onMessageSent(res.message);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleToggleArchive = () => {
    const nextStatus = isArchived ? "ACTIVE" : "ARCHIVED";
    startTransition(async () => {
      const response = await fetch(`/api/inbox/conversations/${conversation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const res = await response.json();

      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to update conversation status.");
        return;
      }

      onStatusChanged(nextStatus);
      toast.success(
        nextStatus === "ARCHIVED"
          ? "Conversation has been archived."
          : "Conversation has been re-opened.",
      );
    });
  };

  // Group messages by date
  const groupedMessages: { dateLabel: string; items: MessageItem[] }[] = [];
  let currentDateLabel = "";

  for (const msg of messages) {
    const label = formatDateSeparator(msg.created_at);
    if (label !== currentDateLabel) {
      currentDateLabel = label;
      groupedMessages.push({ dateLabel: label, items: [msg] });
    } else {
      groupedMessages[groupedMessages.length - 1].items.push(msg);
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 lg:px-6">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="lg:hidden -ml-1 text-muted-foreground hover:text-foreground"
              aria-label="Back to conversations"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}

          <Avatar className="h-9 w-9 border border-border/50">
            <AvatarImage src={other.image ?? ""} alt={fullName} />
            <AvatarFallback className="text-xs font-semibold bg-muted text-muted-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {fullName}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-sm px-1.5 py-0.2 text-[10px] font-semibold uppercase tracking-wider",
                  other.role === "PRACTITIONER"
                    ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20"
                    : "bg-muted text-muted-foreground border border-border/40",
                )}
              >
                {other.role}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium",
                  isArchived
                    ? "text-zinc-500 dark:text-zinc-400"
                    : "text-emerald-600 dark:text-emerald-400",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isArchived ? "bg-zinc-400" : "bg-emerald-500",
                  )}
                />
                {isArchived ? "Archived" : "Active Consultation"}
              </span>
            </div>
          </div>
        </div>

        {/* Practitioner Archive Toggle Action */}
        {isPractitionerOrAdmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleArchive}
            disabled={isTogglingStatus}
            className="text-xs font-medium"
          >
            {isTogglingStatus ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : isArchived ? (
              <ArchiveRestore className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <Archive className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
            )}
            {isArchived ? "Re-open Thread" : "Archive"}
          </Button>
        )}
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
        {messages.length === 0 ? (
          <EmptyState type="no-messages" />
        ) : (
          groupedMessages.map((group) => (
            <div key={group.dateLabel} className="space-y-4">
              {/* Date Divider */}
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/40" />
                </div>
                <span className="relative rounded-full border border-border/40 bg-card px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-xs">
                  {group.dateLabel}
                </span>
              </div>

              {/* Messages */}
              <div className="space-y-3">
                {group.items.map((msg) => {
                  const isSentByMe = msg.sender_id === currentUserId;
                  const time = formatMessageTime(msg.created_at);

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col max-w-[80%] md:max-w-[70%]",
                        isSentByMe ? "ml-auto items-end" : "mr-auto items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "px-4 py-2.5 text-sm shadow-xs break-words",
                          isSentByMe
                            ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-xs"
                            : "bg-muted text-foreground rounded-2xl rounded-tl-xs",
                        )}
                      >
                        <p className="whitespace-pre-wrap">{msg.message_text}</p>
                      </div>

                      <div className="mt-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
                        <span>{time}</span>
                        {isSentByMe && (
                          <span
                            title={msg.is_read ? "Read" : "Sent"}
                            className="inline-flex items-center"
                          >
                            {msg.is_read ? (
                              <CheckCheck className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <Check className="h-3.5 w-3.5 text-muted-foreground/70" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Archived Status Warning Banner */}
      {isArchived && (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              This conversation has been closed by your practitioner. You can
              review past consultation messages, but new messages cannot be sent.
            </span>
          </div>
        </div>
      )}

      {/* Message Composer */}
      <div className="border-t border-border bg-card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <div className="relative flex-1">
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isArchived || isSending}
              placeholder={
                isArchived
                  ? "This conversation is closed."
                  : "Type your message... (Enter to send, Shift+Enter for newline)"
              }
              rows={1}
              className="min-h-[44px] max-h-32 resize-none rounded-lg border-input bg-background py-2.5 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <Button
            type="submit"
            disabled={isArchived || isSending || !inputText.trim()}
            className="h-11 shrink-0 px-4 rounded-lg font-medium"
            aria-label="Send message"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
