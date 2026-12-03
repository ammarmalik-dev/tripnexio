import { db } from "../db";
import { TRIP_LEAD_SELECT, tripFacts, type TripFact, type TripLead } from "../leads/trip-summary";
import { SERVICE_TYPE_LABELS } from "../crm/labels";
import type { EmailHero, EmailIllustration } from "../email/layout";
import type { ServiceType } from "../../generated/prisma/enums";
import { renderTemplate } from "./render-template";

/**
 * Client corrections 2026-10-05 — the illustration + heading + status pill on
 * a notification email. Flight services (Special Fare, Return Ticket, OTB)
 * get the flight picture, never the passport/visa one; visa services get the
 * passport/visa picture; payment emails the receipt.
 */
const FLIGHT_SERVICES = new Set<ServiceType>(["FLIGHT_SPECIAL_FARE", "RETURN_TICKET", "OTB"]);

const EVENT_HEADINGS: Record<string, string> = {
  LEAD_RECEIVED: "Request Received",
  PAYMENT_LINK_READY: "Complete Your Payment",
  REFUND_UPDATE: "Refund Update",
  QUOTE_READY: "Your Quote Is Ready",
  QUOTE_REMINDER: "Your Quote Is Waiting",
  QUOTE_EXPIRED: "Quote Expired",
  PAYMENT_RECEIVED: "Payment Received",
  PAYMENT_REMINDER: "Payment Pending",
  DOCUMENTS_REQUIRED: "Documents Required",
  DOCUMENT_REMINDER: "Documents Pending",
  OTB_UPSELL: "OK to Board for Your Trip",
  RETURN_TICKET_UPSELL: "Return Verified Ticket",
  VISA_EXTENSION_UPSELL: "Visa Extension",
  RETURN_TICKET_ON_HOLD: "Booking On Hold",
  NEW_VISA_UPSELL: "Visa for Your Trip",
  FLIGHT_UPSELL: "Special Fare Flights",
  DOCUMENT_APPROVED: "Document Approved",
  DOCUMENT_REJECTED: "Document Needs Attention",
  VISA_EXTENSION_REMINDER: "Visa Extension Reminder",
  OTB_APPROVED: "OTB Approved",
  ABANDONED_QUOTE_COUPON: "A Special Offer on Your Quote",
  ENQUIRY_RECEIVED: "We Received Your Message",
  COMPLAINT_RECEIVED: "Complaint Registered",
};

/** Events whose heading is "<Service> Application/Booking Status" with the status in the pill. */
const STATUS_EVENTS = new Set(["SERVICE_STATUS_UPDATE", "OUTPUT_DELIVERED"]);

interface LeadInfo {
  serviceType: ServiceType;
  countryName: string | null;
  trip: TripFact[];
}

const LEAD_INFO_SELECT = TRIP_LEAD_SELECT;

async function leadInfoFor(target: { entityType: string; entityId: string }): Promise<LeadInfo | null> {
  try {
    let lead: TripLead | null | undefined = null;
    switch (target.entityType) {
      case "Lead":
        lead = await db.lead.findUnique({ where: { id: target.entityId }, select: LEAD_INFO_SELECT });
        break;
      case "Booking":
        lead = (await db.booking.findUnique({ where: { id: target.entityId }, select: { lead: { select: LEAD_INFO_SELECT } } }))?.lead;
        break;
      case "Payment":
        lead = (await db.payment.findUnique({ where: { id: target.entityId }, select: { booking: { select: { lead: { select: LEAD_INFO_SELECT } } } } }))?.booking.lead;
        break;
      case "Quotation":
        lead = (await db.quotation.findUnique({ where: { id: target.entityId }, select: { lead: { select: LEAD_INFO_SELECT } } }))?.lead;
        break;
      case "Document":
        lead = (await db.document.findUnique({ where: { id: target.entityId }, select: { booking: { select: { lead: { select: LEAD_INFO_SELECT } } } } }))?.booking?.lead;
        break;
    }
    return lead ? { serviceType: lead.serviceType, countryName: lead.country?.name ?? null, trip: tripFacts(lead) } : null;
  } catch {
    return null;
  }
}

/** Services whose Service line names the country ("New Visa – United Arab Emirates"), as on the invoice. */
const SERVICES_WITH_COUNTRY = new Set<ServiceType>(["NEW_VISA", "OTB", "RETURN_TICKET"]);

/**
 * Client testing 2026-10-09 (H7) — the picture per event: request received,
 * quote ready, payment, visa approved / visa delivered, and a boarding pass for
 * a delivered ticket / OTB approval. Everything else keeps the service picture.
 */
export function illustrationFor(event: string, serviceType: ServiceType | null, status: string | null): EmailIllustration {
  const isFlight = serviceType !== null && FLIGHT_SERVICES.has(serviceType);
  if (event === "LEAD_RECEIVED" || event === "ENQUIRY_RECEIVED") return "request";
  if (event === "QUOTE_READY" || event === "QUOTE_REMINDER" || event === "ABANDONED_QUOTE_COUPON") return "quote";
  // The payment picture shows a paid receipt: never on a payment still to be made.
  if (event === "PAYMENT_REMINDER" || event === "PAYMENT_LINK_READY") return "quote";
  if (event.startsWith("PAYMENT_")) return "payment";
  if (event === "OTB_APPROVED") return "boarding";
  if (event === "OUTPUT_DELIVERED" && serviceType !== null) return isFlight ? "boarding" : "approved";
  if (event === "SERVICE_STATUS_UPDATE" && status) {
    if (!isFlight && /approved/i.test(status)) return "approved";
    if (isFlight && /(issued|approved|confirmed)/i.test(status)) return "boarding";
  }
  return serviceType === null ? "general" : isFlight ? "flight" : "visa";
}

