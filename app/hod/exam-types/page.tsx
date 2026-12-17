"use client";

import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Badge } from "@/src/components/ui/Badge";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { apiFetch, ApiError } from "@/src/lib/api/client";
import { listExamTypes, type ExamType } from "@/src/lib/api/exams.api";

export default function ExamTypesPage() {
  const { notify } = useNotifications();
  const [types, setTypes] = useState<ExamType[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setTypes(await listExamTypes());
    } catch (error) {
      notify("error", "Exam types unavailable", error instanceof ApiError ? error.message : "Unable to load exam types.");
    }
  };

  useEffect(() => { void load(); }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/api/examtype", { method: "POST", body: JSON.stringify({ type: name.trim(), description: description.trim(), isActive: active }) });
      setName("");
      setDescription("");
      setActive(true);
      notify("success", "Exam type saved", "Active types appear when a teacher creates an exam.");
      await load();
    } catch (error) {
      notify("error", "Could not save exam type", error instanceof ApiError ? error.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["HOD"]}>
      <AppShell>
        <PageHeader title="Exam types" description="Active types are the only ones a teacher can choose." />
        <Card>
          <form className="grid gap-3 md:grid-cols-4" onSubmit={save}>
            <Input label="Type" value={name} onChange={(event) => setName(event.target.value)} />
            <Input label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
            <label className="flex items-end gap-2 pb-2 text-sm theme-text"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Active</label>
            <div className="flex items-end"><Button type="submit" loading={saving}>Save</Button></div>
          </form>
        </Card>
        <Card>
          <table className="w-full text-left text-sm">
            <thead><tr className="text-xs theme-text-muted"><th className="py-1">Type</th><th>Description</th><th>Status</th></tr></thead>
            <tbody>
              {types.map((examType) => {
                const label = examType.Type ?? examType.type;
                const isActive = examType.IsActive ?? examType.isActive ?? true;
                return (
                  <tr key={examType.ExamTypeId ?? examType.examTypeId ?? label} className="border-t border-[var(--border)]">
                    <td className="py-2 font-medium">{label}</td>
                    <td>{examType.Description ?? examType.description ?? ""}</td>
                    <td><Badge tone={isActive ? "success" : "warning"}>{isActive ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </AppShell>
    </ProtectedRoute>
  );
}
