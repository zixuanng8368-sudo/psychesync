"use client";

import { InAppNotification, NotificationType } from "@/type/notification";
import { formatRelativeTime } from "@/util/formatter";
import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  ClipboardList,
  CreditCard,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NotificationItemProps {
  notification: InAppNotification;
  onSelect: (notification: InAppNotification) => void;
  onMarkAsRead: (id: number) => void;
  onDelete: (id: number) => void;
  compact?: boolean;
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case NotificationType.MESSAGE:
      return {
        icon: MessageSquare,
        bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      };
    case NotificationType.APPOINTMENT:
      return {
        icon: Calendar,
        bg: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      };
    case NotificationType.ASSESSMENT:
      return {
        icon: ClipboardList,
        bg: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
      };
    case NotificationType.CASE:
      return {
        icon: Briefcase,
        bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
    case NotificationType.RESOURCE:
      return {
        icon: BookOpen,
        bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };
    case NotificationType.BILLING:
      return {
        icon: CreditCard,
        bg: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      };
    case NotificationType.SYSTEM:
      return {
        icon: Bell,
        bg: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      };
    case NotificationType.GENERAL:
    default:
      return {
        icon: Bell,
        bg: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
      };
  }
}

export function NotificationItem({
  notification,
  onSelect,
  onMarkAsRead,
  onDelete,
  compact = false,
}: NotificationItemProps) {
  const { icon: Icon, bg } = getNotificationIcon(notification.notification_type);

  return (
    <div
      onClick={() => onSelect(notification)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(notification);
        }
      }}
      className={cn(
        "group relative flex items-start gap-3 rounded-lg p-3 text-left transition-colors cursor-pointer select-none",
        "hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        !notification.is_read && "bg-muted/40 font-medium",
      )}
    >
      {/* Type Icon Badge */}
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full mt-0.5",
          bg,
        )}
      >
        <Icon className="size-4" />
      </div>

      {/* Text Details */}
      <div className="flex-1 min-w-0 pr-12">
        <div className="flex items-center gap-1.5">
          <p
            className={cn(
              "text-xs truncate text-neutral-950 dark:text-neutral-50",
              !notification.is_read ? "font-semibold" : "font-medium",
            )}
          >
            {notification.title}
          </p>
          {!notification.is_read && (
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
          )}
        </div>
        <p
          className={cn(
            "text-xs text-neutral-900 dark:text-neutral-100 line-clamp-2 mt-0.5 leading-relaxed font-normal",
            compact ? "line-clamp-2" : "line-clamp-3",
          )}
        >
          {notification.message}
        </p>
        <span className="text-[11px] text-neutral-600 dark:text-neutral-400 font-medium mt-1 block">
          {formatRelativeTime(notification.created_at)}
        </span>
      </div>

      {/* Action buttons (hover/active) */}
      <div
        className="absolute right-2 top-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        {!notification.is_read && (
          <Button
            variant="ghost"
            size="icon"
            className="size-6 text-muted-foreground hover:text-foreground hover:bg-background/80"
            title="Mark as read"
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead(notification.id);
            }}
          >
            <Check className="size-3.5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground hover:text-destructive hover:bg-background/80"
          title="Delete notification"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(notification.id);
          }}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
