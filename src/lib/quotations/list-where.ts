import type { z } from "zod";
import type { Prisma } from "../../generated/prisma/client";
import { leadOwnershipWhere } from "../auth/ownership";
import { serviceTypeCondition } from "../auth/service-scope";
import { entrySourceWhere } from "../leads/entry-source";
import type { quotationListQuerySchema } from "../validation/quotation-query-schema";
import { quotationPaymentWhere } from "./payment-filter";
import { QUOTED_SERVICES } from "./quoted-services";
import { quotationStatusWhere } from "./status";

/** The Quotations list's filters — shared by the list and its CSV export, so both always show the same rows. */
export function quotationListWhere(
  session: Parameters<typeof leadOwnershipWhere>[0] & Parameters<typeof serviceTypeCondition>[0],
  query: z.infer<typeof quotationListQuerySchema>,
  now: Date
): Prisma.QuotationWhereInput {
  const { serviceType, status, search, dateFrom, dateTo, assignedStaffId, countryId, travelFrom, travelTo } = query;
  const lead: Prisma.LeadWhereInput[] = [
    // J3 — Special Fare / Visa Change / Visa Extension only.
    { serviceType: { in: QUOTED_SERVICES } },
    // Client testing 2026-10-09 (E7) — staff see quotations of their own + unassigned leads.
    leadOwnershipWhere(session),
    serviceTypeCondition(session, serviceType),
    entrySourceWhere(query.entrySource),
    assignedStaffId ? { assignedStaffId: assignedStaffId === "unassigned" ? null : assignedStaffId } : {},
    countryId ? { countryId } : {},
    travelFrom || travelTo
      ? { travelDate: { ...(travelFrom ? { gte: new Date(`${travelFrom}T00:00:00Z`) } : {}), ...(travelTo ? { lte: new Date(`${travelTo}T00:00:00Z`) } : {}) } }
      : {},
    search
      ? { customer: { OR: [{ name: { contains: search, mode: "insensitive" } }, { mobile: { contains: search, mode: "insensitive" } }] } }
      : {},
  ];
  return {
    AND: [quotationPaymentWhere(query.paymentStatus), quotationStatusWhere(status, now), { lead: { AND: lead } }],
    ...(dateFrom || dateTo ? { createdAt: { ...(dateFrom ? { gte: new Date(dateFrom) } : {}), ...(dateTo ? { lte: new Date(dateTo) } : {}) } } : {}),
  };
}
