import Image from "next/image";
import type { ReactNode } from "react";

/** Centered sign-in layout shared by login, password reset, and the app install page. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Image src="/tcf-logo.png" alt="The Citizens Foundation" width={260} height={98} priority className="h-auto w-52" />
        </div>
        <h1 className="text-xl font-semibold theme-text">{title}</h1>
        <p className="mt-1.5 text-sm theme-text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-8 text-center text-xs theme-text-muted">
          © {new Date().getFullYear()} The Citizens Foundation
        </p>
      </div>
    </main>
  );
}
