"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { ApiError } from "@/src/lib/api/client";
import { deleteStudent, exportStudents, listStudents, moveClassUp as moveClassUpRequest, promoteStudent, resetStudentPassword, setStudentStatus } from "@/src/lib/api/students.api";
import { listSections } from "@/src/lib/api/sections.api";
import type { Student } from "@/src/lib/types";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Modal } from "@/src/components/ui/Modal";
import { PersonAvatar } from "@/src/components/ui/PersonAvatar";
import { Select } from "@/src/components/ui/Select";
import { studentSectionLabel } from "@/src/lib/utils";
import { invalidateQuery, queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { TableSkeleton } from "@/src/components/ui/Skeleton";
import { IconAction, IconActions } from "@/src/components/ui/IconAction";
import { AccessGate } from "@/src/components/layout/ScreenAccess";

const studentId = (student: Student) => student.Id ?? student.id ?? student.StudentId ?? student.studentId ?? student.student_id ?? "";
const studentName = (student: Student) => student.FullName ?? student.fullName ?? "Unnamed student";
const isActive = (student: Student) => student.IsActive ?? student.isActive ?? true;
const studentLevel = (student: Student) => {
  const section = student.Section ?? student.section;
  if (typeof section === "string") return section.trim().startsWith("XI") && !section.trim().startsWith("XII") ? "XI" : section.trim().startsWith("XII") ? "XII" : "";
  if (section && typeof section === "object") return section.IntermediateClass ?? section.intermediateClass ?? "";
  return "";
};

export default function StudentsPage() {
  const router = useRouter();
  const { notify } = useNotifications();
  const { data, setData, loading, error } = useCachedQuery(queryKeys.students, listStudents);
  const students = data ?? [];
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [showPromote, setShowPromote] = useState(false);
  const [promoteTarget, setPromoteTarget] = useState<Student | null>(null);
  const [sectionId, setSectionId] = useState("");
  const { data: sections } = useCachedQuery(queryKeys.sections, listSections);

  useEffect(() => {
    if (error) notify("error", "Student list failed", error instanceof ApiError ? error.message : "Unable to load students.");
  }, [error, notify]);

  const filteredStudents = useMemo(() => {
    const value = query.trim().toLowerCase();
    return students.filter((student) => {
      if (statusFilter === "active" && !isActive(student)) return false;
      if (statusFilter === "inactive" && isActive(student)) return false;
      if (!value) return true;
      return `${student.StudentCode ?? ""} ${studentName(student)} ${student.Email ?? student.email ?? ""} ${student.CNIC ?? student.cnic ?? ""} ${studentSectionLabel(student)} ${student.Cohort ?? ""} ${student.Campus ?? ""} ${student.Department ?? ""}`
        .toLowerCase()
        .includes(value);
    });
  }, [query, statusFilter, students]);

  const handleDelete = async (student: Student) => {
    const id = studentId(student);
    if (!id || !window.confirm(`Delete ${studentName(student)}? This action cannot be undone.`)) return;
    try {
      const result = await deleteStudent(id);
      notify("success", result?.deactivated ? "Student deactivated" : "Student deleted", result?.message ?? "The student was removed successfully.");
      setData((current) => (current ?? []).filter((item) => studentId(item) !== id));
    } catch (error) {
      notify("error", "Deletion failed", error instanceof ApiError ? error.message : "Unable to delete student.");
    }
  };

  const handleToggleStatus = async (student: Student) => {
    const id = studentId(student);
    const activate = !isActive(student);
    if (!activate && !window.confirm(`Deactivate ${studentName(student)}? They will be signed out and unable to log in until reactivated.`)) return;
    try {
      const updated = await setStudentStatus(id, activate);
      setData((current) => (current ?? []).map((item) => (studentId(item) === id ? { ...item, ...updated } : item)));
      notify("success", activate ? "Student activated" : "Student deactivated", studentName(student));
    } catch (error) {
      notify("error", "Status change failed", error instanceof ApiError ? error.message : "Unable to change status.");
    }
  };

  const moveClassUp = async () => {
    if (!window.confirm("Mark every active XII student as alumni? Students in earlier classes stay where they are. Alumni can no longer sign in.")) return;
    try {
      const result = await moveClassUpRequest();
      notify("success", "Alumni updated", `${result.alumni.length} second-year students are now alumni.`);
      invalidateQuery(queryKeys.students);
    } catch (error) {
      notify("error", "Class move failed", error instanceof ApiError ? error.message : "Unable to move the class.");
    }
  };

  const handleExport = async () => {
    try {
      const file = await exportStudents();
      const url = URL.createObjectURL(file.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = decodeURIComponent(file.filename);
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notify("error", "Export failed", error instanceof ApiError ? error.message : "Unable to export students.");
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader
          title="Students"
          description="Manage student accounts, cohorts, campuses and enrollment."
          actions={<div className="flex flex-wrap items-center gap-2"><Button variant="ghost" onClick={() => void moveClassUp()}>Bulk Promote Alumni</Button><label className="flex items-center gap-2 text-sm theme-text-soft"><input type="checkbox" checked={showPromote} onChange={(event) => setShowPromote(event.target.checked)} />Show Promote Button</label><Button variant="secondary" onClick={handleExport}>Export Excel</Button><AccessGate action="create"><Button onClick={() => router.push("/admin/students/new")}>Add Student</Button></AccessGate></div>}
        />
        <Card className="mb-3">
          <div className="grid gap-2.5 md:grid-cols-[minmax(0,28rem)_12rem]">
            <Input label="Search" placeholder="Search by code, name, email, section, cohort..." value={query} onChange={(event) => setQuery(event.target.value)} />
            <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
              <option value="all">All students</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
        </Card>
        <Card>
          {loading ? (
            <TableSkeleton columns={7} />
          ) : filteredStudents.length === 0 ? (
            <div className="py-8 text-center"><h3 className="text-lg font-semibold theme-text">No students found</h3><p className="mt-2 text-sm theme-text-muted">No student records match your search.</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="record-table min-w-full text-left text-sm theme-text">
                <thead className="border-b border-black/10">
                  <tr>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Code</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Student</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Phone</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Cohort</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Section</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Status</th>
                    <th className="px-2.5 py-1.5 font-medium theme-text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => {
                    const id = studentId(student);
                    const active = isActive(student);
                    return (
                      <tr key={id || `${student.Email ?? student.email}-${studentName(student)}`} className="border-b border-black/5">
                        <td data-label="Code" className="px-2.5 py-1.5 font-mono text-sm">{student.StudentCode || "—"}</td>
                        <td data-label="Student" className="px-2.5 py-1.5">
                          <div className="flex items-center gap-2">
                            <PersonAvatar name={studentName(student)} photoUrl={student.PhotoUrl ?? student.photoUrl} />
                            <div>
                              <div className="font-medium">{studentName(student)}</div>
                              <div className="text-xs theme-text-muted">{student.Email ?? student.email ?? ""}</div>
                            </div>
                          </div>
                        </td>
                        <td data-label="Phone" className="px-2.5 py-1.5 whitespace-nowrap theme-text-soft">{student.PhoneNumber ?? student.phoneNumber ?? "Not provided"}</td>
                        <td data-label="Cohort" className="px-2.5 py-1.5 whitespace-nowrap theme-text-soft">{student.Cohort || "—"}</td>
                        <td data-label="Section" className="px-2.5 py-1.5">
                          <div className="flex items-center gap-2">
                            <Badge tone="info">{studentSectionLabel(student)}</Badge>
                            {showPromote && studentLevel(student) === "XI" ? <Button variant="secondary" onClick={() => { setPromoteTarget(student); setSectionId(""); }}>Promote</Button> : null}
                          </div>
                        </td>
                        <td data-label="Status" className="px-2.5 py-1.5"><Badge tone={active ? "success" : "danger"}>{active ? "Active" : "Inactive"}</Badge></td>
                        <td data-label="Actions" className="px-2.5 py-1.5">
                          <IconActions>
                            <IconAction label="View" icon="view" onClick={() => router.push(`/admin/students/${id}`)} />
                            <IconAction label="Edit" icon="edit" onClick={() => router.push(`/admin/students/${id}/edit`)} />
                            <IconAction label={active ? "Deactivate" : "Activate"} icon={active ? "deactivate" : "activate"} tone={active ? "warning" : "default"} onClick={() => void handleToggleStatus(student)} />
                            <IconAction label="Reset password" icon="reset" onClick={() => void resetStudentPassword(id).then((result) => notify(result.emailSent ? "success" : "error", "Reset password", result.message)).catch((error) => notify("error", "Reset password", error instanceof ApiError ? error.message : "Unable to send the email."))} />
                            <IconAction label="Delete" icon="delete" tone="danger" onClick={() => void handleDelete(student)} />
                          </IconActions>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Modal open={Boolean(promoteTarget)} title="Promote student" onClose={() => setPromoteTarget(null)}>
          <form className="space-y-3" onSubmit={async (event) => {
            event.preventDefault();
            if (!promoteTarget || !sectionId) return;
            try {
              await promoteStudent(studentId(promoteTarget), sectionId);
              notify("success", "Student promoted", `${studentName(promoteTarget)} is now in the selected second-year section.`);
              setPromoteTarget(null);
              invalidateQuery(queryKeys.students);
            } catch (error) {
              notify("error", "Promotion failed", error instanceof ApiError ? error.message : "Unable to promote the student.");
            }
          }}>
            <Select label="Second year section" fullWidth value={sectionId} onChange={(event) => setSectionId(event.target.value)}>
              <option value="">Select a section</option>
              {(sections ?? []).filter((section) => (section.IntermediateClass ?? section.intermediateClass) === "XII" && (section.IsActive ?? section.isActive) !== false).map((section) => (
                <option key={section.Id ?? section.id} value={section.Id ?? section.id}>{section.Name}</option>
              ))}
            </Select>
            <div className="flex justify-end"><Button type="submit">Confirm</Button></div>
          </form>
        </Modal>
      </AppShell>
    </ProtectedRoute>
  );
}
