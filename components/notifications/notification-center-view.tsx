"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Filter,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNotifications } from "@/hooks/use-notifications";
import { NotificationItem } from "./notification-item";
import { InAppNotification, NotificationType } from "@/type/notification";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle } from "lucide-react";

interface NotificationCenterViewProps {
  userProfileId?: string;
  role?: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

const NOTIFICATION_TYPES: { label: string; value: NotificationType | "ALL" }[] = [
  { label: "All Types", value: "ALL" },
  { label: "Messages", value: NotificationType.MESSAGE },
  { label: "Appointments", value: NotificationType.APPOINTMENT },
  { label: "Assessments", value: NotificationType.ASSESSMENT },
  { label: "Cases", value: NotificationType.CASE },
  { label: "Resources", value: NotificationType.RESOURCE },
  { label: "Billing", value: NotificationType.BILLING },
  { label: "System", value: NotificationType.SYSTEM },
  { label: "General", value: NotificationType.GENERAL },
];

export function NotificationCenterView({}: NotificationCenterViewProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Parse state from URL searchParams
  const urlSearch = searchParams.get("search") || "";
  const urlStatus = (searchParams.get("status") as "all" | "unread") || "all";
  const urlType = (searchParams.get("type") as NotificationType | "ALL") || "ALL";

  // Local state for immediate typing responsiveness with render-time sync
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchQuery(urlSearch);
  }

  const [showClearDialog, setShowClearDialog] = useState(false);

  const {
    notifications,
    unreadCount,
    totalCount,
    hasMore,
    isLoadingMore,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    isLoading,
  } = useNotifications();

  // Helper to update URL search parameters
  const updateUrl = useCallback(
    (paramsToUpdate: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(paramsToUpdate)) {
        if (!val || val === "all" || val === "ALL") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      const queryString = params.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  // Debounce search typing sync to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlSearch) {
        updateUrl({ search: searchQuery.trim() ? searchQuery.trim() : null });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlSearch, updateUrl]);

  const handleSelectNotification = (notification: InAppNotification) => {
    if (!notification.is_read) {
      markAsRead(notification.id);
    }
    if (notification.link) {
      router.push(notification.link);
    }
  };

  // Filter list by read status, type, and search query
  const filteredList = useMemo(() => {
    return notifications.filter((notif) => {
      // Filter by status (read / unread)
      if (urlStatus === "unread" && notif.is_read) {
        return false;
      }

      // Filter by type
      if (urlType !== "ALL" && notif.notification_type !== urlType) {
        return false;
      }

      // Filter by search query (instant responsive query)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = notif.title.toLowerCase().includes(query);
        const matchesMessage = notif.message.toLowerCase().includes(query);
        return matchesTitle || matchesMessage;
      }

      return true;
    });
  }, [notifications, urlStatus, urlType, searchQuery]);

  return (
    <main className="w-full flex flex-col p-6 gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notification Center
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Stay updated with your appointments, inbox messages, and case activities.
          </p>
        </div>

        {/* Global Bulk Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllAsRead()}
            disabled={unreadCount === 0}
            className="text-xs"
          >
            <CheckCheck className="size-4 mr-1.5" />
            Mark all as read
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowClearDialog(true)}
            disabled={notifications.length === 0}
            className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4 mr-1.5" />
            Clear all
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-8 text-xs h-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                updateUrl({ search: null });
              }}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Segmented Controls for Read/Unread */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              onClick={() => updateUrl({ status: "all" })}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors",
                urlStatus === "all"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              All ({totalCount > notifications.length ? totalCount : notifications.length})
            </button>
            <button
              type="button"
              onClick={() => updateUrl({ status: "unread" })}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors flex items-center gap-1.5",
                urlStatus === "unread"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 py-0.2 text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Notification Type Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <Filter className="size-3.5 text-muted-foreground mr-1 shrink-0" />
        {NOTIFICATION_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            onClick={() => updateUrl({ type: type.value })}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0",
              urlType === type.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80",
            )}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Notification Cards Container */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-sm text-muted-foreground">
            <span className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-3" />
            Loading your notifications...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
              <Bell className="size-6 opacity-50" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              {searchQuery || urlType !== "ALL" || urlStatus === "unread"
                ? "No matching notifications"
                : "No notifications found"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              {searchQuery || urlType !== "ALL" || urlStatus === "unread"
                ? "Try adjusting your search query or switching filters to view other alerts."
                : "You don't have any notifications at the moment. When important actions happen, you'll see them here."}
            </p>
            {(searchQuery || urlType !== "ALL" || urlStatus !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  updateUrl({ search: null, type: null, status: null });
                }}
                className="mt-4 text-xs text-primary"
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {filteredList.map((notif) => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                onSelect={handleSelectNotification}
                onMarkAsRead={markAsRead}
                onDelete={deleteNotification}
              />
            ))}
          </div>
        )}
      </div>

      {/* Load More Button */}
      {!isLoading && hasMore && (
        <div className="flex justify-center pt-1 pb-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadMore()}
            disabled={isLoadingMore}
            className="text-xs px-6 gap-2"
          >
            {isLoadingMore ? (
              <>
                <span className="size-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span>Loading older notifications...</span>
              </>
            ) : (
              <span>
                Load more notifications
                {totalCount > 0 ? ` (${notifications.length} of ${totalCount})` : ""}
              </span>
            )}
          </Button>
        </div>
      )}
    
      {/* Clear All Notifications Confirmation Dialog */}
      <Dialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span>Clear All Notifications</span>
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to permanently clear all notifications? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowClearDialog(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setShowClearDialog(false);
                clearAll();
              }}
            >
              Clear All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
