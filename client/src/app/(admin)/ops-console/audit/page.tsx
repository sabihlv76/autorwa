import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AuditFilters } from "@/components/admin/AuditFilters";
import {
  actionLabel,
  auditFilterQuery,
  auditPills,
  auditSubject,
  parseAuditFilters,
  type AuditSearchParams,
} from "@/features/admin/lib/auditLog";
import { requireAdminPage } from "@/lib/auth/requireAdmin";
import * as auditLogRepository from "@/repositories/auditLogRepository";

const PAGE_SIZE = 50;

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Kigali",
  dateStyle: "medium",
  timeStyle: "short",
});

const PAGER =
  "flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-600 transition-colors hover:bg-zinc-50";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d={direction === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  await requireAdminPage("audit");
  const params = await searchParams;
  const filters = parseAuditFilters(params);
  const requestedPage = Math.max(1, Number(params.page) || 1);

  const [{ items, total, totalPages }, facets] = await Promise.all([
    auditLogRepository.search(filters, { page: requestedPage, pageSize: PAGE_SIZE }),
    auditLogRepository.facets(),
  ]);
  const page = Math.min(requestedPage, totalPages);
  const filterQuery = auditFilterQuery(params);
  const hasActiveFilters = filterQuery.length > 0;
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);
  const pageHref = (p: number) => {
    const query = new URLSearchParams(filterQuery);
    if (p > 1) query.set("page", String(p));
    const qs = query.toString();
    return qs ? `/ops-console/audit?${qs}` : "/ops-console/audit";
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminPageHeader
        title="Audit log"
        subtitle="A record of every change made in this console."
        breadcrumbs={[{ label: "Security" }, { label: "Audit log" }]}
        action={
          total > 0 ? (
            // A plain download link: the same-origin request carries the
            // admin session, and the response's Content-Disposition saves it.
            <a
              href={`/api/admin/audit/export${filterQuery ? `?${filterQuery}` : ""}`}
              className="flex items-center gap-2 rounded-md border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Export CSV{hasActiveFilters ? " (filtered)" : ""}
            </a>
          ) : undefined
        }
      />

      <AuditFilters facets={facets} total={total} />

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between border-b border-zinc-100 pb-4">
          <h2 className="font-bold text-black">{hasActiveFilters ? "Filtered events" : "All events"}</h2>
          <span className="text-xs font-semibold text-zinc-400">
            {total === 0 ? "No entries" : `Showing ${rangeStart}–${rangeEnd} of ${total.toLocaleString()}`}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-zinc-400">
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-zinc-300" aria-hidden="true">
              <path d="M3 12h4l3-8 4 16 3-8h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {hasActiveFilters ? "Nothing matches these filters" : "No activity yet"}
          </div>
        ) : (
          <ol>
            {items.map((entry, index) => {
              const pills = auditPills(entry.metadata);
              return (
                <li key={entry.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent-dark ring-2 ring-white">
                      <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                        <path
                          d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    {index < items.length - 1 && <div className="my-1 w-px flex-1 bg-zinc-100" />}
                  </div>
                  <div className="min-w-0 flex-1 pb-5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-zinc-800">{actionLabel(entry.action)}</p>
                      <time dateTime={entry.createdAt} className="whitespace-nowrap text-[10px] text-zinc-400">
                        {dateTime.format(new Date(entry.createdAt))}
                      </time>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {entry.adminName ?? entry.adminEmail ?? "Deleted account"} ·{" "}
                      <span className="font-semibold text-zinc-600">{auditSubject(entry)}</span>
                    </p>
                    {pills.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {pills.map((pill) => (
                          <span key={pill} className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
                            {pill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={PAGER}>
              <Chevron direction="left" /> Previous
            </Link>
          ) : (
            <span className={`${PAGER} pointer-events-none opacity-40`}>
              <Chevron direction="left" /> Previous
            </span>
          )}
          <span className="text-xs font-semibold text-zinc-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className={PAGER}>
              Next <Chevron direction="right" />
            </Link>
          ) : (
            <span className={`${PAGER} pointer-events-none opacity-40`}>
              Next <Chevron direction="right" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
