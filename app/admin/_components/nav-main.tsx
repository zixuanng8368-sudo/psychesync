"use client";

import { type LucideIcon } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNotifications } from "@/hooks/use-notifications";

export function NavMain({
  items,
}: Readonly<{
  items: {
    title: string;
    url: string;
    icon: LucideIcon;
  }[];
}>) {
  const pathname = usePathname();
  const { unreadCount } = useNotifications();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const isActive =
            pathname === item.url ||
            (item.url !== "/admin/dashboard" && pathname.startsWith(item.url));
          const isNotification = item.url.includes("notifications");

          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                tooltip={item.title}
                className={isActive ? "bg-primary/10 hover:bg-primary/10 font-medium text-primary" : ""}
              >
                <Link href={item.url} className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2 min-w-0">
                    <item.icon className="size-4 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </div>
                  {isNotification && unreadCount > 0 && (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground leading-none shrink-0">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
