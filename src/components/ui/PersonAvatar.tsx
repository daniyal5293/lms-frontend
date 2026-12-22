import { buildApiUrl } from "@/src/lib/api/client";

export function PersonAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  const src = photoUrl ? (photoUrl.startsWith("http") ? photoUrl : buildApiUrl(photoUrl)) : "";
  if (src) {
    return <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xs font-semibold theme-text-secondary">
      {(name.trim()[0] || "U").toUpperCase()}
    </span>
  );
}
