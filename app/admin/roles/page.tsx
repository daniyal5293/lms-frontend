"use client";

import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { createRole, getRoles } from "@/src/lib/api/roles.api";
import { ApiError } from "@/src/lib/api/client";
import { invalidateQuery, queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { Skeleton } from "@/src/components/ui/Skeleton";

export default function RolesPage() {
  const { notify } = useNotifications();
  const { data, loading, error } = useCachedQuery(queryKeys.roles, getRoles);
  const roles = data ?? [];
  const [newRole, setNewRole] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (error) notify("error", "Role load failed", error instanceof ApiError ? error.message : "Unable to load roles.");
  }, [error, notify]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newRole.trim()) {
      notify("error", "Validation failed", "Role name is required.");
      return;
    }

    setSubmitting(true);
    try {
      await createRole(newRole.trim());
      setNewRole("");
      notify("success", "Role created", "The role was created successfully.");
      invalidateQuery(queryKeys.roles);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Unable to create role.";
      notify("error", "Role creation failed", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader title="Roles" description="Manage available application roles and access groups." />

          <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          {loading ? <div className="flex flex-wrap gap-3">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-9 w-24 rounded-full" />)}</div> : (
            <div className="flex flex-wrap gap-3">
              {roles.length === 0 ? <p className="theme-text-muted">No roles available.</p> : roles.map((role) => (
                <span key={role} className="rounded-full border border-black/10 theme-bg-page px-3 py-2 text-sm theme-text">{role}</span>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
            <Input label="Role name" placeholder="Teacher" value={newRole} onChange={(event) => setNewRole(event.target.value)} />
            <Button type="submit" className="w-full" loading={submitting}>{submitting ? "Creating..." : "Create Role"}</Button>
          </form>
        </Card>
      </div>
      </AppShell>
    </ProtectedRoute>
  );
}






