"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { BUILT_IN_ROLES, isCustomRole, myPermissions, SCREEN_CATALOG, screenForPath } from "@/src/lib/screenAccess";
import { isStudentOnly } from "@/src/lib/utils";
import type { Role } from "@/src/lib/types";

const studentWebPaths = ["/dashboard", "/student", "/notifications"];

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: Role[];
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { accessToken, isReady, user } = useAuth();
  const studentOnly = isStudentOnly(user);
  const studentBlocked =
    studentOnly && studentWebPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const custom = isCustomRole(user?.Roles);
  const builtInAllowed = !allowedRoles || Boolean(user?.Roles.some((role) => allowedRoles.includes(role as Role) && BUILT_IN_ROLES.includes(role as (typeof BUILT_IN_ROLES)[number])));
  const [customAllowed, setCustomAllowed] = useState<boolean | null>(builtInAllowed ? true : null);

  useEffect(() => {
    if (!isReady) return;

    if (!accessToken || !user) {
      router.replace("/login");
      return;
    }

    if (studentBlocked) {
      router.replace("/apk");
      return;
    }

    if (builtInAllowed) {
      setCustomAllowed(true);
      return;
    }

    if (!custom) {
      router.replace(studentOnly ? "/apk" : "/dashboard");
      setCustomAllowed(false);
      return;
    }

    let cancelled = false;
    myPermissions()
      .then((rows) => {
        if (cancelled) return;
        const screen = screenForPath(pathname)?.label;
        const allowed = Boolean(screen && rows.some((row) => row.screen === screen && row.canRead));
        setCustomAllowed(allowed);
        if (!allowed) {
          const next = SCREEN_CATALOG.find((item) => rows.some((row) => row.screen === item.label && row.canRead));
          router.replace(next?.href ?? "/dashboard");
        }
      })
      .catch(() => {
        if (!cancelled) router.replace("/dashboard");
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, builtInAllowed, custom, isReady, pathname, router, studentBlocked, studentOnly, user]);

  if (!isReady || !accessToken || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center theme-bg-page theme-text-muted">
        Checking access...
      </div>
    );
  }

  if (studentBlocked || customAllowed === false || (custom && customAllowed === null) || (!custom && allowedRoles && !user.Roles.some((role) => allowedRoles.includes(role)))) {
    return (
      <div className="flex min-h-screen items-center justify-center theme-bg-page theme-text-muted">
        Redirecting...
      </div>
    );
  }

  return <>{children}</>;
}






