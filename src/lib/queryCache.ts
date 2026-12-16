"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Entry = { data: unknown };

const cache = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

export const queryKeys = {
  students: "students",
  teachers: "teachers",
  courses: "courses",
  sections: "sections",
  roles: "roles",
  departments: "departments",
  fees: "fees",
  hodAssignments: "hod-assignments",
  adminDashboard: "dashboard-admin",
  hodDashboard: "dashboard-hod",
  teacherDashboard: "dashboard-teacher",
  overview: "dashboard-overview",
  lookups: (kind: string) => `lookups:${kind}`,
};

export function invalidateQuery(key: string) {
  cache.delete(key);
  listeners.get(key)?.forEach((listener) => listener());
}

export function useCachedQuery<T>(key: string, fetcher: () => Promise<T>) {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const cached = cache.get(key) as { data: T } | undefined;
  const [data, setDataState] = useState<T | undefined>(cached?.data);
  const [loading, setLoading] = useState(cached === undefined);
  const [error, setError] = useState<unknown>(null);
  const hasData = useRef(cached !== undefined);

  const setData = useCallback(
    (updater: T | ((current: T | undefined) => T)) => {
      setDataState((current) => {
        const next = typeof updater === "function" ? (updater as (value: T | undefined) => T)(current) : updater;
        cache.set(key, { data: next });
        hasData.current = true;
        return next;
      });
    },
    [key],
  );

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const existing = cache.get(key) as { data: T } | undefined;
      if (existing) {
        hasData.current = true;
        setDataState(existing.data);
      }
      if (!hasData.current) setLoading(true);
      try {
        const result = await fetcherRef.current();
        cache.set(key, { data: result });
        hasData.current = true;
        if (!cancelled) {
          setDataState(result);
          setError(null);
        }
      } catch (reason) {
        if (!cancelled) setError(reason);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const bucket = listeners.get(key) ?? new Set<() => void>();
    listeners.set(key, bucket);
    bucket.add(run);
    void run();

    return () => {
      cancelled = true;
      bucket.delete(run);
    };
  }, [key]);

  return { data, setData, loading: loading && data === undefined, error };
}
