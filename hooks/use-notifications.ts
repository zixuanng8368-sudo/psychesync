"use client";

import { useState, useMemo } from "react";
import { useNotificationContext } from "@/components/notifications/notification-provider";
import { NotificationFilter } from "@/type/notification";

export function useNotifications() {
  const context = useNotificationContext();
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return context.notifications.filter((n) => !n.is_read);
    }
    return context.notifications;
  }, [context.notifications, filter]);

  return {
    ...context,
    filter,
    setFilter,
    filteredNotifications,
  };
}
