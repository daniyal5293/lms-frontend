"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { listTeachers } from "@/src/lib/api/teachers.api";
import { listCourses } from "@/src/lib/api/courses.api";
import { listSections } from "@/src/lib/api/sections.api";
import { listTeacherSectionCourses } from "@/src/lib/api/teacher-section-course.api";
import { ApiError } from "@/src/lib/api/client";
import type { Course, Section, Teacher, TeacherSectionCourse } from "@/src/lib/types";
import { queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { TableSkeleton } from "@/src/components/ui/Skeleton";
import { IconAction, IconActions } from "@/src/components/ui/IconAction";
import { AccessGate } from "@/src/components/layout/ScreenAccess";

type HodBundle = { assignments: TeacherSectionCourse[]; teachers: Teacher[]; courses: Course[]; sections: Section[] };

async function loadHodBundle(): Promise<HodBundle> {
  const [assignments, teachers, courses, sections] = await Promise.all([
    listTeacherSectionCourses(),
    listTeachers(),
    listCourses(),
    listSections(),
  ]);
  return { assignments, teachers, courses, sections };
}

export default function HodPage() {
  const router = useRouter();
  const { notify } = useNotifications();
  const { data, loading, error } = useCachedQuery(queryKeys.hodAssignments, loadHodBundle);
  const [openTeacher, setOpenTeacher] = useState<string | null>(null);
  const assignments = data?.assignments ?? [];
  const teachers = data?.teachers ?? [];
  const courses = data?.courses ?? [];
  const sections = data?.sections ?? [];

  useEffect(() => {
    if (error) notify("error", "Mappings unavailable", error instanceof ApiError ? error.message : "Unable to load teacher mappings.");
  }, [error, notify]);

  const courseName = (assignment: TeacherSectionCourse) => {
    const courseId = assignment.CourseId ?? assignment.courseId ?? assignment.Course?.CourseId;
    return assignment.Course?.CourseName ?? assignment.Course?.courseName ?? courses.find((item) => (item.Id ?? item.id ?? item.courseId ?? item.course_id) === courseId)?.Name ?? "Course";
  };
  const sectionLabel = (assignment: TeacherSectionCourse) => {
    const sectionId = assignment.SectionId ?? assignment.sectionId ?? assignment.Section?.SectionId;
    const section = sections.find((item) => (item.Id ?? item.id ?? item.sectionId ?? item.section_id) === sectionId);
    const level = assignment.Section?.IntermediateClass ?? section?.IntermediateClass ?? section?.intermediateClass ?? "";
    const name = assignment.Section?.SectionName ?? assignment.Section?.sectionName ?? section?.Name ?? section?.sectionName ?? "Section";
    return level ? `${level} — ${name}` : name;
  };

  const groups = useMemo(() => {
    const byTeacher = new Map<string, { name: string; rows: { section: string; course: string; id: string }[] }>();
    assignments.forEach((assignment) => {
      const teacherId = assignment.TeacherId ?? assignment.teacherId ?? assignment.Teacher?.Teacher_Id ?? "unknown";
      const teacher = teachers.find((item) => (item.Id ?? item.id ?? item.teacher_id) === teacherId);
      const name = teacher?.Fullname ?? teacher?.FullName ?? teacher?.fullname ?? "Teacher";
      const current = byTeacher.get(teacherId) ?? { name, rows: [] };
      current.rows.push({
        section: sectionLabel(assignment),
        course: courseName(assignment),
        id: assignment.TeacherSectionCourseId ?? assignment.teacherSectionCourseId ?? "",
      });
      byTeacher.set(teacherId, current);
    });
    return [...byTeacher.entries()].map(([id, group]) => ({ id, ...group }));
  }, [assignments, teachers, courses, sections]);

  return (
    <ProtectedRoute allowedRoles={["HOD"]}>
      <AppShell>
        <PageHeader title="Teacher Mapping" description="See who teaches which course, then open a teacher to see the sections." actions={<AccessGate action="create"><Button onClick={() => router.push("/hod/assignments/new")}>Create mapping</Button></AccessGate>} />
        <Card>
          {loading ? <TableSkeleton columns={3} /> : groups.length === 0 ? <p className="py-8 text-sm theme-text-muted">No mappings yet.</p> : (
            <div>
              {groups.map((group) => {
                const open = openTeacher === group.id;
                const bySection = new Map<string, string[]>();
                group.rows.forEach((row) => {
                  const list = bySection.get(row.section) ?? [];
                  list.push(row.course);
                  bySection.set(row.section, list);
                });
                return (
                  <div key={group.id} className="border-b border-[var(--border)]">
                    <button type="button" className="flex w-full items-center justify-between px-2 py-3 text-left" onClick={() => setOpenTeacher(open ? null : group.id)}>
                      <span className="font-medium theme-text">{group.name}</span>
                      <span className="text-sm theme-text-muted">{new Set(group.rows.map((row) => row.course)).size} courses</span>
                    </button>
                    {open ? (
                      <div className="space-y-3 px-2 pb-3">
                        {[...bySection.entries()].map(([section, courseList]) => (
                          <div key={section}>
                            <p className="text-xs font-semibold uppercase tracking-wide theme-text-muted">{section}</p>
                            <ul className="mt-1 space-y-1">
                              {courseList.map((course) => <li key={course} className="text-sm theme-text">{course}</li>)}
                            </ul>
                          </div>
                        ))}
                        <IconActions>
                          {group.rows[0]?.id ? <IconAction label="Edit" icon="edit" onClick={() => router.push(`/hod/assignments/${group.rows[0].id}/edit`)} /> : null}
                        </IconActions>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </AppShell>
    </ProtectedRoute>
  );
}
