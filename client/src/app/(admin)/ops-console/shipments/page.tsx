import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusUpdateForm } from "@/components/admin/StatusUpdateForm";
import { updateShipmentRequestStatusAction } from "@/features/admin/actions/updateShipmentRequestStatus";
import { SHIPMENT_STATUSES, type ShipmentStatus } from "@/features/shipping/lib/options";
import { toWhatsAppDigits } from "@/features/shipping/lib/phone";
import { requireAdminPage } from "@/lib/auth/requireAdmin";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import * as shipmentRequestRepository from "@/repositories/shipmentRequestRepository";

const PAGE_SIZE = 20;

const LABELS = {
  category: { vehicle: "Vehicle", spare_part: "Spare part", other: "Other item" },
  origin: {
    any: "Any origin",
    japan: "Japan",
    uae: "UAE (Dubai)",
    china: "China",
    usa: "USA",
    europe: "Europe",
    other: "Other origin",
  },
  method: { advise: "Shipping: advise", sea: "By sea", air: "By air" },
} as const;

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Kigali",
  dateStyle: "medium",
  timeStyle: "short",
});

function humanize(value: string) {
  return value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export default async function AdminShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  await requireAdminPage("shipments");
  const resolved = await searchParams;
  const page = Number(resolved.page) || 1;
  const status = SHIPMENT_STATUSES.includes(resolved.status as ShipmentStatus)
    ? (resolved.status as ShipmentStatus)
    : undefined;

  const { items, totalPages, totalItems } = await shipmentRequestRepository.findMany({
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  const tab = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
      active ? "bg-accent text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
    }`;

  return (
    <div>
      <AdminPageHeader
        title="Import requests"
        subtitle="Items customers asked us to source abroad and ship to Rwanda."
        breadcrumbs={[{ label: "Customers" }, { label: "Import requests" }]}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/ops-console/shipments" className={tab(!status)}>
          All
        </Link>
        {SHIPMENT_STATUSES.map((s) => (
          <Link key={s} href={`/ops-console/shipments?status=${s}`} className={tab(status === s)}>
            {humanize(s)}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white py-12 text-center text-sm text-zinc-400 shadow-sm">
          {status ? `No requests are ${humanize(status).toLowerCase()}.` : "No import requests yet."}
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((request) => {
            const message = `Hello ${request.customerName}, this is Autorwa about your import request ${request.reference} (${request.title}).`;
            const chips = [
              LABELS.category[request.category],
              `Qty ${request.quantity}`,
              LABELS.origin[request.origin],
              LABELS.method[request.shippingMethod],
              `To ${request.deliveryCity}`,
              request.budget
                ? `Budget ${request.budget.amount.toLocaleString()} ${request.budget.currency}`
                : "No budget given",
            ];
            return (
              <li key={request.id} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-zinc-400">
                      {request.reference} · {dateTime.format(new Date(request.createdAt))}
                    </p>
                    <h2 className="mt-1 text-base font-bold text-black">{request.title}</h2>
                    <p className="mt-0.5 text-sm text-zinc-500">
                      {request.customerName} · {request.phone}
                      {request.email && <> · {request.email}</>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <a
                      href={buildWhatsAppUrl(toWhatsAppDigits(request.phone), message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-green-700 hover:text-green-900"
                    >
                      WhatsApp customer
                    </a>
                    <StatusUpdateForm
                      id={request.id}
                      currentStatus={request.status}
                      statusOptions={[...SHIPMENT_STATUSES]}
                      onUpdate={updateShipmentRequestStatusAction}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {chips.map((chip) => (
                    <span key={chip} className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                      {chip}
                    </span>
                  ))}
                </div>

                <p className="mt-3 whitespace-pre-line text-sm text-zinc-700">{request.specification}</p>
                {request.notes && (
                  <p className="mt-2 whitespace-pre-line text-xs text-zinc-500">Notes: {request.notes}</p>
                )}

                {request.images.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {request.images.map((url, index) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-20 w-20 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100"
                        title={`Photo ${index + 1}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Photo ${index + 1} for ${request.title}`} className="h-full w-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-xs font-semibold text-zinc-500">{totalItems} requests</span>
          <div className="flex gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/ops-console/shipments?page=${p}${status ? `&status=${status}` : ""}`}
                className={`rounded-md border px-2 py-1 ${p === page ? "border-accent bg-accent text-white" : "border-zinc-300 text-black"}`}
              >
                {p}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
