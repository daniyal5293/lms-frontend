"use client";

import { useState } from "react";
import { apiFetch, buildApiUrl } from "@/src/lib/api/client";

const MAX_BYTES = 2 * 1024 * 1024;

export function ProfilePhotoField({ value, onChange, error }: { value: string; onChange: (url: string) => void; error?: string }) {
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const src = value.startsWith("http") || value.startsWith("/") ? (value.startsWith("http") ? value : buildApiUrl(value)) : "";

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "image/jpeg" && file.type !== "image/png") {
      setMessage("Use a JPEG or PNG.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage("Photo must be 2 MB or smaller.");
      return;
    }
    setMessage("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const result = await apiFetch<{ url: string }>("/api/uploads/profile", { method: "POST", body });
      onChange(result.url);
    } catch {
      setMessage("The photo could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium theme-text">Profile photo</span>
      <div className="flex items-center gap-3">
        {src ? <img src={src} alt="" className="h-12 w-12 rounded-md border border-[var(--border)] object-cover" /> : null}
        <input type="file" accept="image/jpeg,image/png" disabled={uploading} onChange={(event) => void onFile(event.target.files?.[0])} className="text-sm theme-text-soft" />
      </div>
      {uploading ? <span className="mt-1 block text-xs theme-text-muted">Uploading...</span> : null}
      {message || error ? <span className="mt-1 block text-xs text-red-700">{message || error}</span> : null}
    </label>
  );
}
