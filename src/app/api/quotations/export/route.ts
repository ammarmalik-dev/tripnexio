import type { Prisma } from "@/generated/prisma/client";
import { quotationPaymentWhere } from "@/lib/quotations/payment-filter";
import type { NextRequest } from "next/server";
import { quotationListQuerySchema } from "@/lib/validation/quotation-query-schema";
import { jsonError } from "@/lib/api/respond";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/require-permission";
import { exportScopedSession } from "@/lib/auth/service-actions";
import { serviceTypeCondition, isServiceScopeUnrestricted } from "@/lib/auth/service-scope";
import { leadReference } from "@/lib/leads/reference";
import { csvExportResponse, EXPORT_QUERY_TAKE, exportFiltersFromSearchParams } from "@/lib/csv/export-guard";
import { SERVICE_TYPE_LABELS } from "@/lib/crm/labels";
import { QUOTATION_STATUS_LABELS, quotationStatus, quotationStatusWhere } from "@/lib/quotations/status";

/**
 * Step 54 — CSV export for the standalone Quotations list, respecting the
 * screen's own active filters. Mirrors GET /api/quotations's standalone-
 * list where-clause exactly, minus pagination.
 */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("quotations.view");
  if (auth.error) return auth.error;
  // Admin handover §1 — staff with service-wise permissions export only services carrying EXPORT.
  const exportSession = exportScopedSession(auth.session);

  const { searchParams } = new URL(request.url);
  const parsed = quotationListQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return jsonError(400, "Invalid query parameters.", parsed.error.flatten().fieldErrors);
  }
  const { serviceType, status, search, dateFrom, dateTo } = parsed.data;
  const now = new Date();

  const where: Prisma.QuotationWhereInput = {
    AND: [quotationPaymentWhere(parsed.data.paymentStatus), quotationStatusWhere(status, now)],
    ...(dateFrom || dateTo
      ? { createdAt: { ...(dateFrom ? { gte: new Date(dateFrom) } : {}), ...(dateTo ? { lte: new Date(dateTo) } : {}) } }
      : {}),
    ...(serviceType || search || !isServiceScopeUnrestricted(exportSession)
      ? {
          lead: {
            ...serviceTypeCondition(exportSession, serviceType),
            ...(search
              ? {
                  customer: {
                    OR: [
                      { name: { contains: search, mode: "insensitive" as const } },
                      { mobile: { contains: search, mode: "insensitive" as const } },
                    ],
                  },
                }
              : {}),
          },
        }
      : {}),
  };

  const quotations = await db.quotation.findMany({
    take: EXPORT_QUERY_TAKE,
    where,
    include: { lead: { include: { customer: true, bookings: { select: { payments: { where: { status: "SUCCESS" }, select: { id: true }, take: 1 } } } } } },
    orderBy: { createdAt: "desc" },
  });

  return csvExportResponse({
    exportName: "quotations",
    filename: `quotations-${new Date().toISOString().slice(0, 10)}.csv`,
    rows: quotations,
    byUserId: auth.session.id,
    filters: exportFiltersFromSearchParams(searchParams),
    columns: [
      { key: "leadReferenceId", header: "Lead Reference", value: (row) => leadReference(row.lead) },
      { key: "service", header: "Service", value: (row) => SERVICE_TYPE_LABELS[row.lead.serviceType] },
      { key: "status", header: "Status", value: (row) => QUOTATION_STATUS_LABELS[quotationStatus({ ...row, paid: row.lead.bookings.some((booking) => booking.payments.length > 0) }, now)] },
      { key: "customerName", header: "Customer Name", value: (row) => row.lead.customer.name },
      { key: "customerMobile", header: "Customer Mobile", value: (row) => row.lead.customer.mobile },
      { key: "sellingPrice", header: "Selling Price", value: (row) => Number(row.sellingPrice) },
      { key: "margin", header: "Margin (internal)", value: (row) => Number(row.margin) },
      { key: "createdAt", header: "Created At", value: (row) => row.createdAt.toISOString() },
    ],
  });
}
