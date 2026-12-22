"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Card } from "@/src/components/ui/Card";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { getStudentById } from "@/src/lib/api/students.api";
import { ApiError } from "@/src/lib/api/client";
import type { Student } from "@/src/lib/types";

const text = (student: Student, ...keys: (keyof Student)[]) => {
  for (const key of keys) {
    const value = student[key];
    if (value) return String(value);
  }
  return "Not provided";
};

export default function AlumniDetailPage() {
  const params = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStudentById(params.id).then(setStudent).catch((reason) => setError(reason instanceof ApiError ? reason.message : "Unable to load this alumni record."));
  }, [params.id]);

  return (
    <ProtectedRoute allowedRoles={["HOD", "Admin"]}>
      <AppShell>
        <PageHeader title="Alumni" description="Read-only profile." />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {student ? (
          <Card>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs theme-text-muted">Name</dt><dd>{text(student, "FullName", "fullName")}</dd></div>
              <div><dt className="text-xs theme-text-muted">Code</dt><dd>{text(student, "StudentCode", "studentCode")}</dd></div>
              <div><dt className="text-xs theme-text-muted">Email</dt><dd>{text(student, "Email", "email")}</dd></div>
              <div><dt className="text-xs theme-text-muted">Phone</dt><dd>{text(student, "PhoneNumber", "phoneNumber")}</dd></div>
              <div><dt className="text-xs theme-text-muted">CNIC</dt><dd>{text(student, "CNIC", "cnic")}</dd></div>
              <div><dt className="text-xs theme-text-muted">Father</dt><dd>{text(student, "FatherName", "fatherName")}</dd></div>
            </dl>
          </Card>
        ) : !error ? <p className="text-sm theme-text-muted">Loading...</p> : null}
      </AppShell>
    </ProtectedRoute>
  );
}
