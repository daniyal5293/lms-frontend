"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/src/lib/utils";
import type { Role } from "@/src/lib/types";

type SidebarProps = {
  userRole?: Role;
};

const navigationByRole: Record<Role, { label: string; href: string }[]> = {
  Admin: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Teachers", href: "/admin/teachers" },
    { label: "Students", href: "/admin/students" },
    { label: "Courses", href: "/admin/courses" },
    { label: "Sections", href: "/admin/sections" },
    { label: "Fee Management", href: "/admin/fees" },
    { label: "Departments", href: "/admin/departments" },
    { label: "Cohorts", href: "/admin/cohorts" },
    { label: "Campuses", href: "/admin/campuses" },
    { label: "Roles", href: "/admin/roles" },
    { label: "Email Setup", href: "/admin/email-settings" },
    { label: "Notifications", href: "/notifications" },
  ],
  Teacher: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Exams", href: "/teacher" },
    { label: "Attendance", href: "/teacher/attendance" },
    { label: "Students", href: "/teacher/students" },
    { label: "Notifications", href: "/notifications" },
  ],
  Student: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Student Area", href: "/student" },
    { label: "Notifications", href: "/notifications" },
  ],
  HOD: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "HOD Area", href: "/hod" },
    { label: "Fee Management", href: "/hod/fee-management" },
    { label: "Notifications", href: "/notifications" },
  ],
};

export function Sidebar({ userRole = "Student" }: SidebarProps) {
  const pathname = usePathname() ?? "";
  const items = (navigationByRole[userRole] ?? navigationByRole.Student).filter(
    (item, index, allItems) => allItems.findIndex((candidate) => candidate.href === item.href) === index,
  );

  return (
    <aside className="hidden sticky top-0 h-screen w-52 shrink-0 overflow-y-auto border-r border-black/10 theme-bg-page px-3 py-4 lg:flex lg:flex-col">
      <Link href="/dashboard" className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center">
          <Image src="/tcf-mark.png" alt="" width={24} height={19} priority />
        </span>
        <span>
          <span className="block text-[9px] uppercase tracking-wider theme-text-muted">The Citizens Foundation</span>
          <span className="block text-sm font-semibold leading-tight theme-text">TCF Campus</span>
        </span>
      </Link>

      <nav className="space-y-0.5">
        {items.map((item) => {
          const active = pathname === item.href || (!item.href.startsWith("/teacher") && !item.href.startsWith("/hod") && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={`${item.label}-${item.href}`}
              href={item.href}
              className={cn(
                "flex items-center rounded-md px-2.5 py-1.5 text-sm transition",
                active
                  ? "theme-bg-primary font-medium theme-text-on-primary"
                  : "theme-text-soft hover:bg-black/5 hover:theme-text",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-2.5 py-2">
        <p className="text-[10px] uppercase tracking-wider theme-text-muted">Role</p>
        <div className="text-sm font-medium theme-text">{userRole}</div>
      </div>
    </aside>
  );
}






