"use client";

import * as React from "react";
import {
  Bell,
  BookOpen,
  Bot,
  ClipboardList,
  Command,
  Settings2,
  SquareTerminal,
  User,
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
  user: {
    name: "Client",
    email: "client@example.com",
    avatar: "/my_avatar.png",
  },
  navMain: [
    {
      title: "Appointment",
      url: "/portal/appointments",
      icon: SquareTerminal,
    },
    {
      title: "Assessments",
      url: "/portal/assessments",
      icon: ClipboardList,
    },
    {
      title: "Inbox",
      url: "/portal/inbox",
      icon: Bot,
    },
    {
      title: "Notifications",
      url: "/portal/notifications",
      icon: Bell,
    },
    {
      title: "Resource Library",
      url: "/portal/resources",
      icon: BookOpen,
    },
    {
      title: "Profile",
      url: "/portal/profile",
      icon: User,
    },
    {
      title: "Settings",
      url: "/portal/settings",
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
              <Link href="/portal">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Command className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">PsycheSync</span>
                  <span className="truncate text-xs">Client Portal</span>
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
