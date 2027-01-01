import { reviseForCancelledPassengers } from "./revise-for-cancellation";
import crypto from "crypto";
import { db } from "../db";
import { leadReference } from "../leads/reference";
import { serviceInvoiceFee } from "./service-fee";
import { subServiceLabel } from "../leads/sub-service-label";
import { SERVICE_TYPE_LABELS } from "../crm/labels";
import { siteConfig } from "../site-config";
import { parseInvoiceLines } from "./invoice-lines";
import { getInvoiceCompanyDetails } from "./company-config";
import { ensureInvoiceNumber } from "./invoice-number";
import { invoiceNumberToSlug } from "./invoice-filters";
import { invoiceSettlementStatus } from "./invoice-status";
import type { InvoiceCompanyDetails } from "./render-invoice";
import type { Quotation } from "../../generated/prisma/client";
import type { ServiceType } from "../../generated/prisma/enums";

/**
 * Client corrections 2026-10-05 — everything an invoice shows, built from a
 * payment (Tax Invoice / Invoice) or a quotation (Proforma), in the layout of
 * the client's sample: government/airline fee apart from the service fee,
 * one line per passenger type, SAC per service, tax and total summaries and
 * a "scan to verify" link (no Amount Paid / Balance Due — client doc 2026-10-15, G1). Pure data — the PDF
 * is drawn by render-invoice.ts.
 */
export interface InvoiceDocumentLine {
  description: string;
  sac: string | null;
  quantity: number;
  /** Line totals (unit × quantity). */
  governmentFee: number;
  serviceFee: number;
  gstAmount: number;
}

