"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/src/components/providers/AuthProvider";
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

    if (allowedRoles && !user.Roles.some((role) => allowedRoles.includes(role))) {
      router.replace(studentOnly ? "/apk" : "/dashboard");
    }
  }, [accessToken, allowedRoles, isReady, router, studentBlocked, studentOnly, user]);

  if (!isReady || !accessToken || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center theme-bg-page theme-text-muted">
        Checking access...
      </div>
    );
  }

  if (studentBlocked || (allowedRoles && !user.Roles.some((role) => allowedRoles.includes(role)))) {
    return (
      <div className="flex min-h-screen items-center justify-center theme-bg-page theme-text-muted">
        Redirecting...
      </div>
    );
  }

  return <>{children}</>;
}






