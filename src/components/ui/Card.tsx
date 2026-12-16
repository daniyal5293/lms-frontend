import type { ReactNode } from "react";
import { cn } from "@/src/lib/utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("border-b border-[var(--border)] py-4", className)}>
      {children}
    </div>
  );
}






