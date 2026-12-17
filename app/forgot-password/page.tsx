"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/src/components/auth/AuthShell";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { sendPasswordResetLink } from "@/src/lib/api/auth.api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/\S+@\S+\.\S+/.test(email.trim())) return;
    setSubmitting(true);
    try {
      await sendPasswordResetLink(email.trim());
    } catch {
      // The screen always says a link was sent.
    } finally {
      setSent(true);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle={sent ? "A link has been sent to your email." : "Enter your email and we will send you a reset link."}
    >
      {sent ? (
        <p className="text-sm theme-text">Open the link in that email to choose a new password. It stays active for one hour.</p>
      ) : (
        <form onSubmit={handleSend} className="space-y-5" noValidate>
          <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@tcf.org.pk" />
          <Button type="submit" className="w-full" loading={submitting}>{submitting ? "Sending..." : "Send reset link"}</Button>
        </form>
      )}
      <Link href="/login" className="mt-5 block w-full text-center text-sm font-medium theme-text-primary transition hover:underline">
        Back to sign in
      </Link>
    </AuthShell>
  );
}
