"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useNotifications } from "@/hooks/use-notifications";
import { NotificationItem } from "./notification-item";
import { InAppNotification } from "@/type/notification";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface NotificationBellProps {
  userProfileId?: string;
  role?: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

export function NotificationBell({
  role: propRole,
}: NotificationBellProps = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const {
    filteredNotifications,
    unreadCount,
    filter,
    setFilter,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    isLoading,
    role: contextRole,
  } = useNotifications();

  const activeRole = propRole || contextRole || "PRACTITIONER";
  const fullNotificationsUrl =
    activeRole === "CLIENT"
      ? "/portal/notifications"
      : activeRole === "ADMIN"
        ? "/admin/notifications"
        : "/dashboard/notifications";

  const handleSelectNotification = (notification: InAppNotification) => {
    if (!notification.is_read) {
      markAsRead(notification.id);
    }
    setOpen(false);
    if (notification.link) {
      router.push(notification.link);
    }
  };

  // Show top 10 items in the popover dropdown
  const displayedNotifications = filteredNotifications.slice(0, 10);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-full text-muted-foreground hover:text-foreground"
          aria-label="Open notifications"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground animate-in fade-in zoom-in-75">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 sm:w-96 p-0 shadow-lg border border-border"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-foreground">Notifications</h4>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {unreadCount} new
              </span>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAllAsRead()}
            disabled={unreadCount === 0}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
            title="Mark all notifications as read"
          >
            <CheckCheck className="size-3.5 mr-1" />
            Mark all read
          </Button>
        </div>

        {/* Tab Filters: All vs Unread */}
        <div className="px-3 pt-2 pb-1.5 border-b bg-muted/20">
          <div className="grid grid-cols-2 rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={cn(
                "rounded-md py-1 font-medium transition-colors",
                filter === "all"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={cn(
                "rounded-md py-1 font-medium transition-colors flex items-center justify-center gap-1.5",
                filter === "unread"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span className="size-1.5 rounded-full bg-primary" />
              )}
            </button>
          </div>
        </div>

        {/* Notification List Scroll Area */}
        <div className="max-h-[360px] overflow-y-auto divide-y divide-border/40 p-1">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-muted-foreground">
              <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
              Loading notifications...
            </div>
          ) : displayedNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground mb-2">
                <Bell className="size-5 opacity-60" />
              </div>
              <p className="text-xs font-medium text-foreground">
                {filter === "unread" ? "No unread notifications" : "No notifications yet"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {filter === "unread"
                  ? "You're all caught up with your updates."
                  : "System alerts and activity will show up here."}
              </p>
            </div>
          ) : (
            displayedNotifications.map((notif) => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                onSelect={handleSelectNotification}
                onMarkAsRead={markAsRead}
                onDelete={deleteNotification}
                compact
              />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-2 bg-muted/10">
          <Link
            href={fullNotificationsUrl}
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center rounded-md py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
