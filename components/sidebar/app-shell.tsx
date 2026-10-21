"use client"
import type { ReactNode } from "react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";
import type { NavItem } from "./nav-main";

type AppShellProps = {
  children: ReactNode;
  navItems: NavItem[];
  user: {
    name: string;
    email: string;
    avatar: string;
  };
};

export function AppShell({
  children,
  navItems,
  user,
}: Readonly<AppShellProps>) {
  return (
    <SidebarProvider>
      <AppSidebar
        navItems={navItems}
        user={user}
      />

      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}