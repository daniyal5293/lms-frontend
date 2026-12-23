"use client";

import { useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Select } from "@/src/components/ui/Select";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { apiFetch, ApiError } from "@/src/lib/api/client";
import { getRoles } from "@/src/lib/api/roles.api";

type UserRow = { id: string; fullName: string; email: string; roles: string[] };

const currentRole = (user: UserRow) => (user.roles.includes("HOD") ? "HOD" : user.roles[0] ?? "");

export default function UsersPage() {
  const { notify } = useNotifications();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  useEffect(() => {
    Promise.all([apiFetch<UserRow[]>("/api/users"), getRoles()])
      .then(([people, roleNames]) => {
        setUsers(people);
        setRoles(roleNames.filter((role) => role !== "Student"));
      })
      .catch((error) => notify("error", "Users unavailable", error instanceof ApiError ? error.message : "Unable to load users."));
  }, [notify]);

  const assignableRoles = useMemo(() => roles.filter((role) => role !== "HOD" && role !== "Student"), [roles]);
  const filteredUsers = useMemo(() => {
    const text = query.trim().toLowerCase();
    return users.filter((user) => {
      const role = currentRole(user);
      const matchesRole = roleFilter === "all" || role === roleFilter || user.roles.includes(roleFilter);
      const matchesText = !text || `${user.fullName} ${user.email}`.toLowerCase().includes(text);
      return matchesRole && matchesText;
    });
  }, [query, roleFilter, users]);

  const changeRole = async (user: UserRow, role: string) => {
    if (!role || role === currentRole(user) || role === "HOD") return;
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
        <PageHeader title="User Management" description="Search staff accounts and change a staff role. Appoint HOD from the teacher list." />
        <Card className="mb-3">
          <div className="grid gap-2.5 md:grid-cols-[minmax(0,28rem)_12rem]">
            <Input label="Search" placeholder="Search by name or email" value={query} onChange={(event) => setQuery(event.target.value)} />
            <Select label="Role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="all">All roles</option>
              {roles.map((role) => <option key={role} value={role}>{role}</option>)}
            </Select>
          </div>
        </Card>
        <Card>
          {filteredUsers.length === 0 ? (
            <p className="py-8 text-center text-sm theme-text-muted">No staff accounts match your search.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead><tr className="text-xs theme-text-muted"><th className="py-1">Name</th><th>Email</th><th>Role</th></tr></thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const role = currentRole(user);
                  const options = role === "HOD" ? ["HOD", ...assignableRoles] : assignableRoles;
                  return (
                    <tr key={user.id} className="border-t border-[var(--border)]">
                      <td className="py-2">{user.fullName}</td>
                      <td>{user.email}</td>
                      <td>
                        <Select value={role} onChange={(event) => void changeRole(user, event.target.value)}>
                          {options.map((item) => <option key={item} value={item}>{item}</option>)}
                        </Select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </AppShell>
    </ProtectedRoute>
  );
}
