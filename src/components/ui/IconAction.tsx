import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useScreenAccess } from "@/src/components/layout/ScreenAccess";
import { cn } from "@/src/lib/utils";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const paths = {
  view: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0-3-3 3 3 0 0 0 3 3z",
  edit: "M4 20h4l10-10-4-4L4 16zM13 7l4 4",
  delete: "M5 7h14M9 7V5h6v2M8 7l1 13h6l1-13",
  activate: "M5 12.5 9.2 17 19 7",
  deactivate: "M6 12h12",
  reset: "M12 4a8 8 0 1 0 7.5 5M20 4v5h-5",
};

export function IconAction({
  label,
  icon,
  tone = "default",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: keyof typeof paths; tone?: "default" | "danger" | "warning" }) {
  const access = useScreenAccess();
  if ((icon === "edit" || icon === "activate" || icon === "deactivate") && !access.canUpdate) return null;
  if (icon === "delete" && !access.canDelete) return null;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-white theme-text-soft hover:theme-text",
        tone === "danger" && "text-red-700",
        tone === "warning" && "text-amber-800",
        className,
      )}
      {...props}
    >
      <Icon d={paths[icon]} />
    </button>
  );
}

export function IconActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-1.5">{children}</div>;
}
