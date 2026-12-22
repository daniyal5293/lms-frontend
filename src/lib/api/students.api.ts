import { apiDownload, apiFetch } from "@/src/lib/api/client";
import type { Student } from "@/src/lib/types";

function normalizeStudent(student: Student): Student {
  const rawSection = student.Section ?? student.section;
  const sectionLabel =
    typeof rawSection === "string"
      ? rawSection
      : rawSection && typeof rawSection === "object"
        ? rawSection.Name ?? rawSection.sectionName ?? ""
        : "";

  return {
    ...student,
    Id:
      student.Id ??
      student.id ??
      student.StudentId ??
      student.studentId ??
      student.student_id ??
      student.StudentEnrollmentId ??
      student.studentEnrollmentId ??
      student.EnrollmentId ??
      student.enrollmentId,
    FullName: student.FullName ?? student.fullName,
    Email: student.Email ?? student.email,
    SectionId: student.SectionId ?? student.sectionId,
    DepartmentId: student.DepartmentId ?? student.departmentId,
    Department: student.Department ?? student.department,
    StudentCode: student.StudentCode ?? student.studentCode,
    CohortId: student.CohortId ?? student.cohortId,
    Cohort: student.Cohort ?? student.cohort,
    CampusId: student.CampusId ?? student.campusId,
    Campus: student.Campus ?? student.campus,
    MajorSubject: student.MajorSubject ?? student.majorSubject,
    Gender: student.Gender ?? student.gender,
    FatherName: student.FatherName ?? student.fatherName,
    IsActive: student.IsActive ?? student.isActive,
    Section: sectionLabel || rawSection || null,
  };
}

function getStudentArray(response: unknown): Student[] {
  if (Array.isArray(response)) return response.map(normalizeStudent);

  if (response && typeof response === "object") {
    const result = response as Record<string, unknown>;
    for (const key of ["students", "Students", "data", "Data", "items", "Items", "results", "Results", "$values"]) {
      if (key in result) return getStudentArray(result[key]);
    }
  }

  throw new Error("The server returned an invalid student list.");
}

export type CreateStudentPayload = {
  fullName: string;
  email: string;
  phoneNumber: string;
  whatsAppNumber: string;
  photoUrl?: string;
  dateOfBirth: string | null;
  enrollmentDate: string;
  cnic: string;
  sectionId: string;
  departmentId: string;
  studentCode: string;
  fatherName: string;
  gender: string;
  majorSubject: string;
  cohortId: string;
  campusId: string;
};

export async function createStudent(payload: CreateStudentPayload) {
  return apiFetch<{ emailSent?: boolean }>("/api/student", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listStudents() {
  const response = await apiFetch<unknown>("/api/student");
  return getStudentArray(response);
}

export async function getStudentById(id: string) {
  const student = await apiFetch<Student>(`/api/student/${id}`);
  return normalizeStudent(student);
}

export async function listStudentsBySectionId(sectionId: string) {
  const response = await apiFetch<unknown>(`/api/student/section/${encodeURIComponent(sectionId)}`);
  return getStudentArray(response);
}

export async function updateStudent(id: string, payload: CreateStudentPayload) {
  // An empty departmentId cannot bind to the API's Guid?; omitting it keeps the current department
  const { departmentId, ...rest } = payload;
  return apiFetch<Student>(`/api/student/${id}`, {
    method: "PUT",
    body: JSON.stringify(departmentId ? payload : rest),
  });
}

/** Activates or deactivates a student; inactive students cannot sign in. */
export async function setStudentStatus(id: string, isActive: boolean) {
  const student = await apiFetch<Student>(`/api/student/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ isActive }),
  });
  return normalizeStudent(student);
}

export async function deleteStudent(id: string) {
  return apiFetch<{ message?: string; deactivated?: boolean }>(`/api/student/${id}`, { method: "DELETE" });
}

export async function moveClassUp() {
  return apiFetch<{ moved: string[]; alumni: string[]; skipped: string[] }>("/api/student/move-class-up", { method: "POST" });
}

export async function promoteStudent(id: string, sectionId: string) {
  return apiFetch<void>(`/api/student/${id}/promote`, { method: "POST", body: JSON.stringify({ sectionId }) });
}

export async function resetStudentPassword(id: string) {
  return apiFetch<{ emailSent: boolean; message: string }>(`/api/student/${id}/reset-password`, { method: "POST" });
}

export async function listAlumni() {
  const response = await apiFetch<unknown>("/api/student/alumni");
  return getStudentArray(response);
}

export async function exportStudents() {
  return apiDownload("/api/student/export");
}