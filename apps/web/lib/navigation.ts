import {
  BellRing,
  Bell,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Send,
  Settings2,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, description: "Your campus at a glance" },
  { href: "/attendance", label: "Attendance", icon: TrendingUp, description: "Subject-wise progress" },
  { href: "/notices", label: "Notices", icon: BellRing, description: "Announcements" },
  { href: "/assignments", label: "Assignments", icon: ClipboardList, description: "Work and deadlines" },
  { href: "/timetable", label: "Timetable", icon: CalendarDays, description: "Classes and exams" },
  { href: "/documents", label: "Documents", icon: FileText, description: "PDF optimization" },
  { href: "/submissions", label: "Submissions", icon: Send, description: "Preparation workflow" },
  { href: "/notifications", label: "Alerts", icon: Bell, description: "Reminders and preferences" },
  { href: "/settings", label: "Settings", icon: Settings2, description: "Connection and theme" },
];
