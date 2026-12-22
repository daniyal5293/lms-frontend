"use client";

import { useState } from "react";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { changePassword } from "@/src/lib/api/auth.api";
import { ApiError } from "@/src/lib/api/client";

const initialState = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ProfilePage() {
  const { user } = useAuth();
  const { notify } = useNotifications();
  const [form, setForm] = useState(initialState);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      notify("error", "Validation failed", "All password fields are required.");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      notify("error", "Validation failed", "New password and confirmation must match.");
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(form.currentPassword, form.newPassword, form.confirmPassword);
      notify("success", "Password changed", "Your password was updated successfully.");
      setForm(initialState);
    } catch (error) {
      notify("error", "Password change failed", error instanceof ApiError ? error.message : "Unable to change your password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      <AppShell>
        <PageHeader title="Profile" description="Your account details and password." />
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide theme-text-muted">Name</dt>
                <dd className="mt-1 theme-text">{user?.FullName ?? "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide theme-text-muted">Email</dt>
                <dd className="mt-1 theme-text">{user?.Email ?? "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide theme-text-muted">Role</dt>
                <dd className="mt-1 theme-text">{user?.Roles?.join(", ") || "Not provided"}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-3 text-sm font-semibold theme-text">Change password</h2>
            <form className="space-y-3" onSubmit={handleSubmit} noValidate>
              <Input label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => setForm((current) => ({ ...current, currentPassword: event.target.value }))} />
              <Input label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={(event) => setForm((current) => ({ ...current, newPassword: event.target.value }))} />
              <Input label="Confirm new password" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm((current) => ({ ...current, confirmPassword: event.target.value }))} />
              <div className="flex justify-end">
                <Button type="submit" loading={submitting}>{submitting ? "Updating..." : "Update password"}</Button>
              </div>
            </form>
          </Card>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