/** The picture for one of the client's status templates (client doc 2026-10-20), from the customer status shown. */
function statusIllustration(serviceType: ServiceType | null, status: string): EmailIllustration | null {
  const isFlight = serviceType !== null && FLIGHT_SERVICES.has(serviceType);
  if (/request received|new request|extension request/i.test(status)) return "request";
  if (/quotation|quote/i.test(status)) return "quote";
  if (/payment|paid/i.test(status)) return "payment";
  if (/approved|issued|package ready/i.test(status) && !/reject/i.test(status)) return isFlight ? "boarding" : "approved";
  return null;
}

/**
 * The airline on a flight booking/quote email: the quotation's own airline
 * (a Quotation target), else the lead's selected — or latest sent — quote.
 */
async function airlineFor(target: { entityType: string; entityId: string }): Promise<{ name: string; logoUrl: string | null } | null> {
  try {
    let code: string | null = null;
    if (target.entityType === "Quotation") {
      code = (await db.quotation.findUnique({ where: { id: target.entityId }, select: { airline: true } }))?.airline ?? null;
    } else {
      const leadId =
        target.entityType === "Lead"
          ? target.entityId
          : target.entityType === "Booking"
            ? (await db.booking.findUnique({ where: { id: target.entityId }, select: { leadId: true } }))?.leadId
            : target.entityType === "Payment"
              ? (await db.payment.findUnique({ where: { id: target.entityId }, select: { booking: { select: { leadId: true } } } }))?.booking.leadId
              : target.entityType === "Document"
                ? (await db.document.findUnique({ where: { id: target.entityId }, select: { booking: { select: { leadId: true } } } }))?.booking?.leadId
                : null;
      if (leadId) {
        // Client doc 16 Nov (A3) — only the customer's SELECTED flight; while several options are open (the quotation
        // email) the heading shows no airline, never the first option's logo.
        const quote = await db.quotation.findFirst({
          where: { leadId, isDraft: false, isSelected: true, airline: { not: null } },
          orderBy: { updatedAt: "desc" },
          select: { airline: true },
        });
        code = quote?.airline ?? null;
      }
    }
    if (!code) return null;
    const airline = await db.airline.findUnique({ where: { code }, select: { name: true, logoUrl: true } });
    return airline ? { name: airline.name, logoUrl: airline.logoUrl } : { name: code, logoUrl: null };
  } catch {
    return null;
  }
}

export async function emailHeroFor(
  event: string,
  target: { entityType: string; entityId: string },
  variables: Record<string, string>,
  /** Client doc 2026-10-20 — the template's own heading (e.g. "Documents validated"); the status goes in the pill. */
  headingOverride?: string | null
): Promise<EmailHero | null> {
  const info = await leadInfoFor(target);
  const serviceType = info?.serviceType ?? null;
  const isFlight = serviceType !== null && FLIGHT_SERVICES.has(serviceType);
  const legacyIllustration = illustrationFor(event, serviceType, variables.status || null);
  const illustration = headingOverride?.trim() ? (statusIllustration(serviceType, variables.status || headingOverride) ?? legacyIllustration) : legacyIllustration;
  const serviceLabel = serviceType ? SERVICE_TYPE_LABELS[serviceType] : null;
  const airline = isFlight ? await airlineFor(target) : null;
  // Client testing 2026-10-09 (H) — the Booking ID / Service card.
  const reference = variables.bookingId || variables.leadReference || null;
  const service = serviceLabel
    ? info?.countryName && serviceType && SERVICES_WITH_COUNTRY.has(serviceType)
      ? `${serviceLabel} – ${info.countryName}`
      : serviceLabel
    : variables.serviceType || null;
  // Client 2026-10-14 — passengers, route / destination and travel date on every email's card.
  const summary = reference || service ? { reference, service, trip: info?.trip ?? [] } : null;

  if (headingOverride?.trim()) {
    return { heading: renderTemplate(headingOverride.trim(), variables, { escape: false }), badge: variables.status || null, illustration, airline, summary };
  }
  if (STATUS_EVENTS.has(event) || (!EVENT_HEADINGS[event] && serviceLabel)) {
    return {
      heading: serviceLabel ? `${serviceLabel} ${isFlight ? "Booking" : "Application"} Status` : "Status Update",
      badge: variables.status || (event === "OUTPUT_DELIVERED" ? variables.documentName || "Delivered" : null),
      illustration,
      airline,
      summary,
    };
  }
  const heading = EVENT_HEADINGS[event];
  return heading ? { heading, badge: event === "OTB_APPROVED" ? "Approved" : null, illustration, airline, summary } : null;
}
