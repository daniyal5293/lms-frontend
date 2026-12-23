"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { StatSkeleton } from "@/src/components/ui/Skeleton";
import { Card } from "@/src/components/ui/Card";
import { ApiError } from "@/src/lib/api/client";
import {
  getAdminDashboard,
  getHodDashboard,
  getTeacherDashboard,
  type AdminDashboard as AdminData,
  type HodDashboard as HodData,
  type TeacherDashboard as TeacherData,
} from "@/src/lib/api/dashboard.api";
import { formatSectionText } from "@/src/lib/utils";

const percentOrDash = (value: number | null | undefined) => (value === null || value === undefined ? "–" : `${value}%`);

function useDashboard<T>(key: string, load: () => Promise<T>) {
  const { data, loading, error } = useCachedQuery(key, load);
  const message = error instanceof ApiError ? error.message : error ? "Unable to load the dashboard." : "";
  return { data: data ?? null, error: message, loading };
}

function DashboardState({ error, loading }: { error: string; loading?: boolean }) {
  if (loading && !error) return <StatSkeleton count={5} />;
  return <Card className="text-sm theme-text-muted">{error || "Loading dashboard..."}</Card>;
}

function Kpi({ href, label, value, hint }: { href: string; label: string; value: ReactNode; hint?: string }) {
  return (
    <Link href={href} className="block border border-[var(--border)] bg-white px-3 py-3 hover:bg-[var(--primary-soft)]">
      <p className="text-xs uppercase tracking-wide theme-text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums theme-text">{value}</p>
      {hint ? <p className="mt-0.5 text-xs theme-text-soft">{hint}</p> : null}
    </Link>
  );
}

function GridTable({ title, head, rows }: { title: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <section className="border border-[var(--border)] bg-white">
      <h2 className="border-b border-[var(--border)] px-3 py-2 text-sm font-semibold theme-text">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-3 py-4 text-sm theme-text-muted">Nothing to show yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs theme-text-muted">
                {head.map((cell) => <th key={cell} className="px-3 py-1.5 font-medium">{cell}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t border-[var(--border)]">
                  {row.map((cell, cellIndex) => <td key={cellIndex} className="px-3 py-1.5 theme-text">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminDashboard() {
  const { data, error, loading } = useDashboard<AdminData>(queryKeys.adminDashboard, getAdminDashboard);
  if (!data) return <DashboardState error={error} loading={loading} />;
  const money = (value: number) => `${data.fees.currency} ${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Kpi href="/admin/students" label="Students" value={data.activeStudents} hint={`${data.totalStudents} on record`} />
        <Kpi href="/admin/teachers" label="Teachers" value={data.teachers} />
        <Kpi href="/admin/sections" label="Sections" value={data.sections} />
        <Kpi href="/admin/courses" label="Courses" value={data.courses} />
        <Kpi href="/admin/fees" label="Collected" value={money(data.fees.collected)} hint={`${data.fees.invoices} challans`} />
        <Kpi href="/admin/fees" label="Outstanding" value={money(data.fees.outstanding)} hint={`${money(data.fees.overdue)} overdue`} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <GridTable title="Enrolment by cohort" head={["Cohort", "Students"]} rows={data.enrolmentByCohort.map((row) => [row.label, row.value])} />
        <GridTable title="Departments" head={["Department", "Students", "Teachers"]} rows={data.departments.map((row) => [row.name, row.students, row.teachers])} />
        <GridTable title="Attendance" head={["Present", "Late", "Leave", "Absent", "Rate"]} rows={[[data.attendance.present, data.attendance.late, data.attendance.leave, data.attendance.absent, percentOrDash(data.attendance.rate)]]} />
        <GridTable title="Challan collection" head={["Month", "Billed", "Collected"]} rows={data.fees.months.map((month) => [month.label, money(month.billed), money(month.collected)])} />
      </div>
    </div>
  );
}

export function HodDashboard() {
  const { data, error, loading } = useDashboard<HodData>(queryKeys.hodDashboard, getHodDashboard);
  if (!data) return <DashboardState error={error} loading={loading} />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        <Kpi href="/hod/alumni" label="Students" value={data.students} hint={data.department} />
        <Kpi href="/hod" label="Teachers" value={data.teachers} hint={data.department} />
        <Kpi href="/hod" label="Sections" value={data.sections} />
        <Kpi href="/hod" label="Attendance" value={percentOrDash(data.attendanceRate)} />
        <Kpi href="/hod/exam-types" label="Average score" value={percentOrDash(data.averageScore)} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <GridTable title="Students by section" head={["Section", "Students"]} rows={data.studentsBySection.map((row) => [formatSectionText(row.label), row.value])} />
        <GridTable title="Course results" head={["Course", "Average", "Results"]} rows={data.coursePerformance.map((row) => [row.label, percentOrDash(row.average), row.results])} />
        <GridTable title="Attendance, last 12 weeks" head={["Week", "Rate", "Marked"]} rows={data.attendanceTrend.map((row) => [row.label, percentOrDash(row.rate), row.marked])} />
        <GridTable title="Teachers" head={["Teacher", "Exams", "Results", "Score", "Attendance"]} rows={data.teacherPerformance.map((row) => [row.name, row.exams, row.results, percentOrDash(row.averageScore), percentOrDash(row.attendanceRate)])} />
      </div>
    </div>
  );
}

export function TeacherDashboard() {
  const { data, error, loading } = useDashboard<TeacherData>(queryKeys.teacherDashboard, getTeacherDashboard);
  if (!data) return <DashboardState error={error} loading={loading} />;
  if (data.sections === 0) {
    return <Card className="text-sm theme-text">No section is assigned yet. Please contact the HOD.</Card>;
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Kpi href="/teacher/attendance" label="Sections" value={data.sections} />
        <Kpi href="/teacher/students" label="Students" value={data.students} />
        <Kpi href="/teacher" label="Exams" value={data.exams} />
        <Kpi href="/teacher" label="Awaiting results" value={data.examsAwaitingResults} />
        <Kpi href="/teacher/attendance" label="Attendance" value={percentOrDash(data.attendanceRate)} />
        <Kpi href="/teacher" label="Average score" value={percentOrDash(data.averageScore)} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <GridTable title="Attendance by section" head={["Section", "Rate", "Marked"]} rows={data.attendanceBySection.map((row) => [formatSectionText(row.label), percentOrDash(row.rate), row.total])} />
        <GridTable title="Subject results" head={["Subject", "Average", "Low", "High"]} rows={data.subjectResults.map((row) => [row.label, percentOrDash(row.average), percentOrDash(row.lowest), percentOrDash(row.highest)])} />
        <GridTable title="Recent exams" head={["Exam", "Average", "Results"]} rows={data.examPerformance.map((row) => [row.label, percentOrDash(row.average), row.results])} />
        <GridTable title="Score bands" head={["Band", "Results"]} rows={data.scoreBands.map((row) => [row.label, row.value])} />
      </div>
    </div>
  );
}
