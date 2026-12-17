"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActive, NavIcon } from "@/src/components/layout/navigation";
import { useScreenAccess } from "@/src/components/layout/ScreenAccess";
import { cn } from "@/src/lib/utils";

export function BottomNav() {
  const pathname = usePathname() ?? "";
  const { primaryItems: items } = useScreenAccess();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-1 py-2 text-[10px]",
                  active ? "theme-text-secondary" : "theme-text-muted",
                )}
              >
                <NavIcon name={item.icon} />
                <span className="truncate">{item.label.replace(" Management", "")}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
