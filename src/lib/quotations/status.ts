import type { Prisma } from "../../generated/prisma/client";

/**
 * Client decision 2 Dec (R1) — the internal quotation statuses: Sent (waiting for the customer), Unpaid (the customer
 * accepted it, not paid yet), Selected (accepted and paid) and Expired. An unsent draft stays "Draft" (not a status the
 * customer ever saw). Derived, never stored. Customers read "Quotation Accepted" (ServiceStatus.customerLabel).
 * Client-safe (type import only); the one place every list, card, filter and export takes it from.
 */
export const QUOTATION_STATUSES = ["SENT", "SELECTED", "UNPAID", "EXPIRED"] as const;
export type QuotationStatusFilter = (typeof QUOTATION_STATUSES)[number];
export type QuotationStatus = QuotationStatusFilter | "DRAFT";

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  SENT: "Sent",
  SELECTED: "Selected",
  UNPAID: "Unpaid",
  EXPIRED: "Expired",
  DRAFT: "Draft",
};

export const QUOTATION_STATUS_STYLES: Record<QuotationStatus, string> = {
  SENT: "bg-accent/10 text-accent-on-light",
  SELECTED: "bg-success/10 text-success",
  UNPAID: "bg-warning/10 text-warning",
  EXPIRED: "bg-error/10 text-error",
  DRAFT: "bg-ink-primary/[0.06] text-ink-secondary",
};

interface StatusInput {
  isSelected: boolean;
  isExpired: boolean;
  isDraft?: boolean;
  validityExpiresAt: Date | string | null;
  /** The lead has a successful payment. */
  paid: boolean;
}

/** A draft's own validity only matters once it is sent; a draft closed by another quotation's selection is Expired. */
export function quotationStatus(quotation: StatusInput, now: Date | number = Date.now()): QuotationStatus {
  if (quotation.isSelected) return quotation.paid ? "SELECTED" : "UNPAID";
  if (quotation.isExpired) return "EXPIRED";
  if (quotation.isDraft) return "DRAFT";
  return quotation.validityExpiresAt !== null && new Date(quotation.validityExpiresAt).getTime() < Number(now) ? "EXPIRED" : "SENT";
}

const PAID_LEAD: Prisma.LeadWhereInput = { bookings: { some: { payments: { some: { status: "SUCCESS" } } } } };

/** The same rules as a Prisma filter. */
export function quotationStatusWhere(status: QuotationStatusFilter | undefined, now: Date): Prisma.QuotationWhereInput {
  switch (status) {
    case "SELECTED":
      return { isSelected: true, lead: PAID_LEAD };
    case "UNPAID":
      return { isSelected: true, lead: { NOT: PAID_LEAD } };
    case "EXPIRED":
      return { isSelected: false, OR: [{ isExpired: true }, { isDraft: false, validityExpiresAt: { lt: now } }] };
    case "SENT":
      return { isSelected: false, isExpired: false, isDraft: false, OR: [{ validityExpiresAt: null }, { validityExpiresAt: { gte: now } }] };
    default:
      return {};
  }
}
