"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/src/components/auth/AuthShell";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { ApiError } from "@/src/lib/api/client";
import { resetPasswordWithToken } from "@/src/lib/api/auth.api";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email || !token) {
      setError("This reset link is invalid or has expired.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords must match.");
      return;
    }
    if (password.length < 8 || !/\d/.test(password) || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      setError("Use at least 8 characters, with one number, one uppercase letter, and one lowercase letter.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await resetPasswordWithToken(email, token, password);
      router.push("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "This reset link is invalid or has expired.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle={email ? `For ${email}` : "Use the link from your email."}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Input label="New password" name="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <Input label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} error={error} />
        <Button type="submit" className="w-full" loading={submitting}>{submitting ? "Saving..." : "Save password"}</Button>
      </form>
      <Link href="/login" className="mt-5 block w-full text-center text-sm font-medium theme-text-primary transition hover:underline">
        Back to sign in
      </Link>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
