import { apiFetch } from "@/src/lib/api/client";
import type { NavItem } from "@/src/components/layout/navigation";

export const BUILT_IN_ROLES = ["Admin", "HOD", "Teacher", "Student"] as const;

export type ScreenPermission = {
  screen: string;
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

export const SCREEN_CATALOG: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Teachers", href: "/admin/teachers", icon: "teachers" },
  { label: "Students", href: "/admin/students", icon: "students" },
  { label: "Courses", href: "/admin/courses", icon: "courses" },
  { label: "Sections", href: "/admin/sections", icon: "sections" },
  { label: "Fee Management", href: "/admin/fees", icon: "fees" },
  { label: "Departments", href: "/admin/departments", icon: "departments" },
  { label: "Cohorts", href: "/admin/cohorts", icon: "cohorts" },
  { label: "Campuses", href: "/admin/campuses", icon: "campuses" },
  { label: "Roles", href: "/admin/roles", icon: "roles" },
  { label: "User Management", href: "/admin/users", icon: "roles" },
  { label: "Alumni", href: "/admin/alumni", icon: "students" },
  { label: "Email Setup", href: "/admin/email-settings", icon: "email" },
  { label: "Notifications", href: "/notifications", icon: "notifications" },
  { label: "Exams", href: "/teacher", icon: "exams" },
  { label: "Attendance", href: "/teacher/attendance", icon: "attendance" },
  { label: "Teacher Mapping", href: "/hod", icon: "hod" },
  { label: "Exam types", href: "/hod/exam-types", icon: "exams" },
  { label: "Alumni", href: "/hod/alumni", icon: "students" },
];

let cached: Promise<ScreenPermission[]> | null = null;

export function myPermissions() {
  cached ??= apiFetch<ScreenPermission[]>("/api/roles/me").catch((error) => {
    cached = null;
    throw error;
  });
  return cached;
}

export function screenForPath(pathname: string) {
  return [...SCREEN_CATALOG]
    .sort((left, right) => right.href.length - left.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

export function isCustomRole(roles: string[] | undefined) {
  return Boolean(roles?.length) && roles!.every((role) => !BUILT_IN_ROLES.includes(role as (typeof BUILT_IN_ROLES)[number]));
}
