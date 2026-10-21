import { NavItem } from "@/components/sidebar/nav-main";
import {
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