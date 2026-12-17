"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { navItemsFor, primaryNavFor, type NavItem } from "@/src/components/layout/navigation";
import { isCustomRole, myPermissions, SCREEN_CATALOG, screenForPath, type ScreenPermission } from "@/src/lib/screenAccess";
import type { Role } from "@/src/lib/types";

type Access = {
  custom: boolean;
  ready: boolean;
  items: NavItem[];
  primaryItems: NavItem[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

const openAccess: Access = { custom: false, ready: true, items: [], primaryItems: [], canCreate: true, canUpdate: true, canDelete: true };
const ScreenAccessContext = createContext<Access>(openAccess);

export function ScreenAccessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname() ?? "";
  const role = (user?.Roles?.[0] ?? "Student") as Role;
  const custom = isCustomRole(user?.Roles);
  const [rows, setRows] = useState<ScreenPermission[] | null>(null);

  useEffect(() => {
    if (!custom) return;
    myPermissions().then(setRows).catch(() => setRows([]));
  }, [custom]);

  const value = useMemo<Access>(() => {
    if (!custom) {
      return { custom: false, ready: true, items: navItemsFor(role), primaryItems: primaryNavFor(role), canCreate: true, canUpdate: true, canDelete: true };
    }
    const readable = new Set((rows ?? []).filter((row) => row.canRead).map((row) => row.screen));
    const items = SCREEN_CATALOG.filter((item) => readable.has(item.label));
    const screen = screenForPath(pathname)?.label;
    const row = rows?.find((item) => item.screen === screen);
    return {
      custom: true,
      ready: rows !== null,
      items,
      primaryItems: items.slice(0, 4),
      canCreate: Boolean(row?.canCreate),
      canUpdate: Boolean(row?.canUpdate),
      canDelete: Boolean(row?.canDelete),
    };
  }, [custom, pathname, role, rows]);

  return <ScreenAccessContext.Provider value={value}>{children}</ScreenAccessContext.Provider>;
}

export function useScreenAccess() {
  return useContext(ScreenAccessContext);
}

export function AccessGate({ action, children }: { action: "create" | "update" | "delete"; children: ReactNode }) {
  const access = useScreenAccess();
  const allowed = action === "create" ? access.canCreate : action === "update" ? access.canUpdate : access.canDelete;
  if (!allowed) return null;
  return <>{children}</>;
}