export interface InvoiceDocument {
  title: "TAX INVOICE" | "INVOICE" | "PROFORMA INVOICE";
  invoiceNumber: string;
  issuedAt: Date;
  bookingId: string | null;
  leadReference: string;
  serviceLabel: string;
  subService: string | null;
  paxCount: number | null;
  bookingDate: Date | null;
  travelDate: string | null;
  /** Client doc 2026-10-15 (G2) — Cancelled once the booking is cancelled, Refunded once the refund completed. */
  paymentStatus: "Paid" | "Pending" | "Estimate" | "Cancelled" | "Refunded" | "Partially Refunded";
  /** Client doc 2026-10-15 (G3/G4) — the third-party fee column's name for this service (Vendor / Govt. / Airline fee). */
  feeLabel: string;
  customer: {
    name: string;
    mobile: string;
    email: string | null;
    /** Client corrections 2026-10-05 — billing details (Customer profile / Customer 360); null when not collected. */
    address: string | null;
    stateCode: string | null;
    gstin: string | null;
  };
  lines: InvoiceDocumentLine[];
  couponCode: string | null;
  couponDiscount: number;
  gstRatePercent: number;
  gstAmount: number;
  gatewayFee: number;
  grandTotal: number;
  /** Client doc 2026-10-15 (G6) — set when Admin edited this invoice. */
  editedNote: string | null;
  /** Client doc 16 Nov (H11) — set when the invoice was revised for the remaining passengers after a partial cancellation. */
  revisionNote?: string | null;
  verifyUrl: string | null;
  company: InvoiceCompanyDetails;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function invoiceCustomer(customer: {
  name: string;
  mobile: string;
  email: string | null;
  billingAddress: string | null;
  billingStateCode: string | null;
  gstin: string | null;
}): InvoiceDocument["customer"] {
  return {
    name: customer.name,
    mobile: customer.mobile,
    email: customer.email,
    address: customer.billingAddress,
    stateCode: customer.billingStateCode,
    gstin: customer.gstin,
  };
}

/** The Admin-set SAC code of a service (Admin → Services); null = no SAC printed (client reply 2026-10-13: no default SAC). */
export async function serviceSacCode(serviceType: string): Promise<string | null> {
  try {
    const service = await db.service.findUnique({ where: { code: serviceType }, select: { sacCode: true } });
    return service?.sacCode?.trim() || null;
  } catch {
    return null;
  }
}

/** Keyed hash for the "scan to verify" link, so invoice numbers can't be enumerated. */
export function invoiceVerifyKey(invoiceNumber: string): string | null {
  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(`invoice:${invoiceNumber}`).digest("hex").slice(0, 24);
}

function verifyUrlFor(invoiceNumber: string): string | null {
  const key = invoiceVerifyKey(invoiceNumber);
  return key ? `${siteConfig.url}/verify-invoice/${encodeURIComponent(invoiceNumberToSlug(invoiceNumber))}?k=${key}` : null;
}

/**
 * The service part of the price as invoice lines: the quotation's snapshotted
 * per-passenger lines when they add up to `serviceAmount`, else one line for
 * the whole amount with the quotation's government fee (capped).
 */
/** Client testing 2026-10-09 (G5) — services whose fines (overstay etc.) are pass-through fees, not our service fee. */
export const FINE_AS_FEE_SERVICES: readonly ServiceType[] = ["VISA_CHANGE", "VISA_EXTENSION"];

/**
 * The non-taxable part of a quotation: the Govt./Airline/Vendor fee, plus the fine (Visa Change / Extension) or the
 * staff's extra charges (client doc 16 Nov, I12 — "show additional charges under Vendor/Airline Fee, not in service fee").
 */
export function nonTaxableQuotationAmount(
  _serviceType: ServiceType,
  quotation: Pick<Quotation, "governmentFee" | "fineOrCharges"> | null
): number {
  if (!quotation) return 0;
  return round2(Number(quotation.governmentFee ?? 0) + Number(quotation.fineOrCharges ?? 0));
}

function priceLines(input: {
  serviceType: ServiceType;
  quotation: Pick<Quotation, "invoiceLines" | "governmentFee" | "fineOrCharges" | "otherCharges"> | null;
  serviceAmount: number;
  defaultDescription: string;
  sac: string | null;
}): Omit<InvoiceDocumentLine, "gstAmount">[] {
  const { serviceType, quotation, serviceAmount, defaultDescription, sac } = input;
  const fineIsFee = FINE_AS_FEE_SERVICES.includes(serviceType);
  const stored = quotation ? parseInvoiceLines(quotation.invoiceLines) : null;
  if (stored) {
    const lines = stored.map((line) => ({
      description: line.description,
      sac,
      quantity: line.quantity,
      governmentFee: round2(line.governmentFee * line.quantity),
      serviceFee: round2(line.serviceFee * line.quantity),
    }));
    const fine = round2(Number(quotation?.fineOrCharges ?? 0));
    const other = round2(Number(quotation?.otherCharges ?? 0));
    // Client doc 16 Nov (I12) — the fine / the staff's extra charges are pass-through: the Vendor/Airline fee column.
    if (fine > 0) lines.push({ description: fineIsFee ? "Fine" : "Extra charges", sac, quantity: 1, governmentFee: fine, serviceFee: 0 });
    if (other > 0) lines.push({ description: "Additional charges", sac, quantity: 1, governmentFee: 0, serviceFee: other });
    const sum = round2(lines.reduce((total, line) => total + line.governmentFee + line.serviceFee, 0));
    if (Math.abs(sum - serviceAmount) < 0.01) return lines;
  }
  const governmentFee = round2(Math.min(Math.max(quotation ? nonTaxableQuotationAmount(serviceType, quotation) : 0, 0), serviceAmount));
  return [{ description: defaultDescription, sac, quantity: 1, governmentFee, serviceFee: round2(serviceAmount - governmentFee) }];
}

/**
 * Client doc 16 Nov (I8 / D7 / E4) — the invoice / proforma shows the service's CONFIGURED service fee as the service
 * charge (GST on it), the fine (Visa Change / Extension) on its own "Fine" line, and the rest of the price as the
 * Govt./Airline/Vendor fee — never the whole amount or the company's profit as "service charge".
 */
function configuredFeeLines(input: {
  serviceType: ServiceType;
  quotation: Pick<Quotation, "fineOrCharges"> | null;
  serviceAmount: number;
  configuredFee: number;
  description: string;
  sac: string | null;
  /** Client 30 Dec (C-X1) — the combined fee covers every traveller on the booking/lead; Qty must say so, not always "1". */
  passengerCount?: number;
}): Omit<InvoiceDocumentLine, "gstAmount">[] {
  // Client doc 16 Nov (I12) — the fine (Visa Change / Extension) or the staff's extra charges get their own line in the
  // Vendor/Airline fee column, never inside the service fee.
  const fine = round2(Math.min(Math.max(Number(input.quotation?.fineOrCharges ?? 0), 0), input.serviceAmount));
  const fee = round2(Math.min(input.configuredFee, input.serviceAmount - fine));
  const quantity = Math.max(1, input.passengerCount ?? 1);
  const lines: Omit<InvoiceDocumentLine, "gstAmount">[] = [
    { description: input.description, sac: input.sac, quantity, governmentFee: round2(input.serviceAmount - fine - fee), serviceFee: fee },
  ];
  if (fine > 0) lines.push({ description: FINE_AS_FEE_SERVICES.includes(input.serviceType) ? "Fine" : "Extra charges", sac: input.sac, quantity: 1, governmentFee: fine, serviceFee: 0 });
  return lines;
}

/** GST is charged on service fees only; the stored total is spread across lines in proportion (the last line takes the rounding). */
function withGst(lines: Omit<InvoiceDocumentLine, "gstAmount">[], gstAmount: number): InvoiceDocumentLine[] {
  const taxableTotal = lines.reduce((sum, line) => sum + line.serviceFee, 0);
  let remaining = round2(gstAmount);
  return lines.map((line, index) => {
    const share = index === lines.length - 1 ? remaining : taxableTotal > 0 ? round2((gstAmount * line.serviceFee) / taxableTotal) : 0;
    remaining = round2(remaining - share);
    return { ...line, gstAmount: share };
  });
}

/**
 * Client doc 2026-10-15 (G4) — what the non-taxable fee is for each service: the vendor / government
 * fee for visas, the airline fee for tickets and OTB. GST applies to the rest (the service charge).
 */
export function feeLabelFor(serviceType: ServiceType): string {
  switch (serviceType) {
    case "NEW_VISA":
      return "Govt./Vendor Fee";
    case "VISA_CHANGE":
    case "VISA_EXTENSION":
      return "Vendor Fee";
    case "RETURN_TICKET":
    case "FLIGHT_SPECIAL_FARE":
    case "OTB":
      return "Airline Fee";
    default:
      return "Govt./Airline/Vendor Fee";
  }
}

/** Client doc 2026-10-15 (G6) — Admin's edit of an invoice, as stored on Payment.invoiceOverride. */
export interface InvoiceOverride {
  lines: { description: string; quantity: number; governmentFee: number; serviceFee: number }[];
  gstAmount: number;
  note: string;
  editedBy: string;
  editedAt: string;
}

export function parseInvoiceOverride(raw: unknown): InvoiceOverride | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.lines) || data.lines.length === 0) return null;
  const lines = data.lines
    .filter((line): line is Record<string, unknown> => !!line && typeof line === "object")
    .map((line) => ({
      description: String(line.description ?? ""),
      quantity: Math.max(1, Number(line.quantity) || 1),
      governmentFee: Number(line.governmentFee) || 0,
      serviceFee: Number(line.serviceFee) || 0,
    }));
  if (lines.length === 0) return null;
  return {
    lines,
    gstAmount: Number(data.gstAmount) || 0,
    note: String(data.note ?? ""),
    editedBy: String(data.editedBy ?? ""),
    editedAt: String(data.editedAt ?? ""),
  };
}

