"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { InAppNotification, NotificationType } from "@/type/notification";
import {
  markNotificationAsRead as mutateMarkAsRead,
  markAllNotificationsAsRead as mutateMarkAllAsRead,
  deleteNotification as mutateDeleteNotification,
  clearAllNotifications as mutateClearAllNotifications,
} from "@/data-mutate/notification";
import { toast } from "sonner";

interface NotificationContextValue {
  notifications: InAppNotification[];
  unreadCount: number;
  isLoading: boolean;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  clearAll: () => Promise<void>;
  refresh: () => Promise<void>;
  role: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

function resolveFallbackLink(
  notificationType: string,
  role: "CLIENT" | "PRACTITIONER" | "ADMIN",
  title?: string,
  message?: string,
): string | null {
  const isClient = role === "CLIENT";

  if (
    title?.includes("Joined Telehealth Session") ||
    message?.includes("consultation room")
  ) {
    const match = message?.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    );
    if (match) {
      return isClient
        ? `/portal/appointments/${match[0]}/call`
        : `/dashboard/appointment/${match[0]}/call`;
    }
  }

  switch (notificationType) {
    case "MESSAGE":
      return isClient ? "/portal/inbox" : "/dashboard/inbox";
    case "APPOINTMENT":
      return isClient ? "/portal/appointments" : "/dashboard/appointment";
    case "CASE":
      return isClient ? "/portal" : "/dashboard/cases";
    case "RESOURCE":
      return isClient ? "/portal/resources" : "/dashboard/resources";
    case "SYSTEM":
    case "GENERAL":
    default:
      return null;
  }
}

interface NotificationProviderProps {
  children: ReactNode;
  userProfileId: string;
  role?: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

export function NotificationProvider({
  children,
  userProfileId,
  role = "PRACTITIONER",
}: NotificationProviderProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Fetch initial notifications
  const loadNotifications = useCallback(async () => {
    if (!userProfileId) return;

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notification")
        .select("*")
        .eq("user_id", userProfileId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Failed to load notifications:", error);
        return;
      }

      if (data) {
        const mapped: InAppNotification[] = data.map((item) => ({
          id: Number(item.id),
          user_id: item.user_id,
          title: item.title,
          message: item.message,
          notification_type: item.notification_type as NotificationType,
          link:
            item.link && item.link.trim().length > 0
              ? item.link
              : resolveFallbackLink(item.notification_type, role, item.title, item.message),
          is_read: Boolean(item.is_read),
          read_at: item.read_at,
          created_at: item.created_at,
          updated_at: item.updated_at,
        }));

        setNotifications(mapped);
        setUnreadCount(mapped.filter((n) => !n.is_read).length);
      }
    } catch (err) {
      console.error("Error loading notifications:", err);
    } finally {
      setIsLoading(false);
    }
  }, [userProfileId, role]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Mark single notification as read
  const markAsRead = useCallback(async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    await mutateMarkAsRead(id);
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        is_read: true,
        read_at: new Date().toISOString(),
      })),
    );
    setUnreadCount(0);

    await mutateMarkAllAsRead();
  }, []);

  // Delete single notification
  const deleteNotification = useCallback(
    async (id: number) => {
      const target = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (target && !target.is_read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      await mutateDeleteNotification(id);
    },
    [notifications],
  );

  // Clear all notifications
  const clearAll = useCallback(async () => {
    setNotifications([]);
    setUnreadCount(0);
    await mutateClearAllNotifications();
  }, []);

  // Realtime subscription - single channel per provider
  useEffect(() => {
    if (!userProfileId) return;

    const supabase = createClient();
    // Unique channel identifier to prevent collision across hot reloads
    const uniqueId = Math.random().toString(36).substring(2, 9);
    const channelName = `notifs:${userProfileId}:${uniqueId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notification",
          filter: `user_id=eq.${userProfileId}`,
        },
        (payload) => {
          const raw = payload.new as Record<string, unknown>;
          const newNotif: InAppNotification = {
            id: Number(raw.id),
            user_id: String(raw.user_id),
            title: String(raw.title),
            message: String(raw.message),
            notification_type: (raw.notification_type as NotificationType) || "GENERAL",
            link:
              typeof raw.link === "string" && raw.link.trim().length > 0
                ? raw.link
                : resolveFallbackLink(
                    String(raw.notification_type),
                    role,
                    String(raw.title),
                    String(raw.message),
                  ),
            is_read: Boolean(raw.is_read),
            read_at: (raw.read_at as string | null) || null,
            created_at: String(raw.created_at),
            updated_at: String(raw.updated_at),
          };

          setNotifications((prev) => {
            if (prev.some((n) => n.id === newNotif.id)) return prev;
            return [newNotif, ...prev];
          });

          if (!newNotif.is_read) {
            setUnreadCount((prev) => prev + 1);
          }

          // Transient Sonner toast with View CTA
          toast(newNotif.title, {
            description: newNotif.message,
            action: newNotif.link
              ? {
                  label: "View",
                  onClick: () => {
                    if (newNotif.link) {
                      router.push(newNotif.link);
                    }
                    markAsRead(newNotif.id);
                  },
                }
              : undefined,
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notification",
          filter: `user_id=eq.${userProfileId}`,
        },
        (payload) => {
          const raw = payload.new as Record<string, unknown>;
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === Number(raw.id)
                ? {
                    ...n,
                    is_read: Boolean(raw.is_read),
                    read_at: (raw.read_at as string | null) || null,
                    title: String(raw.title),
                    message: String(raw.message),
                    link:
                      typeof raw.link === "string" && raw.link.trim().length > 0
                        ? raw.link
                        : n.link,
                  }
                : n,
            ),
          );

          setNotifications((currentList) => {
            setUnreadCount(currentList.filter((n) => !n.is_read).length);
            return currentList;
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notification",
          filter: `user_id=eq.${userProfileId}`,
        },
        (payload) => {
          const old = payload.old as Record<string, unknown>;
          const deletedId = Number(old.id);
          setNotifications((prev) => {
            const next = prev.filter((n) => n.id !== deletedId);
            setUnreadCount(next.filter((n) => !n.is_read).length);
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userProfileId, role, router, markAsRead]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAll,
      refresh: loadNotifications,
      role,
    }),
    [
      notifications,
      unreadCount,
      isLoading,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAll,
      loadNotifications,
      role,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotificationContext must be used within a NotificationProvider",
    );
  }
  return context;
}
