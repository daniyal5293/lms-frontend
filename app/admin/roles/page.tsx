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
import { apiFetch, ApiError } from "@/src/lib/api/client";
import { invalidateQuery, queryKeys, useCachedQuery } from "@/src/lib/queryCache";

const SCREENS = ["Dashboard", "Teachers", "Students", "Courses", "Sections", "Fee Management", "Departments", "Cohorts", "Campuses", "Roles", "User Management", "Email Setup", "Notifications", "Exams", "Attendance", "Teacher Mapping", "Exam types", "Alumni"];
const LOCKED = new Set(["Admin", "HOD", "Teacher", "Student"]);
const LEVELS = ["Read", "Create", "Update", "Delete", "All"] as const;

type Permission = { screen: string; canRead: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean };

const lockedAccess = (role: string, screen: string) => {
  if (role === "Admin") return true;
  const hod = ["Dashboard", "Teacher Mapping", "Exam types", "Alumni", "Fee Management", "Notifications"];
  const teacher = ["Dashboard", "Exams", "Attendance", "Students", "Notifications"];
  const student = ["Dashboard", "Notifications"];
  if (role === "HOD") return hod.includes(screen);
  if (role === "Teacher") return teacher.includes(screen);
  if (role === "Student") return student.includes(screen);
  return false;
};

export default function RolesPage() {
  const { notify } = useNotifications();
  const { data, loading, error } = useCachedQuery(queryKeys.roles, getRoles);
  const roles = data ?? [];
  const [newRole, setNewRole] = useState("");
  const [selected, setSelected] = useState("");
  const [rows, setRows] = useState<Record<string, Permission>>({});

  useEffect(() => {
    if (error) notify("error", "Role load failed", error instanceof ApiError ? error.message : "Unable to load roles.");
  }, [error, notify]);

  useEffect(() => {
    if (!selected || LOCKED.has(selected)) return;
    apiFetch<Permission[]>("/api/roles/permissions")
      .then((all) => {
        const next: Record<string, Permission> = {};
        SCREENS.forEach((screen) => {
          const found = all.find((item) => item.screen === screen && (item as Permission & { roleName?: string }).roleName === selected);
          next[screen] = found ?? { screen, canRead: false, canCreate: false, canUpdate: false, canDelete: false };
        });
        setRows(next);
      })
      .catch(() => setRows({}));
  }, [selected]);

  const toggle = (screen: string, level: (typeof LEVELS)[number]) => {
    setRows((current) => {
      const row = current[screen] ?? { screen, canRead: false, canCreate: false, canUpdate: false, canDelete: false };
      const next = level === "All"
        ? { ...row, canRead: true, canCreate: true, canUpdate: true, canDelete: true }
        : { ...row, [`can${level}`]: !row[`can${level}` as keyof Permission] };
      return { ...current, [screen]: next as Permission };
    });
  };

  const save = async () => {
    try {
      await apiFetch(`/api/roles/permissions/${encodeURIComponent(selected)}`, { method: "PUT", body: JSON.stringify(Object.values(rows)) });
      notify("success", "Access saved", `${selected} can open only the screens you checked.`);
    } catch (err) {
      notify("error", "Could not save access", err instanceof ApiError ? err.message : "Please try again.");
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader title="Roles" description="Admin, HOD, Teacher and Student keep their current screens. New roles can be given a subset." actions={
          <form className="flex gap-2" onSubmit={async (event) => {
            event.preventDefault();
            if (!newRole.trim()) return;
            try {
              await createRole(newRole.trim());
              setNewRole("");
              invalidateQuery(queryKeys.roles);
              notify("success", "Role created", "Select it to assign screens.");
            } catch (err) {
              notify("error", "Could not create role", err instanceof ApiError ? err.message : "Please try again.");
            }
          }}>
            <Input label="New role" value={newRole} onChange={(event) => setNewRole(event.target.value)} />
            <Button type="submit">Add</Button>
          </form>
        } />
        <Card>
          {loading ? <p className="text-sm theme-text-muted">Loading roles...</p> : (
            <div className="mb-3 flex flex-wrap gap-2">
              {roles.map((role) => (
                <button key={role} type="button" className={selected === role ? "rounded-md bg-[var(--primary-soft)] px-3 py-1 text-sm font-medium theme-text-secondary" : "rounded-md border border-[var(--border)] px-3 py-1 text-sm"} onClick={() => setSelected(role)}>{role}</button>
              ))}
            </div>
          )}
          {selected ? (
            <>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs theme-text-muted"><th className="py-1">Role</th><th>Assigned screens</th><th>Access level</th></tr>
                </thead>
                <tbody>
                  <tr className="align-top">
                    <td className="py-2 font-medium">{selected}</td>
                    <td>
                      <div className="grid gap-1 sm:grid-cols-2">
                        {SCREENS.map((screen) => {
                          const locked = LOCKED.has(selected);
                          const on = locked ? lockedAccess(selected, screen) : Boolean(rows[screen]?.canRead);
                          return (
                            <label key={screen} className="flex items-center gap-2">
                              <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(screen, "Read")} />
                              {screen}
                            </label>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      {LEVELS.map((level) => (
                        <label key={level} className="mr-3 inline-flex items-center gap-1">
                          <input type="checkbox" disabled={LOCKED.has(selected)} onChange={() => SCREENS.forEach((screen) => { if (rows[screen]?.canRead || level === "All") toggle(screen, level); })} />
                          {level}
                        </label>
                      ))}
                      {LOCKED.has(selected) ? <p className="mt-2 text-xs theme-text-muted">This role is fixed.</p> : null}
                    </td>
                  </tr>
                </tbody>
              </table>
              {LOCKED.has(selected) ? null : <div className="mt-3 flex justify-end"><Button onClick={() => void save()}>Save access</Button></div>}
            </>
          ) : <p className="text-sm theme-text-muted">Choose a role.</p>}
        </Card>
      </AppShell>
    </ProtectedRoute>
  );
}
