"use client";

import * as React from "react";
import {
  Bell,
  BookOpen,
  Bot,
  ClipboardList,
  Command,
  Receipt,
  Settings2,
  SquareTerminal,
  Star,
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
      title: "Feedback",
      url: "/portal/feedback",
      icon: Star,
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
      title: "Invoices",
      url: "/portal/invoices",
      icon: Receipt,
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
        <React.Suspense fallback={<Skeleton className="h-12 w-full" />}>
          <NavUser user={user} />
        </React.Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
