"use client";

import * as React from "react";
import {
  BarChart3,
  Bell,
  Bot,
  Command,
  LayoutDashboard,
  Settings2,
  SquareTerminal,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { Profile } from "@/data-access/profile";
import { Skeleton } from "@/components/ui/skeleton";

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Practitioner",
      url: "/admin/practitioner",
      icon: SquareTerminal,
    },
    {
      title: "Clients",
      url: "/admin/client",
      icon: Users,
    },
    {
      title: "Manage Service",
      url: "/admin/service",
      icon: Bot,
    },
    {
      title: "Notifications",
      url: "/admin/notifications",
      icon: Bell,
    },
    {
      title: "Reports",
      url: "/admin/reports",
      icon: BarChart3,
    },
    {
      title: "Settings",
      url: "/admin/settings",
      icon: Settings2,
    },
  ],
};

export function AppSidebar({
  user,
  ...props
}: Readonly<
  { user: Promise<Profile> } & React.ComponentProps<typeof Sidebar>
>) {
  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="#">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Command className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">PsycheSync</span>
                  <span className="truncate text-xs">Admin</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <React.Suspense
          fallback={
            <div className="flex items-center gap-2 p-2">
              <Skeleton className="h-8 w-8 rounded-2xl bg-primary/20" />
              <div className="flex flex-1 flex-col gap-1">
                <Skeleton className="h-4 w-24 bg-primary/20" />
                <Skeleton className="h-3 w-32 bg-primary/20" />
              </div>
            </div>
          }
        >
          <NavUser user={user} />
        </React.Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
