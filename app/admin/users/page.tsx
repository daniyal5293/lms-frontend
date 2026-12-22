"use client";

import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Card } from "@/src/components/ui/Card";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Select } from "@/src/components/ui/Select";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { apiFetch, ApiError } from "@/src/lib/api/client";
import { getRoles } from "@/src/lib/api/roles.api";

type UserRow = { id: string; fullName: string; email: string; roles: string[] };

export default function UsersPage() {
  const { notify } = useNotifications();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([apiFetch<UserRow[]>("/api/users"), getRoles()])
      .then(([people, roleNames]) => {
        setUsers(people);
        setRoles(roleNames);
      })
      .catch((error) => notify("error", "Users unavailable", error instanceof ApiError ? error.message : "Unable to load users."));
  }, [notify]);

  const changeRole = async (user: UserRow, role: string) => {
    try {
      const result = await apiFetch<{ roles: string[] }>(`/api/users/${user.id}/role`, { method: "PUT", body: JSON.stringify({ role }) });
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, roles: result.roles } : item)));
      notify("success", "Role updated", `${user.fullName} is now ${role}.`);
    } catch (error) {
      notify("error", "Role change failed", error instanceof ApiError ? error.message : "Unable to change the role.");
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader title="User Management" description="See system users and change the role on an account." />
        <Card>
          <table className="w-full text-left text-sm">
            <thead><tr className="text-xs theme-text-muted"><th className="py-1">Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-[var(--border)]">
                  <td className="py-2">{user.fullName}</td>
                  <td>{user.email}</td>
                  <td>
                    <Select value={user.roles[0] ?? ""} onChange={(event) => void changeRole(user, event.target.value)}>
                      {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </AppShell>
    </ProtectedRoute>
  );
}
