"use client";

import { useAuth } from "@/src/components/providers/AuthProvider";
import { BottomNav } from "@/src/components/layout/BottomNav";
import { Header } from "@/src/components/layout/Header";
import { Sidebar } from "@/src/components/layout/Sidebar";
import type { Role } from "@/src/lib/types";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const role = (user?.Roles?.[0] ?? "Student") as Role;

  return (
    <div className="min-h-screen bg-[var(--page)] theme-text">
      <div className="mx-auto flex max-w-[1500px]">
        <Sidebar userRole={role} />
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <Header />
          <main className="min-w-0 flex-1 px-4 py-5 pb-20 sm:px-6 lg:pb-6">{children}</main>
        </div>
      </div>
      <BottomNav role={role} />
    </div>
  );
}






