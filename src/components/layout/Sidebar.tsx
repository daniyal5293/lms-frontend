"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActive, NavIcon } from "@/src/components/layout/navigation";
import { useScreenAccess } from "@/src/components/layout/ScreenAccess";
import { cn } from "@/src/lib/utils";
import { useAuth } from "@/src/components/providers/AuthProvider";

export function Sidebar() {
  const pathname = usePathname() ?? "";
  const { user } = useAuth();
  const { items } = useScreenAccess();
  const userRole = user?.Roles?.[0] ?? "Student";

  return (
    <aside className="hidden sticky top-0 h-screen w-56 shrink-0 overflow-y-auto border-r border-[var(--border)] bg-white px-3 py-4 lg:flex lg:flex-col">
      <Link href="/dashboard" className="mb-5 flex items-center gap-2 px-2">
        <Image src="/tcf-mark.png" alt="" width={24} height={19} priority />
        <span>
          <span className="block text-[10px] uppercase tracking-wider theme-text-muted">The Citizens Foundation</span>
          <span className="block text-sm font-semibold leading-tight theme-text">TCF Campus</span>
        </span>
      </Link>

      <nav className="space-y-0.5">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <Link
              key={`${item.label}-${item.href}`}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition",
                active ? "theme-bg-primary-soft font-medium theme-text-secondary" : "theme-text-soft hover:bg-black/[0.03] hover:theme-text",
              )}
            >
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[var(--border)] px-2.5 py-3">
        <p className="text-[10px] uppercase tracking-wider theme-text-muted">Role</p>
        <div className="text-sm font-medium theme-text">{userRole}</div>
      </div>
    </aside>
  );
}
