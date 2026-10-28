"use client";

import * as React from "react";
import {
  BarChart3,
  Bell,
  Bot,
  Command,
  LayoutDashboard,
  Receipt,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Profile } from "@/data-access/profile";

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
      title: "Invoices",
      url: "/admin/invoices",
      icon: Receipt,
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
              <Link href="/admin">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Command className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">PsycheSync</span>
                  <span className="truncate text-xs">Clinic Administrator</span>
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
        <React.Suspense fallback={<Skeleton className="h-12 w-full" />}>
          <NavUser user={user} />
        </React.Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
