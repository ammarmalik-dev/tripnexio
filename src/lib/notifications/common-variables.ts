import { db } from "../db";
import { SERVICE_TYPE_LABELS } from "../crm/labels";
import { leadReference } from "../leads/reference";
import { ensureLeadCustomerToken } from "../quotations/select-quotation";
import { siteConfig } from "../site-config";
import { isReminderEvent } from "./reminder-events";

/**
 * Client 3 Dec — every message carries the customer's name, booking ID, service, country and a working button. The
 * status templates build these themselves; this fills them in for every other message, from the record it is about.
 * Only missing or blank variables are filled. Never throws.
 */
export async function withCommonVariables(event: string, target: { entityType: string; entityId: string }, variables: Record<string, string>): Promise<Record<string, string>> {
  const site = siteConfig.url.replace(/\/$/, "");
  const result: Record<string, string> = { ...variables };
  const fill = (values: Record<string, string>) => {
    for (const [key, value] of Object.entries(values)) if (value && !result[key]?.trim()) result[key] = value;
  };
  fill({ support_link: `${site}/contact` });
  try {
    const { leadId, bookingId } = await ownerOf(target);
    if (!leadId) return result;
    const lead = await db.lead.findUnique({
      where: { id: leadId },
      select: {
        id: true,
        reference: true,
        serviceType: true,
        details: true,
        customerToken: true,
        customer: { select: { name: true } },
        country: { select: { name: true } },
        bookings: { orderBy: { createdAt: "desc" }, select: { id: true, bookingId: true, customerToken: true } },
      },
    });
    if (!lead) return result;
    const booking = (bookingId ? lead.bookings.find((row) => row.id === bookingId) : lead.bookings[0]) ?? null;
    const reference = leadReference(lead);
    const leadToken = lead.customerToken ?? (isReminderEvent(event) ? await ensureLeadCustomerToken(lead) : null);
    const pageKey = booking?.customerToken ?? leadToken;
    const trackPage = `${site}/track?ref=${encodeURIComponent(reference)}${pageKey ? `&k=${pageKey}` : ""}`;
    const bookingPage = booking?.customerToken ? `${site}/pay/${booking.customerToken}` : "";
    const quotePage = leadToken ? `${site}/quote/${leadToken}` : "";
    const details = lead.details as Record<string, unknown> | null;
    const detailCountry = typeof details?.destinationCountry === "string" ? details.destinationCountry : "";
    const uaeService = lead.serviceType === "VISA_CHANGE" || lead.serviceType === "VISA_EXTENSION";
    fill({
      customer_name: lead.customer.name,
      booking_id: booking?.bookingId ?? reference,
      service_name: SERVICE_TYPE_LABELS[lead.serviceType],
      country_name: lead.country?.name || detailCountry || (uaeService ? "United Arab Emirates" : ""),
      track_status_url: trackPage,
      paymentLink: bookingPage || quotePage,
      reviewLink: quotePage || bookingPage,
      uploadLink: bookingPage ? `${bookingPage}#documents` : trackPage,
      ...(isReminderEvent(event) && leadToken ? { unsubscribeLink: `${site}/follow-ups/stop/${leadToken}` } : {}),
    });
  } catch (error) {
    console.error("[common-variables]", error instanceof Error ? error.message : "unknown");
  }
  return result;
}

/** The lead (and booking) an audit target belongs to. */
async function ownerOf(target: { entityType: string; entityId: string }): Promise<{ leadId: string | null; bookingId: string | null }> {
  const where = { id: target.entityId };
  const ofBooking = (booking: { id: string; leadId: string } | null | undefined) => ({ leadId: booking?.leadId ?? null, bookingId: booking?.id ?? null });
  const bookingSelect = { select: { id: true, leadId: true } } as const;
  switch (target.entityType) {
    case "Lead":
      return { leadId: target.entityId, bookingId: null };
    case "Booking":
      return ofBooking(await db.booking.findUnique({ where, ...bookingSelect }));
    case "Payment":
      return ofBooking((await db.payment.findUnique({ where, select: { booking: bookingSelect } }))?.booking);
    case "Refund":
      return ofBooking((await db.refund.findUnique({ where, select: { payment: { select: { booking: bookingSelect } } } }))?.payment.booking);
    case "Quotation":
      return { leadId: (await db.quotation.findUnique({ where, select: { leadId: true } }))?.leadId ?? null, bookingId: null };
    case "Document": {
      const document = await db.document.findUnique({ where, select: { leadId: true, booking: bookingSelect } });
      return document?.booking ? ofBooking(document.booking) : { leadId: document?.leadId ?? null, bookingId: null };
    }
    default:
      return { leadId: null, bookingId: null };
  }
}
