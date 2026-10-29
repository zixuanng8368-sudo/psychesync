"use client";

import * as React from "react";
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ClipboardList,
  Command,
  Receipt,
  Settings2,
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
      title: "Appointment",
      url: "/dashboard/appointment",
      icon: Calendar,
    },
    {
      title: "Client",
      url: "/dashboard/client",
      icon: Users,
    },
    {
      title: "Assessments",
      url: "/dashboard/assessments",
      icon: ClipboardList,
    },
    {
      title: "Invoices",
      url: "/dashboard/invoices",
      icon: Receipt,
    },
    {
      title: "Reports",
      url: "/dashboard/reports",
      icon: BarChart3,
    },
    {
      title: "Inbox",
      url: "/dashboard/inbox",
      icon: Bot,
    },
    {
      title: "Notifications",
      url: "/dashboard/notifications",
      icon: Bell,
    },
    {
      title: "Resource Library",
      url: "/dashboard/resources",
      icon: BookOpen,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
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
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Command className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">PsycheSync</span>
                  <span className="truncate text-xs">Practitioner</span>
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
