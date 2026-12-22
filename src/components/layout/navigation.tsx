import type { Role } from "@/src/lib/types";

export type NavItem = { label: string; href: string; icon: NavIconName };

export type NavIconName =
  | "dashboard"
  | "teachers"
  | "students"
  | "courses"
  | "sections"
  | "fees"
  | "departments"
  | "cohorts"
  | "campuses"
  | "roles"
  | "email"
  | "notifications"
  | "exams"
  | "attendance"
  | "hod";

export const navigationByRole: Record<Role, NavItem[]> = {
  Admin: [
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
  ],
  Teacher: [
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "Exams", href: "/teacher", icon: "exams" },
    { label: "Attendance", href: "/teacher/attendance", icon: "attendance" },
    { label: "Students", href: "/teacher/students", icon: "students" },
    { label: "Notifications", href: "/notifications", icon: "notifications" },
  ],
  Student: [
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "Student Area", href: "/student", icon: "students" },
    { label: "Notifications", href: "/notifications", icon: "notifications" },
  ],
  HOD: [
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "Teacher Mapping", href: "/hod", icon: "hod" },
    { label: "Exam types", href: "/hod/exam-types", icon: "exams" },
    { label: "Alumni", href: "/hod/alumni", icon: "students" },
    { label: "Fee Management", href: "/hod/fee-management", icon: "fees" },
    { label: "Notifications", href: "/notifications", icon: "notifications" },
  ],
};

const primaryHrefs: Record<Role, string[]> = {
  Admin: ["/dashboard", "/admin/students", "/admin/teachers", "/notifications"],
  Teacher: ["/dashboard", "/teacher", "/teacher/attendance", "/notifications"],
  Student: ["/dashboard", "/student", "/notifications"],
  HOD: ["/dashboard", "/hod", "/hod/fee-management", "/notifications"],
};

export function navItemsFor(role: Role) {
  const items = navigationByRole[role] ?? navigationByRole.Student;
  return items.filter((item, index, all) => all.findIndex((candidate) => candidate.href === item.href) === index);
}

export function primaryNavFor(role: Role) {
  const allowed = new Set(primaryHrefs[role] ?? primaryHrefs.Student);
  return navItemsFor(role).filter((item) => allowed.has(item.href));
}

export function secondaryNavFor(role: Role) {
  const allowed = new Set(primaryHrefs[role] ?? primaryHrefs.Student);
  return navItemsFor(role).filter((item) => !allowed.has(item.href));
}

export function isNavActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/teacher" || href === "/hod" || href === "/dashboard") return false;
  return pathname.startsWith(`${href}/`);
}

export function NavIcon({ name }: { name: NavIconName }) {
  const paths: Record<NavIconName, string> = {
    dashboard: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    teachers: "M12 12a3.5 3.5 0 1 0-3.5-3.5A3.5 3.5 0 0 0 12 12zm-7 8v-1.2A4.8 4.8 0 0 1 9.8 14h4.4A4.8 4.8 0 0 1 19 18.8V20",
    students: "M8 11a2.5 2.5 0 1 0-2.5-2.5A2.5 2.5 0 0 0 8 11zm8 0a2.5 2.5 0 1 0-2.5-2.5A2.5 2.5 0 0 0 16 11zM3.5 19v-1a3.5 3.5 0 0 1 3.5-3.5h2A3.5 3.5 0 0 1 12.5 18M11.5 19v-1a3.5 3.5 0 0 1 3.5-3.5h2A3.5 3.5 0 0 1 20.5 18",
    courses: "M4 6.5 12 3l8 3.5L12 10zM4 6.5V17l8 3.5L20 17V6.5",
    sections: "M4 7h16M4 12h16M4 17h10",
    fees: "M6 4h12v16H6zM9 8h6M9 12h6M9 16h3",
    departments: "M4 20V8l8-4 8 4v12M9 20v-5h6v5",
    cohorts: "M5 5h14v14H5zM5 9h14M9 5v4",
    campuses: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 10.5a1.5 1.5 0 1 0-1.5-1.5 1.5 1.5 0 0 0 1.5 1.5z",
    roles: "M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z",
    email: "M4 6h16v12H4zM4 7l8 6 8-6",
    notifications: "M6 16h12l-1.2-2.2A6 6 0 0 1 16 9.2V8a4 4 0 0 0-8 0v1.2a6 6 0 0 1-.8 4.6zM10 18a2 2 0 0 0 4 0",
    exams: "M8 3h8v4H8zM6 7h12v14H6zM9 12h6M9 16h4",
    attendance: "M5 12.5 9.2 17 19 7",
    hod: "M4 8h16v11H4zM8 8V6a4 4 0 0 1 8 0v2M12 13v3",
  };

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d={paths[name]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
