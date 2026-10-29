import { NavItem } from "@/components/sidebar/nav-main";
import {
  BarChart3,
  BookOpen,
  Bot,
  Settings2,
  SquareTerminal,
} from "lucide-react";

export const dashboardNavItems: NavItem[] = [
  {
    title: "Appointment",
    url: "#",
    icon: SquareTerminal,
  },
  {
    title: "Chat",
    url: "#",
    icon: Bot,
  },
  {
    title: "Reports",
    url: "/dashboard/reports",
    icon: BarChart3,
  },
  {
    title: "Resource Library",
    url: "/dashboard/resources",
    icon: BookOpen,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings2,
  },
];