/** Client testing 2026-10-09 (G2) — "New Visa – United Arab Emirates", "OTB – …", "Return Ticket – …". */
const SERVICES_WITH_COUNTRY: readonly ServiceType[] = ["NEW_VISA", "OTB", "RETURN_TICKET"];

function describeService(serviceType: ServiceType, details: unknown, countryName?: string | null): { serviceLabel: string; subService: string | null } {
  const data = (details ?? {}) as Record<string, unknown>;
  const country = countryName ?? (typeof data.destinationCountry === "string" && data.destinationCountry.length > 3 ? data.destinationCountry : null);
  const label = SERVICE_TYPE_LABELS[serviceType];
  return { serviceLabel: country && SERVICES_WITH_COUNTRY.includes(serviceType) ? `${label} – ${country}` : label, subService: subServiceLabel(details) };
}

/** A successful payment's invoice ("TAX INVOICE" once a GSTIN is configured, else "INVOICE"). Null unless the payment succeeded. */
export async function buildPaymentInvoiceDocument(paymentId: string): Promise<InvoiceDocument | null> {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: {
        include: {
          customer: true,
          lead: { include: { quotations: { where: { isSelected: true }, take: 1 }, country: { select: { name: true } } } },
          _count: { select: { passengers: true } },
          passengers: { select: { outcome: true, passenger: { select: { fullName: true, paxType: true } } } },
        },
      },
      refunds: { where: { status: { in: ["COMPLETED", "PENDING", "PROCESSING"] } }, select: { refundAmount: true, status: true } },
    },
  });
  if (!payment || payment.status !== "SUCCESS") return null;
  const bookingServiceStatus = payment.booking.serviceStatusId
    ? await db.serviceStatus.findUnique({ where: { id: payment.booking.serviceStatusId }, select: { name: true, mapsToBookingStatus: true } })
    : null;

  const invoiceNumber = await ensureInvoiceNumber(payment);
  const company = await getInvoiceCompanyDetails();
  const { booking } = payment;
  const lead = booking.lead;
  const sac = await serviceSacCode(lead.serviceType);
  const { serviceLabel, subService } = describeService(lead.serviceType, lead.details, lead.country?.name);

  const amount = Number(payment.amount);
  const planAmount = Number(payment.protectionPlanAmount ?? 0);
  const serviceAmount = round2(Math.max(0, amount - planAmount));
  const baseLines: Omit<InvoiceDocumentLine, "gstAmount">[] = [];
  // Client doc 2026-10-20 (F3) — a payment taken with the service's configured invoice fee shows only that fee as the
  // service fee (GST on it); the rest of the price is the Govt./Airline/Vendor fee.
  const snapshotFee = payment.invoiceServiceFee != null ? Number(payment.invoiceServiceFee) : null;
  const defaultDescription = subService ? `${serviceLabel} — ${subService}` : serviceLabel;
  if (serviceAmount >= 0.005 && snapshotFee !== null) {
    baseLines.push(
      ...configuredFeeLines({
        serviceType: lead.serviceType,
        // Client doc 16 Nov (D7) — the fine is on the tax invoice too (its own line); never on an extra payment.
        quotation: payment.purpose === "EXTRA" ? null : (lead.quotations[0] ?? null),
        serviceAmount,
        configuredFee: snapshotFee,
        // Client 30 Dec (C-X1) — an extra/fare-diff payment is its own one-off charge, not per traveller.
        passengerCount: payment.purpose === "EXTRA" ? 1 : payment.booking._count.passengers,
        description: payment.purpose === "EXTRA" ? (payment.description ?? "Extra Payment") : defaultDescription,
        sac,
      })
    );
  } else if (serviceAmount >= 0.005) {
    if (payment.purpose === "EXTRA") {
      baseLines.push({ description: payment.description ?? "Extra Payment", sac, quantity: 1, governmentFee: 0, serviceFee: serviceAmount });
    } else {
      baseLines.push(
        ...priceLines({
          serviceType: lead.serviceType,
          quotation: lead.quotations[0] ?? null,
          serviceAmount,
          defaultDescription,
          sac,
        })
      );
    }
  }
  if (planAmount > 0) baseLines.push({ description: "Protection Plan", sac, quantity: 1, governmentFee: 0, serviceFee: round2(planAmount) });

  // Client doc 2026-10-15 (G6) — Admin's edited lines and GST replace the computed ones.
  const override = parseInvoiceOverride(payment.invoiceOverride);
  const couponDiscount = Number(payment.couponDiscount ?? 0);
  // Client doc 16 Nov (H11) — after a partial cancellation: only the remaining passengers, amount and GST recalculated
  // (never over an Admin-edited invoice or an extra payment).
  const revision =
    !override && payment.purpose !== "EXTRA"
      ? reviseForCancelledPassengers(
          baseLines,
          Number(payment.gstAmount),
          booking.passengers.map((row) => ({ paxType: row.passenger.paxType, cancelled: row.outcome === "CANCELLED" }))
        )
      : null;
  const cancelledNames = booking.passengers.filter((row) => row.outcome === "CANCELLED").map((row) => row.passenger.fullName);
  const gstAmount = override ? override.gstAmount : revision ? revision.gstAmount : Number(payment.gstAmount);
  const gatewayFee = Number(payment.gatewayFee);
  const lines = withGst(
    override
      ? override.lines.map((line) => ({ description: line.description, sac, quantity: line.quantity, governmentFee: round2(line.governmentFee), serviceFee: round2(line.serviceFee) }))
      : revision
        ? revision.lines
        : baseLines,
    gstAmount
  );
  const lineTotal = round2(lines.reduce((sum, line) => sum + line.governmentFee + line.serviceFee, 0));
  // A coupon comes off the pass-through fee when the service fee is a fixed configured amount.
  const taxable = Math.max(0, lines.reduce((sum, line) => sum + line.serviceFee, 0) - (snapshotFee !== null && !override ? 0 : couponDiscount));
  const grandTotal = round2((override || revision ? lineTotal : amount) - (revision ? Math.min(couponDiscount, lineTotal) : couponDiscount) + gstAmount + gatewayFee);

  // Client doc 2026-10-15 (G2) / 2026-10-27 (F1) — the shared rule, identical on the "Scan to verify" page.
  const paidTotal = round2(Math.max(0, amount - couponDiscount) + Number(payment.gstAmount) + gatewayFee);
  const paymentStatus: InvoiceDocument["paymentStatus"] = invoiceSettlementStatus({
    paidTotal,
    gatewayFee,
    bookingStatus: booking.status,
    serviceStatus: bookingServiceStatus,
    refunds: payment.refunds.map((refund) => ({ status: refund.status, refundAmount: Number(refund.refundAmount) })),
  });

  return {
    title: company.gstNumber ? "TAX INVOICE" : "INVOICE",
    invoiceNumber,
    issuedAt: payment.updatedAt,
    bookingId: booking.bookingId,
    leadReference: leadReference(lead),
    serviceLabel,
    subService,
    paxCount: revision ? revision.remaining : booking._count.passengers || lead.paxCount,
    bookingDate: booking.createdAt,
    travelDate: lead.travelDate ? lead.travelDate.toISOString().slice(0, 10) : null,
    paymentStatus,
    feeLabel: feeLabelFor(lead.serviceType),
    customer: invoiceCustomer(booking.customer),
    lines,
    couponCode: payment.couponCode,
    couponDiscount,
    gstRatePercent: taxable > 0 ? round2((gstAmount / taxable) * 100) : 0,
    gstAmount,
    gatewayFee,
    grandTotal,
    editedNote: override ? `Edited by ${override.editedBy}${override.note ? `: ${override.note}` : ""}` : null,
    revisionNote: revision
      ? `Revised after partial cancellation: ${revision.remaining} of ${revision.total} passengers. Cancelled: ${cancelledNames.join(", ")}.`
      : null,
    verifyUrl: verifyUrlFor(invoiceNumber),
    company,
  };
}

