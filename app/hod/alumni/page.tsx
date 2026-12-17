"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Card } from "@/src/components/ui/Card";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { ApiError } from "@/src/lib/api/client";
import { listAlumni } from "@/src/lib/api/students.api";
import type { Student } from "@/src/lib/types";
import { IconAction } from "@/src/components/ui/IconAction";

export default function AlumniPage() {
  const router = useRouter();
  const { notify } = useNotifications();
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    listAlumni().then(setStudents).catch((error) => {
      notify("error", "Alumni unavailable", error instanceof ApiError ? error.message : "Unable to load alumni.");
    });
  }, [notify]);

  return (
    <ProtectedRoute allowedRoles={["HOD", "Admin"]}>
      <AppShell>
        <PageHeader title="Alumni" description="Students who have left XII. They can no longer sign in." />
        <Card>
          {students.length === 0 ? <p className="py-8 text-sm theme-text-muted">No alumni yet.</p> : (
            <table className="w-full text-left text-sm">
              <thead><tr className="text-xs theme-text-muted"><th className="py-1">Code</th><th>Name</th><th></th></tr></thead>
              <tbody>
                {students.map((student) => {
                  const id = student.StudentId ?? student.studentId ?? student.Id ?? student.id ?? "";
                  return (
                    <tr key={id} className="border-t border-[var(--border)]">
                      <td className="py-2 font-mono">{student.StudentCode ?? student.studentCode}</td>
                      <td>{student.FullName ?? student.fullName}</td>
                      <td className="text-right"><IconAction label="View" icon="view" onClick={() => router.push(`/admin/students/${id}`)} /></td>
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
