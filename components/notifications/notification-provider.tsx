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
  totalCount: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => Promise<void>;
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
    case NotificationType.MESSAGE:
      return isClient ? "/portal/inbox" : "/dashboard/inbox";
    case NotificationType.APPOINTMENT:
      return isClient ? "/portal/appointments" : "/dashboard/appointment";
    case NotificationType.ASSESSMENT:
      return isClient ? "/portal/assessments" : "/dashboard/assessments";
    case NotificationType.CASE:
      return isClient ? "/portal" : "/dashboard/client";
    case NotificationType.RESOURCE:
      return isClient ? "/portal/resources" : "/dashboard/resources";
    case NotificationType.BILLING:
      return isClient ? "/portal/profile" : "/dashboard/client";
    case NotificationType.SYSTEM:
    case NotificationType.GENERAL:
    default:
      return null;
  }
}

interface NotificationProviderProps {
  children: ReactNode;
  userProfileId: string;
  role?: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

const PAGE_SIZE = 20;

export function NotificationProvider({
  children,
  userProfileId,
  role = "PRACTITIONER",
}: NotificationProviderProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);

  // Fetch initial notifications with pagination window
  const loadNotifications = useCallback(async () => {
    if (!userProfileId) return;

    try {
      const supabase = createClient();
      const [
        { data, error },
        { count: unreadCountRes, error: unreadCountErr },
        { count: totalCountRes, error: totalCountErr },
      ] = await Promise.all([
        supabase
          .from("notification")
          .select("*")
          .eq("user_id", userProfileId)
          .order("created_at", { ascending: false })
          .range(0, PAGE_SIZE - 1),
        supabase
          .from("notification")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userProfileId)
          .eq("is_read", false),
        supabase
          .from("notification")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userProfileId),
      ]);

      if (error) {
        console.error("Failed to load notifications:", error);
        return;
      }

      if (unreadCountErr) {
        console.warn("Failed to fetch exact unread count:", unreadCountErr.message);
      }

      if (totalCountErr) {
        console.warn("Failed to fetch exact total count:", totalCountErr.message);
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
        setUnreadCount(
          typeof unreadCountRes === "number"
            ? unreadCountRes
            : mapped.filter((n) => !n.is_read).length,
        );

        const total = typeof totalCountRes === "number" ? totalCountRes : mapped.length;
        setTotalCount(total);
        setHasMore(data.length === PAGE_SIZE && total > data.length);
      }
    } catch (err) {
      console.error("Error loading notifications:", err);
    } finally {
      setIsLoading(false);
    }
  }, [userProfileId, role]);

  // Load more notifications (offset pagination)
  const loadMore = useCallback(async () => {
    if (!userProfileId || isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    try {
      const supabase = createClient();
      const currentOffset = notifications.length;
      const { data, error } = await supabase
        .from("notification")
        .select("*")
        .eq("user_id", userProfileId)
        .order("created_at", { ascending: false })
        .range(currentOffset, currentOffset + PAGE_SIZE - 1);

      if (error) {
        console.error("Failed to load more notifications:", error);
        toast.error("Failed to load more notifications.");
        return;
      }

      if (data && data.length > 0) {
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

        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const fresh = mapped.filter((n) => !existingIds.has(n.id));
          return [...prev, ...fresh];
        });

        if (data.length < PAGE_SIZE) {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error("Error loading more notifications:", err);
      toast.error("Failed to load more notifications.");
    } finally {
      setIsLoadingMore(false);
    }
  }, [userProfileId, isLoadingMore, hasMore, notifications.length, role]);

  useEffect(() => {
    let ignore = false;
    const fetchInitial = async () => {
      await loadNotifications();
    };
    if (!ignore) {
      void fetchInitial();
    }
    return () => {
      ignore = true;
    };
  }, [loadNotifications]);

  // Mark single notification as read
  const markAsRead = useCallback(
    async (id: number) => {
      const target = notifications.find((n) => n.id === id);
      if (!target || target.is_read) return;

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      const res = await mutateMarkAsRead(id, userProfileId);
      if (!res.success) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, is_read: false, read_at: null } : n,
          ),
        );
        setUnreadCount((prev) => prev + 1);
        toast.error(res.error || "Failed to update notification.");
      }
    },
    [notifications, userProfileId],
  );

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    const previousNotifications = notifications;
    const previousUnread = unreadCount;

    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        is_read: true,
        read_at: new Date().toISOString(),
      })),
    );
    setUnreadCount(0);

    const res = await mutateMarkAllAsRead(userProfileId);
    if (!res.success) {
      setNotifications(previousNotifications);
      setUnreadCount(previousUnread);
      toast.error(res.error || "Failed to mark all as read.");
    }
  }, [notifications, unreadCount, userProfileId]);

  // Delete single notification with optimistic update and rollback
  const deleteNotification = useCallback(
    async (id: number) => {
      const target = notifications.find((n) => n.id === id);
      if (!target) return;

      // Optimistic delete
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (!target.is_read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      setTotalCount((prev) => Math.max(0, prev - 1));

      const res = await mutateDeleteNotification(id, userProfileId);
      if (!res.success) {
        // Rollback state if server/DB delete failed
        setNotifications((prev) => {
          if (prev.some((n) => n.id === id)) return prev;
          return [...prev, target].sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          );
        });
        if (!target.is_read) {
          setUnreadCount((prev) => prev + 1);
        }
        setTotalCount((prev) => prev + 1);
        toast.error(res.error || "Failed to delete notification.");
      }
    },
    [notifications, userProfileId],
  );

  // Clear all notifications with optimistic update and rollback
  const clearAll = useCallback(async () => {
    const previousNotifications = notifications;
    const previousUnread = unreadCount;
    const previousTotal = totalCount;

    setNotifications([]);
    setUnreadCount(0);
    setTotalCount(0);
    setHasMore(false);

    const res = await mutateClearAllNotifications(userProfileId);
    if (!res.success) {
      setNotifications(previousNotifications);
      setUnreadCount(previousUnread);
      setTotalCount(previousTotal);
      setHasMore(previousTotal > previousNotifications.length);
      toast.error(res.error || "Failed to clear notifications.");
    }
  }, [notifications, unreadCount, totalCount, userProfileId]);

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
            notification_type: (raw.notification_type as NotificationType) || NotificationType.GENERAL,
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
          setTotalCount((prev) => prev + 1);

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
          setNotifications((prev) => {
            const next = prev.map((n) =>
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
            );
            setUnreadCount(next.filter((n) => !n.is_read).length);
            return next;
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
          setTotalCount((prev) => Math.max(0, prev - 1));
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
      totalCount,
      isLoading,
      isLoadingMore,
      hasMore,
      loadMore,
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
      totalCount,
      isLoading,
      isLoadingMore,
      hasMore,
      loadMore,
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