/** A quotation's Proforma (pre-payment estimate; GST, if any, is added at payment time). */
export async function buildQuotationInvoiceDocument(quotationId: string): Promise<InvoiceDocument | null> {
  const quotation = await db.quotation.findUnique({ where: { id: quotationId }, include: { lead: { include: { customer: true, country: { select: { name: true } } } } } });
  if (!quotation) return null;
  const company = await getInvoiceCompanyDetails();
  const lead = quotation.lead;
  const sac = await serviceSacCode(lead.serviceType);
  const { serviceLabel, subService } = describeService(lead.serviceType, lead.details, lead.country?.name);
  const sellingPrice = Number(quotation.sellingPrice);
  const couponDiscount = Number(quotation.couponDiscount ?? 0);
  const description = subService ? `${serviceLabel} — ${subService}` : serviceLabel;
  // Client doc 16 Nov (I8 / E4) — the configured service fee is the proforma's service charge (not the profit).
  const configured = await serviceInvoiceFee(lead.serviceType, lead.paxCount ?? 1);
  const lines = withGst(
    configured.fee !== null
      ? configuredFeeLines({ serviceType: lead.serviceType, quotation, serviceAmount: sellingPrice, configuredFee: configured.fee, description, sac, passengerCount: lead.paxCount ?? 1 })
      : priceLines({ serviceType: lead.serviceType, quotation, serviceAmount: sellingPrice, defaultDescription: description, sac }),
    0
  );
  const grandTotal = round2(sellingPrice - couponDiscount);
  // Client doc 16 Nov (J13) — same serial as the quotation reference in messages (11026VC105-Q2), not a random id.
  const quotationSerial = await db.quotation.count({ where: { leadId: lead.id, createdAt: { lte: quotation.createdAt } } });
  return {
    title: "PROFORMA INVOICE",
    invoiceNumber: `PF-${leadReference(lead)}-Q${Math.max(1, quotationSerial)}`,
    issuedAt: quotation.createdAt,
    bookingId: null,
    leadReference: leadReference(lead),
    serviceLabel,
    subService,
    paxCount: lead.paxCount,
    bookingDate: null,
    travelDate: lead.travelDate ? lead.travelDate.toISOString().slice(0, 10) : null,
    paymentStatus: "Estimate",
    feeLabel: feeLabelFor(lead.serviceType),
    customer: invoiceCustomer(lead.customer),
    lines,
    couponCode: quotation.couponCode,
    couponDiscount,
    gstRatePercent: 0,
    gstAmount: 0,
    gatewayFee: 0,
    grandTotal,
    editedNote: null,
    verifyUrl: null,
    company,
  };
}
