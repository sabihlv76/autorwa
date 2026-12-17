"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { actionLabel } from "@/features/admin/lib/auditLog";
import type { AuditLogFacets } from "@/repositories/auditLogRepository";

const FIELD =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 focus:border-accent focus:bg-white focus:outline-none";

/** Every change rewrites the URL (back to page 1); the server page does the filtering. */
export function AuditFilters({ facets, total }: { facets: AuditLogFacets; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  function apply(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Debounce the free-text box so typing doesn't run a query per keystroke.
  useEffect(() => {
    if (search === (searchParams.get("q") ?? "")) return;
    const timer = setTimeout(() => apply({ q: search.trim() }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const action = searchParams.get("action") ?? "";
  const actor = searchParams.get("actor") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const hasActiveFilters = Boolean(action || actor || from || to || search.trim());

  return (
    <div className="mb-6 space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.7fr]">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          >
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            placeholder="Search admin, listing or person…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search"
            className={`${FIELD} pl-9`}
          />
        </div>

        <select value={action} onChange={(e) => apply({ action: e.target.value })} aria-label="Event type" className={FIELD}>
          <option value="">All event types</option>
          {facets.actions.map((a) => (
            <option key={a.action} value={a.action}>
              {actionLabel(a.action)} ({a.count})
            </option>
          ))}
        </select>

        <select value={actor} onChange={(e) => apply({ actor: e.target.value })} aria-label="Admin" className={FIELD}>
          <option value="">All admins</option>
          {facets.actors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.count})
            </option>
          ))}
        </select>

        {/* Wraps to two lines rather than clipping: a native date input has a
            minimum width flexbox can't shrink it below on narrow phones. */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => apply({ from: e.target.value })}
            aria-label="From date"
            className={`${FIELD} min-w-[120px] flex-1 px-2.5 text-xs`}
          />
          <span className="shrink-0 text-xs text-zinc-300">to</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => apply({ to: e.target.value })}
            aria-label="To date"
            className={`${FIELD} min-w-[120px] flex-1 px-2.5 text-xs`}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
          <p className="text-xs text-zinc-500">
            <span className="font-bold text-black">{total.toLocaleString()}</span>{" "}
            {total === 1 ? "entry matches" : "entries match"} these filters
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              router.replace(pathname, { scroll: false });
            }}
            className="flex items-center gap-1 text-xs font-semibold text-zinc-500 transition-colors hover:text-red-600"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
