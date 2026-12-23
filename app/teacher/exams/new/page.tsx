"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/components/providers/AuthProvider";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Select } from "@/src/components/ui/Select";
import { GroupedOptions } from "@/src/components/ui/GroupedOptions";
import { NoSectionAssigned } from "@/src/components/teacher/NoSectionAssigned";
import { ApiError } from "@/src/lib/api/client";
import {
  createExam,
  listExamTypes,
  type ExamType,
} from "@/src/lib/api/exams.api";
import { listTeachers } from "@/src/lib/api/teachers.api";
import {
  listTeacherSectionCoursesByTeacherId,
} from "@/src/lib/api/teacher-section-course.api";
import { getTeacherEntityId } from "@/src/lib/utils/teacher";
import { assignmentClass, assignmentLabel, sortAssignments } from "@/src/lib/utils/assignment";
import type {
  TeacherSectionCourse,
} from "@/src/lib/types";

const initialState = {
  Title: "",
  ExamTypeId: "",
  TotalMarks: "",
  IsPublished: false,
  ExamDate: "",
  TeacherSectionCourseId: "",
};

const assignmentId = (
  assignment: TeacherSectionCourse
) =>
  assignment.TeacherSectionCourseId ??
  assignment.teacherSectionCourseId ??
  "";

export default function NewExamPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { notify } = useNotifications();

  const [form, setForm] = useState(initialState);

  const [assignments, setAssignments] = useState<
    TeacherSectionCourse[]
  >([]);

  const [examTypes, setExamTypes] = useState<ExamType[]>([]);
  const [sectionIds, setSectionIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);
  const [chosenTeacherId, setChosenTeacherId] = useState("");
  const [assignmentsLoaded, setAssignmentsLoaded] = useState(false);
  const isHod = Boolean(user?.Roles?.includes("HOD"));

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        // Step 1: Get all teachers and find current teacher
        const teachers = await listTeachers();
        setTeachers(teachers.map((teacher) => ({
          id: String(teacher.Id ?? teacher.id ?? teacher.teacher_id ?? ""),
          name: teacher.Fullname ?? teacher.FullName ?? teacher.fullname ?? teacher.Email ?? teacher.email ?? "Teacher",
        })).filter((teacher) => teacher.id));

        const teacherId = isHod ? chosenTeacherId : getTeacherEntityId(
          teachers,
          user
        );

        if (!teacherId) {
          if (isHod) {
            const typeData = await listExamTypes();
            setExamTypes(typeData.filter((examType) => (examType.IsActive ?? examType.isActive) !== false));
            return;
          }
          notify(
            "error",
            "Teacher profile unavailable",
            "No teacher profile was found for the logged-in user."
          );
          return;
        }

        // Step 2: Get only this teacher's assignments
        const [ownAssignments, typeData] =
          await Promise.all([
            listTeacherSectionCoursesByTeacherId(
              teacherId
            ),
            listExamTypes(),
          ]);

        const query = new URLSearchParams(
          window.location.search
        );

        const queryAssignmentId =
          query.get("assignmentId");

        const selected = ownAssignments.find(
          (assignment) =>
            assignmentId(assignment) ===
            queryAssignmentId
        );

        const sortedAssignments = sortAssignments(ownAssignments);
        setAssignments(sortedAssignments);
        setAssignmentsLoaded(true);
        setExamTypes(typeData.filter((examType) => (examType.IsActive ?? examType.isActive) !== false));
        const initialSection = assignmentId(selected ?? sortedAssignments[0]);
        setSectionIds(initialSection ? [initialSection] : []);

        setForm((current) => ({
          ...current,
          TeacherSectionCourseId: initialSection,
        }));
      } catch (error) {
        notify(
          "error",
          "Exam setup failed",
          error instanceof ApiError
            ? error.message
            : "Unable to load exam options."
        );
      }
    };

    void loadData();
  }, [chosenTeacherId, isHod, notify, user]);

  const selectedAssignment = assignments.find(
    (assignment) =>
      assignmentId(assignment) ===
      form.TeacherSectionCourseId
  );

  const fromAssignmentCard =
    typeof window !== "undefined" &&
    new URLSearchParams(
      window.location.search
    ).has("assignmentId");

  const selectedAssignmentLabel = selectedAssignment
    ? assignmentLabel(selectedAssignment)
    : "No assignment selected";

  const submit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !form.Title.trim() ||
      !form.ExamTypeId  ||
      !form.TotalMarks ||
      !form.ExamDate ||
      sectionIds.length === 0
    ) {
      notify(
        "error",
        "Validation failed",
        "Complete all exam fields."
      );
      return;
    }

    setSubmitting(true);

    try {
      await createExam({
        Title: form.Title.trim(),
          ExamTypeId: form.ExamTypeId,
        TotalMarks: Number(form.TotalMarks),
        IsPublished: form.IsPublished,
        ExamDate: form.ExamDate,
        TeacherSectionCourseId: sectionIds[0],
        TeacherSectionCourseIds: sectionIds,
      });

      notify(
        "success",
        "Exam created",
        "The exam was created successfully."
      );

      router.push("/teacher");
    } catch (error) {
      notify(
        "error",
        "Exam creation failed",
        error instanceof ApiError
          ? error.message
          : "Unable to create exam."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Teacher", "HOD"]}>
      <AppShell>
        <PageHeader
          title="Create exam"
          description="Create an exam for one of your assigned courses."
        />

        {!isHod && assignmentsLoaded && assignments.length === 0 ? <NoSectionAssigned /> : (
        <Card className="max-w-2xl">
          <form
            className="space-y-3"
            onSubmit={submit}
            noValidate
          >
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                label="Title"
                value={form.Title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    Title: event.target.value,
                  }))
                }
              />

              <Select
  fullWidth
  label="Exam type"
  value={form.ExamTypeId}
  onChange={(event) =>
    setForm((current) => ({
      ...current,
      ExamTypeId: event.target.value,
    }))
  }
>
  <option value="">Select exam type</option>

  {examTypes.map((examType) => (
    <option
      key={examType.examTypeId}
      value={examType.examTypeId}
    >
      {examType.type}
    </option>
  ))}
</Select>

              <Input
                label="Total marks"
                type="number"
                min="1"
                value={form.TotalMarks}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    TotalMarks: event.target.value,
                  }))
                }
              />

              <Input
                label="Exam date"
                type="date"
                value={form.ExamDate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    ExamDate: event.target.value,
                  }))
                }
              />

              {isHod ? (
                <Select label="Teacher" fullWidth value={chosenTeacherId} onChange={(event) => { setChosenTeacherId(event.target.value); setSectionIds([]); }}>
                  <option value="">Select teacher</option>
                  {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
                </Select>
              ) : null}

              {fromAssignmentCard ? (
                <div className="rounded-lg border border-black/10 theme-bg-page px-3 py-2.5 text-sm theme-text">
                  <span className="mb-1 block theme-text-muted">
                    Assigned course and section
                  </span>

                  {selectedAssignmentLabel}
                </div>
              ) : (
                <fieldset className="space-y-1">
                  <legend className="text-sm theme-text-muted">Courses and sections</legend>
                  {Object.entries(assignments.reduce<Record<string, typeof assignments>>((groups, assignment) => {
                    const course = assignment.Course?.CourseName ?? assignment.Course?.courseName ?? "Course";
                    groups[course] = [...(groups[course] ?? []), assignment];
                    return groups;
                  }, {})).map(([course, rows]) => (
                    <div key={course} className="mb-2">
                      <p className="text-xs font-medium theme-text-muted">{course}</p>
                      {rows.map((assignment) => {
                        const id = assignmentId(assignment);
                        return (
                          <label key={id} className="flex items-center gap-2 text-sm theme-text">
                            <input
                              type="checkbox"
                              checked={sectionIds.includes(id)}
                              onChange={() => setSectionIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
                            />
                            {assignmentLabel(assignment)}
                          </label>
                        );
                      })}
                    </div>
                  ))}
                </fieldset>
              )}

              <label className="flex items-center gap-3 text-sm theme-text-soft">
                <input
                  type="checkbox"
                  checked={form.IsPublished}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      IsPublished:
                        event.target.checked,
                    }))
                  }
                />

                Publish immediately
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.back()}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                loading={submitting}
              >
                {submitting
                  ? "Creating..."
                  : "Create exam"}
              </Button>
            </div>
          </form>
        </Card>
        )}
      </AppShell>
    </ProtectedRoute>
  );
}





