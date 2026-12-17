import { NextResponse } from "next/server";
import { actionLabel, auditSubject, parseAuditFilters } from "@/features/admin/lib/auditLog";
import { requireAdminAction } from "@/lib/auth/requireAdmin";
import * as auditLogRepository from "@/repositories/auditLogRepository";

function csvCell(value: unknown): string {
  let text = value === undefined || value === null ? "" : String(value);
  // Spreadsheet apps run a cell that starts with = + - @ as a formula.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The audit log as CSV, with the same filters as the page. */
export async function GET(request: Request) {
  const session = await requireAdminAction("audit");
  if (!session) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const entries = await auditLogRepository.exportAll(parseAuditFilters(params));

  const header = ["When (UTC)", "Admin", "Admin email", "Event", "Action code", "About", "Target type", "Target id", "Details"];
  const rows = entries.map((entry) => [
    entry.createdAt,
    entry.adminName ?? "Deleted account",
    entry.adminEmail ?? "",
    actionLabel(entry.action),
    entry.action,
    auditSubject(entry),
    entry.targetType,
    entry.targetId,
    entry.metadata ? JSON.stringify(entry.metadata) : "",
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const day = new Date().toISOString().slice(0, 10);

  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="autorwa-audit-log-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
