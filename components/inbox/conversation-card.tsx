"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConversationItem } from "@/type/inbox";
import { formatFullName } from "@/util/formatter";
import { cn } from "@/lib/utils";

type ConversationCardProps = {
  conversation: ConversationItem;
  isSelected: boolean;
  onClick: () => void;
};

function formatConversationTime(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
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

export function ConversationCard({
  conversation,
  isSelected,
  onClick,
}: Readonly<ConversationCardProps>) {
  const other = conversation.other_party;
  const fullName = formatFullName(
    other.first_name,
    other.last_name,
    other.middle_name,
  );
  const initials = getInitials(fullName);
  const timeFormatted = formatConversationTime(conversation.last_message_at);
  const isArchived = conversation.status === "ARCHIVED";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-lg border border-transparent p-3 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isSelected
          ? "bg-accent/80 text-accent-foreground border-border/40 shadow-xs"
          : "hover:bg-muted/60 text-foreground",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="h-10 w-10 border border-border/50">
          <AvatarImage src={other.image ?? ""} alt={fullName} />
          <AvatarFallback className="text-xs font-semibold bg-muted text-muted-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        {conversation.unread_count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 truncate">
            <span className="truncate text-sm font-medium text-foreground">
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
          {timeFormatted && (
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {timeFormatted}
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-muted-foreground">
            {conversation.last_message || (
              <span className="italic">No messages yet</span>
            )}
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            {isArchived && (
              <span className="inline-flex rounded-sm border border-zinc-500/20 bg-zinc-500/10 px-1.5 py-0.2 text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
                Archived
              </span>
            )}
            {conversation.unread_count > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                {conversation.unread_count > 99
                  ? "99+"
                  : conversation.unread_count}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
