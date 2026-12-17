"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/src/components/auth/ProtectedRoute";
import { AppShell } from "@/src/components/layout/AppShell";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { useNotifications } from "@/src/components/providers/NotificationProvider";
import { listSections, deleteSection } from "@/src/lib/api/sections.api";
import { ApiError } from "@/src/lib/api/client";
import type { Section } from "@/src/lib/types";
import { invalidateQuery, queryKeys, useCachedQuery } from "@/src/lib/queryCache";
import { TableSkeleton } from "@/src/components/ui/Skeleton";
import { IconAction, IconActions } from "@/src/components/ui/IconAction";
import { AccessGate } from "@/src/components/layout/ScreenAccess";

export default function AdminSectionsPage() {
  const router = useRouter();
  const { notify } = useNotifications();
  const { data, loading, error } = useCachedQuery(queryKeys.sections, listSections);
  const sections = data ?? [];
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (error) notify("error", "Section load failed", error instanceof ApiError ? error.message : "Unable to load sections.");
  }, [error, notify]);

  const filteredSections = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return sections;
    return sections.filter((section) => {
      return `${section.Name ?? section.sectionName ?? ""} ${section.IntermediateClass ?? section.intermediateClass ?? ""} ${section.StartDate ?? section.startDate ?? ""}`.toLowerCase().includes(value);
    });
  }, [query, sections]);

  const handleDelete = async (section: Section) => {
    const id = section.Id ?? section.id ?? section.sectionId ?? section.section_id;
    if (!id) return;
    const confirmed = window.confirm(`Delete section ${section.Name ?? section.sectionName}? This action cannot be undone.`);
    if (!confirmed) return;

    try {
      await deleteSection(id);
      notify("success", "Section deleted", "The section was removed successfully.");
      invalidateQuery(queryKeys.sections);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Unable to delete section.";
      notify("error", "Deletion failed", message);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AppShell>
        <PageHeader
        title="Sections"
        description="Manage academic sections, class levels, start dates, and status."
        actions={<AccessGate action="create"><Button variant="primary" onClick={() => router.push("/admin/sections/new")}>Create Section</Button></AccessGate>}
      />

      <Card className="mb-3">
        <div className="max-w-md">
          <Input
            label="Search"
            placeholder="Search by name or course"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </Card>

      <Card>
        {loading ? <TableSkeleton columns={4} /> : filteredSections.length === 0 ? (
          <div className="py-8 text-center">
            <h3 className="text-lg font-semibold theme-text">No sections found</h3>
            <p className="mt-2 text-sm theme-text-muted">There are currently no sections available.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="record-table min-w-full text-left text-sm theme-text">
              <thead className="border-b border-black/10">
                <tr>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Section</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Class</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Start date</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Status</th>
                  <th className="px-2.5 py-1.5 font-medium theme-text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSections.map((section) => {
                  const sectionId = section.Id ?? section.id ?? section.sectionId ?? section.section_id ?? section.Name ?? section.sectionName ?? "section";
                  const sectionName = section.Name ?? section.sectionName ?? "Unnamed section";
                  const intermediateClass = section.IntermediateClass ?? section.intermediateClass ?? "Not provided";
                  const startDate = section.StartDate ?? section.startDate;
                  const isActive = section.IsActive ?? section.isActive ?? false;
                  return (
                    <tr key={sectionId} className="border-b border-black/5">
                      <td data-label="Section" className="px-2.5 py-1.5 font-medium theme-text">{sectionName}</td>
                      <td data-label="Class" className="px-2.5 py-1.5 theme-text-soft">{intermediateClass}</td>
                      <td data-label="Start date" className="px-2.5 py-1.5 theme-text-soft">{startDate ? new Date(startDate).toLocaleString() : "Not provided"}</td>
                      <td data-label="Status" className="px-2.5 py-1.5 theme-text-soft">{isActive ? "Active" : "Inactive"}</td>
                      <td data-label="Actions" className="px-2.5 py-1.5">
                        <IconActions>
                          <IconAction label="View" icon="view" onClick={() => router.push(`/admin/sections/${sectionId}`)} />
                          <IconAction label="Edit" icon="edit" onClick={() => router.push(`/admin/sections/${sectionId}/edit`)} />
                          <IconAction label="Delete" icon="delete" tone="danger" onClick={() => handleDelete(section)} />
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
      </AppShell>
    </ProtectedRoute>
  );
}






