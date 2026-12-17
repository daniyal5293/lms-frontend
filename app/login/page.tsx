"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { AuthShell } from "@/src/components/auth/AuthShell";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { loginUser } from "@/src/lib/api/auth.api";
import { ApiError } from "@/src/lib/api/client";
import { isStudentOnly } from "@/src/lib/utils";

const initialValues = { identifier: "", password: "" };

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { notify } = useNotifications();
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<typeof initialValues>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: Partial<typeof initialValues> = {};

    if (!form.identifier.trim()) {
      nextErrors.identifier = "Enter your ID.";
    }

    if (!form.password) {
      nextErrors.password = "Password is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);

    try {
      const response = await loginUser(form.identifier.trim(), form.password);
      login(response.User, response.AccessToken);
      notify("success", "Welcome back", `Signed in as ${response.User.FullName}.`);
      router.push(isStudentOnly(response.User) ? "/apk" : "/dashboard");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to sign in. Please check your credentials and try again.";
      notify("error", "Sign in failed", message);
      setErrors({ password: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Students and teachers sign in with their ID. Staff email still works.">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <Input
            label="ID"
            name="identifier"
            autoComplete="username"
            value={form.identifier}
            onChange={(event) => setForm((current) => ({ ...current, identifier: event.target.value }))}
            error={errors.identifier}
            placeholder="Student code, teacher ID, or email"
          />

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            error={errors.password}
            placeholder="Enter your password"
          />

          <Button type="submit" className="w-full" loading={submitting}>
            {submitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <Link
          href="/forgot-password"
          className="mt-5 block w-full text-center text-sm font-medium theme-text-primary transition hover:underline"
        >
          Forgot your password?
        </Link>
    </AuthShell>
  );
}






