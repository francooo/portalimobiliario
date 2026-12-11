"use client";

import { useRouter } from "next/navigation";
import { SORTS } from "@/lib/catalog";
import { searchHref, type UrlFilters } from "@/lib/search-url";

export function SortSelect({ filters, basePath }: { filters: UrlFilters; basePath: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">Ordenar por:</span>
      <select
        value={filters.ordem}
        onChange={(e) => router.push(searchHref({ ...filters, ordem: e.target.value as UrlFilters["ordem"], page: 1 }, basePath))}
        className="h-11 rounded-lg border border-line bg-white px-3 pr-8 text-sm focus:border-amber focus:outline-none"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}
