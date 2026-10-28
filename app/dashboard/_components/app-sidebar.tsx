"use client";

import * as React from "react";
import {
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ClipboardList,
  Command,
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

import { Profile } from "@/data-access/profile";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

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
        <Suspense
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
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
