"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Badge } from "@/src/components/ui/Badge";
import { Modal } from "@/src/components/ui/Modal";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { listTeachers, deleteTeacher, restoreTeacher, promoteTeacher, demoteTeacher } from "@/src/lib/api/teachers.api";
import { ApiError } from "@/src/lib/api/client";
import type { Teacher } from "@/src/lib/types";
import { formatDate, shortProgramName } from "@/src/lib/utils";
import { invalidateQuery, queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { TableSkeleton } from "@/src/components/ui/Skeleton";
import { IconAction, IconActions } from "@/src/components/ui/IconAction";
import { PersonAvatar } from "@/src/components/ui/PersonAvatar";
import { resetTeacherPassword } from "@/src/lib/api/teachers.api";
import { AccessGate } from "@/src/components/layout/ScreenAccess";

const teacherName = (teacher: Teacher) => teacher.Fullname ?? teacher.FullName ?? teacher.fullname ?? "Unknown";
const isHod = (teacher: Teacher) => (teacher.Role ?? teacher.role ?? "").toUpperCase() === "HOD";

type CourseAssignments = { course: string; classes: Array<{ level: string; sections: string[] }> };

/** Groups "Physics · XI - Pre-Engineering (A)" entries into course -> class -> short section names. */
function groupAssignments(teacher: Teacher): CourseAssignments[] {
  const byCourse = new Map<string, Map<string, string[]>>();
  (teacher.Assignments ?? teacher.assignments ?? []).forEach((entry) => {
    const [course, section = ""] = entry.split(" · ");
    const separator = section.indexOf(" - ");
    const level = separator === -1 ? "" : section.slice(0, separator);
    const name = shortProgramName(separator === -1 ? section : section.slice(separator + 3));
    const classes = byCourse.get(course) ?? new Map<string, string[]>();
    classes.set(level, [...(classes.get(level) ?? []), name]);
    byCourse.set(course, classes);
  });

  return Array.from(byCourse.entries()).map(([course, classes]) => ({
    course,
    classes: Array.from(classes.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([level, sections]) => ({ level, sections: [...sections].sort() })),
  }));
}

export default function AdminTeachersPage() {
  const router = useRouter();
  const { notify } = useNotifications();
  const { data, loading, error } = useCachedQuery(queryKeys.teachers, listTeachers);
  const teachers = data ?? [];
  const [query, setQuery] = useState("");
  const [detailsTeacher, setDetailsTeacher] = useState<Teacher | null>(null);
  const [appointOpen, setAppointOpen] = useState(false);
  const detailGroups = useMemo(() => (detailsTeacher ? groupAssignments(detailsTeacher) : []), [detailsTeacher]);

  useEffect(() => {
    if (error) notify("error", "Teacher list failed", error instanceof ApiError ? error.message : "Unable to load teachers.");
  }, [error, notify]);

  const filteredTeachers = useMemo(() => {
    const value = query.trim().toLowerCase();
    const list = !value ? teachers : teachers.filter((teacher) => {
      const fullName = `${teacher.Fullname ?? teacher.FullName ?? teacher.fullname ?? ""}`.toLowerCase();
      const email = (teacher.Email ?? teacher.email ?? "").toLowerCase();
      const department = (teacher.Department ?? teacher.department ?? "").toLowerCase();
      const courses = (teacher.AssignedCourses ?? teacher.assignedCourses ?? []).join(" ").toLowerCase();
      const sections = (teacher.AssignedSections ?? teacher.assignedSections ?? []).join(" ").toLowerCase();
      return (
        fullName.includes(value) ||
        email.includes(value) ||
        department.includes(value) ||
        courses.includes(value) ||
        sections.includes(value)
      );
    });
    return [...list].sort((a, b) => Number(isHod(b)) - Number(isHod(a)));
  }, [query, teachers]);

  const handleDelete = async (teacher: Teacher) => {
    const id = teacher.Id ?? teacher.id ?? teacher.teacher_id;
    if (!id) return;
    const confirmed = window.confirm(
      `This will remove ${teacher.Fullname ?? teacher.FullName ?? teacher.fullname ?? "this teacher"}. The action may be a soft delete. Continue?`,
    );
    if (!confirmed) return;

    try {
      await deleteTeacher(id);
      notify("success", "Teacher deleted", "The teacher record was removed successfully.");
      invalidateQuery(queryKeys.teachers);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Unable to delete teacher.";
      notify("error", "Deletion failed", message);
    }
  };

  const handleRestore = async (teacher: Teacher) => {
    const id = teacher.Id ?? teacher.id ?? teacher.teacher_id;
    if (!id) return;
    try {
      await restoreTeacher(id);
      notify("success", "Teacher restored", "The teacher has been restored.");
      invalidateQuery(queryKeys.teachers);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Unable to restore teacher.";
      notify("error", "Restore failed", message);
    }
  };

  const appoint = async (teacher: Teacher, promote: boolean) => {
    const id = teacher.Id ?? teacher.id ?? teacher.teacher_id;
    if (!id) return;
    try {
      if (promote) await promoteTeacher(id);
      else await demoteTeacher(id);
      notify("success", promote ? "HOD appointed" : "HOD removed", promote ? `${teacherName(teacher)} is now HOD.` : `${teacherName(teacher)} is a teacher again.`);
      invalidateQuery(queryKeys.teachers);
    } catch (error) {
      notify("error", "Could not update HOD", error instanceof ApiError ? error.message : "Please try again.");
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader
        title="Teachers"
        description="Manage academic staff and their employment records."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setAppointOpen(true)}>Appoint HOD</Button>
            <AccessGate action="create"><Button variant="primary" onClick={() => router.push("/admin/teachers/new")}>Add Teacher</Button></AccessGate>
          </div>
        }
      />

      <Card className="mb-3">
        <div className="max-w-md">
          <Input
            label="Search"
            placeholder="Search by name, email, department, course, or section"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </Card>

      <Card>
        {loading ? (
          <TableSkeleton columns={5} />
        ) : filteredTeachers.length === 0 ? (
          <div className="py-8 text-center">
            <h3 className="text-lg font-semibold theme-text">No teachers found</h3>
            <p className="mt-2 text-sm theme-text-muted">No teacher records match your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="record-table min-w-full text-left text-sm theme-text">
              <thead className="border-b border-black/10">
                <tr>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Name</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Email</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Courses</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Department</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Status</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Hire</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.map((teacher) => {
                  const courses = teacher.AssignedCourses ?? teacher.assignedCourses ?? [];
                  const sections = teacher.AssignedSections ?? teacher.assignedSections ?? [];
                  return (
                  <tr key={teacher.Id ?? teacher.id ?? teacher.teacher_id ?? `${teacher.Email}-${teacher.Fullname ?? teacher.FullName ?? teacher.fullname}`} className={isHod(teacher) ? "border-b border-black/5 bg-[var(--primary-soft)]" : "border-b border-black/5"}>
                    <td data-label="Name" className="px-2.5 py-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <PersonAvatar name={teacherName(teacher)} photoUrl={teacher.PhotoUrl ?? teacher.photoUrl} />
                        <span className="font-medium">{teacherName(teacher)}</span>
                        {isHod(teacher) ? <Badge tone="primary">HOD</Badge> : null}
                      </div>
                    </td>
                    <td data-label="Email" className="px-2.5 py-1.5 theme-text-soft">{teacher.Email ?? teacher.email ?? "Not provided"}</td>
                    <td data-label="Courses" className="px-2.5 py-1.5 theme-text-soft">
                      {courses.length === 0 ? (
                        <span className="theme-text-muted">None</span>
                      ) : (
                        <div className="max-w-xs space-y-1.5">
                          <div className="flex flex-wrap gap-1">
                            {courses.map((course) => (
                              <Badge key={course} tone="info">{course}</Badge>
                            ))}
                          </div>
                          <button type="button" onClick={() => setDetailsTeacher(teacher)} className="text-xs theme-text-primary underline underline-offset-4">
                            View details ({sections.length} {sections.length === 1 ? "section" : "sections"})
                          </button>
                        </div>
                      )}
                    </td>
                    <td data-label="Department" className="px-2.5 py-1.5 theme-text-soft">{teacher.Department ?? teacher.department ?? "Not provided"}</td>
                    <td data-label="Status" className="px-2.5 py-1.5">
                      <Badge tone={teacher.Active ?? teacher.IsActive ?? teacher.isActive ? "success" : "warning"}>
                        {teacher.Active ?? teacher.IsActive ?? teacher.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td data-label="Hire" className="px-2.5 py-1.5 theme-text-soft">{formatDate(teacher.HireDate ?? undefined)}</td>
                    <td data-label="Actions" className="px-2.5 py-1.5">
                      <IconActions>
                        <IconAction label="View" icon="view" onClick={() => router.push(`/admin/teachers/${teacher.Id ?? teacher.id ?? teacher.teacher_id}`)} />
                        <IconAction label="Edit" icon="edit" onClick={() => router.push(`/admin/teachers/${teacher.Id ?? teacher.id ?? teacher.teacher_id}/edit`)} />
                        <IconAction label="Reset password" icon="reset" onClick={() => void resetTeacherPassword(String(teacher.Id ?? teacher.id ?? teacher.teacher_id)).then((result) => notify(result.emailSent ? "success" : "error", "Reset password", result.message)).catch((error) => notify("error", "Reset password", error instanceof ApiError ? error.message : "Unable to send the email."))} />
                        <IconAction label="Delete" icon="delete" tone="danger" onClick={() => handleDelete(teacher)} />
                        {!(teacher.Active ?? teacher.IsActive ?? teacher.isActive) && !isHod(teacher) ? (
                          <IconAction label="Restore" icon="activate" onClick={() => handleRestore(teacher)} />
                        ) : null}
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

      <Modal open={appointOpen} title="Appoint HOD" onClose={() => setAppointOpen(false)}>
        <ul className="max-h-80 divide-y divide-[var(--border)] overflow-auto">
          {teachers.map((teacher) => {
            const code = teacher.IdentificationNumber ?? teacher.identificationNumber ?? "—";
            return (
              <li key={teacher.Id ?? teacher.id ?? teacher.teacher_id ?? code} className="flex items-center justify-between gap-3 py-2">
                <span className="text-sm theme-text">{code} — {teacherName(teacher)}</span>
                {isHod(teacher) ? (
                  <Button variant="ghost" onClick={() => void appoint(teacher, false)}>Remove HOD</Button>
                ) : (
                  <Button variant="secondary" onClick={() => void appoint(teacher, true)}>Appoint</Button>
                )}
              </li>
            );
          })}
        </ul>
      </Modal>

      <Modal
        open={detailsTeacher !== null}
        title={detailsTeacher ? teacherName(detailsTeacher) : ""}
        description={
          detailsTeacher
            ? `${(detailsTeacher.AssignedCourses ?? []).length} courses · ${(detailsTeacher.AssignedSections ?? []).length} sections`
            : undefined
        }
        onClose={() => setDetailsTeacher(null)}
      >
        {detailGroups.length === 0 ? (
          <p className="text-sm theme-text-muted">No active course or section assignments.</p>
        ) : (
          <div className="space-y-2.5">
            {detailGroups.map((group) => (
              <div key={group.course} className="rounded-lg border border-black/10 p-3">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-semibold theme-text">{group.course}</h3>
                  <span className="text-xs theme-text-muted">
                    {group.classes.reduce((total, item) => total + item.sections.length, 0)} sections
                  </span>
                </div>
                <div className="space-y-2">
                  {group.classes.map((item) => (
                    <div key={item.level} className="flex items-start gap-3">
                      <span className="w-10 shrink-0 pt-1 text-xs font-semibold theme-text-muted">{item.level || "—"}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.sections.map((section) => (
                          <Badge key={section}>{section}</Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
      </AppShell>
    </ProtectedRoute>
  );
}






