"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { logoutUser } from "@/src/lib/api/auth.api";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { NotificationBell } from "@/src/components/layout/NotificationBell";
import { isNavActive, secondaryNavFor } from "@/src/components/layout/navigation";
import { cn, getInitials } from "@/src/lib/utils";
import type { Role } from "@/src/lib/types";

export function Header() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { user, logout } = useAuth();
  const { notify } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);

  const role = (user?.Roles?.[0] ?? "Student") as Role;
  const more = [...secondaryNavFor(role), { label: "Change password", href: "/account/change-password", icon: "roles" as const }];

  const handleLogout = async () => {
    try {
      await logoutUser();
      logout();
      notify("success", "Signed out", "You have been signed out successfully.");
      router.push("/login");
    } catch {
      logout();
      router.push("/login");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white">
      <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex items-center gap-2 lg:hidden">
          {more.length > 0 ? (
            <button type="button" onClick={() => setMenuOpen((current) => !current)} className="px-1 py-1 text-sm theme-text" aria-expanded={menuOpen}>
              More
            </button>
          ) : null}
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold theme-text">
            <Image src="/tcf-mark.png" alt="" width={22} height={17} />
            TCF Campus
          </Link>
        </div>

        <p className="hidden truncate text-sm theme-text-muted lg:block">{pathname}</p>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NotificationBell />
          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full theme-bg-primary text-[10px] font-semibold theme-text-on-primary">
              {getInitials(user?.FullName ?? user?.Email ?? "U")}
            </span>
            <span className="hidden text-left md:block">
              <span className="block text-xs font-medium leading-tight theme-text">{user?.FullName ?? "User"}</span>
              <span className="block text-[10px] leading-tight theme-text-muted">{user?.Roles?.[0] ?? "User"}</span>
            </span>
          </div>
          <Link href="/account/change-password" className="hidden px-2 py-1 text-sm theme-text-soft hover:theme-text lg:block">
            Change password
          </Link>
          <button type="button" onClick={handleLogout} className="px-2 py-1 text-sm theme-text-soft hover:theme-text">
            Logout
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav className="border-t border-[var(--border)] px-3 py-2 lg:hidden">
          {more.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cn("block px-1 py-2 text-sm", isNavActive(pathname, item.href) ? "theme-text-secondary" : "theme-text-soft")}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
