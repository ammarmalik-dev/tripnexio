/**
 * The real notification-event catalog — replaces the "the real event
 * catalog doesn't exist yet" note on the NotificationTemplate model (Phase
 * 4D). Every key here is an `event` value an Admin can create an EMAIL
 * NotificationTemplate for at /admin/notification-templates, and every one
 * is actually triggered somewhere in the app — see CLAUDE.md's "Transactional
 * Email (Resend)" and "n8n Automation" sections for exactly where.
 * QUOTE_REMINDER/PAYMENT_REMINDER/LEAD_FOLLOWUP are triggered by the n8n
 * background workflows (Phase 5E), not a request/webhook — the earlier "no
 * cron/scheduler in this app" gap is what that phase closes.
 *
 * `variables` documents the {{placeholder}} names each trigger site fills
 * in — kept here (not just in code comments at each call site) so the
 * Admin template editor and the "Send Test" preview can both list them.
 */
export const NOTIFICATION_EVENTS = {
  LEAD_RECEIVED: "LEAD_RECEIVED",
  QUOTE_READY: "QUOTE_READY",
  QUOTE_REMINDER: "QUOTE_REMINDER",
  QUOTE_EXPIRED: "QUOTE_EXPIRED",
  PAYMENT_RECEIVED: "PAYMENT_RECEIVED",
  PAYMENT_REMINDER: "PAYMENT_REMINDER",
  /** Client testing 2026-10-09 — a new payment link (website checkout, CRM payment link, extra payment). */
  PAYMENT_LINK_READY: "PAYMENT_LINK_READY",
  /** Client testing 2026-10-09 — refund raised / approved / completed / rejected. */
  REFUND_UPDATE: "REFUND_UPDATE",
  DOCUMENTS_REQUIRED: "DOCUMENTS_REQUIRED",
  OTB_UPSELL: "OTB_UPSELL",
  RETURN_TICKET_UPSELL: "RETURN_TICKET_UPSELL",
  VISA_EXTENSION_UPSELL: "VISA_EXTENSION_UPSELL",
  NEW_VISA_UPSELL: "NEW_VISA_UPSELL",
  FLIGHT_UPSELL: "FLIGHT_UPSELL",
  /** Client doc 16 Nov (B1) — an early Return Ticket went On Hold until the day before travel. */
  RETURN_TICKET_ON_HOLD: "RETURN_TICKET_ON_HOLD",
  /** Client doc 16 Nov (N4) — the scheduled document reminder (12:00 PM and 5:00 PM), its own template. */
  DOCUMENT_REMINDER: "DOCUMENT_REMINDER",
  DOCUMENT_APPROVED: "DOCUMENT_APPROVED",
  DOCUMENT_REJECTED: "DOCUMENT_REJECTED",
  LEAD_FOLLOWUP: "LEAD_FOLLOWUP",
  VISA_EXTENSION_REMINDER: "VISA_EXTENSION_REMINDER",
  SERVICE_STATUS_UPDATE: "SERVICE_STATUS_UPDATE",
  OUTPUT_DELIVERED: "OUTPUT_DELIVERED",
  OTB_APPROVED: "OTB_APPROVED",
  ABANDONED_QUOTE_COUPON: "ABANDONED_QUOTE_COUPON",
  ENQUIRY_RECEIVED: "ENQUIRY_RECEIVED",
  /** Client doc 2026-10-20 (I2) — an enquiry / complaint was resolved or closed, with staff's remark. */
  ENQUIRY_RESOLVED: "ENQUIRY_RESOLVED",
  COMPLAINT_RECEIVED: "COMPLAINT_RECEIVED",
} as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[keyof typeof NOTIFICATION_EVENTS];

export const NOTIFICATION_EVENT_CATALOG: {
  event: NotificationEvent;
  label: string;
  variables: string[];
  /** Every event is wired now (Phase 5E closed the "no scheduler" gap) — kept for the Admin template editor / Send Test UI, which reads this to build sample previews. */
  wired: boolean;
  sampleVariables: Record<string, string>;
}[] = [
  {
    event: NOTIFICATION_EVENTS.LEAD_RECEIVED,
    label: "Request received",
    variables: ["customerName", "serviceType", "leadReference", "requestMessage", "tripSummary"],
    wired: true,
    sampleVariables: {
      tripSummary: "Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026",
      customerName: "Sample Customer",
      serviceType: "New Visa",
      leadReference: "10626VI001",
      requestMessage: "Your New Visa request has been received. Our team will review the details and get in touch shortly.",
    },
  },
  {
    event: NOTIFICATION_EVENTS.QUOTE_READY,
    label: "Quote ready",
    variables: ["customerName", "leadReference", "sellingPrice", "quoteValidUntil", "reviewLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      leadReference: "10626VI001",
      sellingPrice: "Rs. 25,000.00",
      quoteValidUntil: "7 Sept 2026, 6:30 pm",
      reviewLink: "https://tripnexio.com/quote/sample-token",
    },
  },
  {
    event: NOTIFICATION_EVENTS.QUOTE_REMINDER,
    label: "Quote expiring soon (reminder)",
    variables: ["customerName", "leadReference"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", leadReference: "10626VI001" },
  },
  {
    event: NOTIFICATION_EVENTS.QUOTE_EXPIRED,
    label: "Quote expired",
    variables: ["customerName", "leadReference"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", leadReference: "10626VI001" },
  },
  {
    event: NOTIFICATION_EVENTS.PAYMENT_RECEIVED,
    label: "Payment received",
    variables: ["customerName", "bookingId", "leadReference", "amount", "tripSummary"],
    wired: true,
    sampleVariables: { tripSummary: "Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026", customerName: "Sample Customer", bookingId: "10626OT002", leadReference: "10626OT002", amount: "Rs. 1,605.00" },
  },
  {
    event: NOTIFICATION_EVENTS.PAYMENT_LINK_READY,
    label: "Payment link ready",
    variables: ["customerName", "serviceType", "bookingId", "leadReference", "amount", "paymentLink", "linkExpiresAt", "paymentPurpose", "tripSummary"],
    wired: true,
    sampleVariables: {
      tripSummary: "Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026",
      customerName: "Sample Customer",
      serviceType: "Return Ticket",
      bookingId: "11026RT043",
      leadReference: "11026RT043",
      amount: "Rs. 3,000.00",
      paymentLink: "https://tripnexio.com/pay/sample-token",
      linkExpiresAt: "10 Oct, 06:30 pm",
      paymentPurpose: "Booking payment",
    },
  },
  {
    event: NOTIFICATION_EVENTS.REFUND_UPDATE,
    label: "Refund update",
    variables: ["customerName", "bookingId", "serviceType", "refundAmount", "refundStatus"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "11026RT043",
      serviceType: "Return Ticket",
      refundAmount: "Rs. 3,000.00",
      refundStatus: "has been approved and sent to the payment gateway",
    },
  },
  {
    event: NOTIFICATION_EVENTS.PAYMENT_REMINDER,
    label: "Payment pending (reminder)",
    variables: ["customerName", "bookingId", "leadReference", "serviceName", "amount", "paymentLink", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626OT002",
      leadReference: "10626OT002",
      serviceName: "OTB",
      amount: "Rs. 1,605.00",
      paymentLink: "https://tripnexio.com/pay/sample-token",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    event: NOTIFICATION_EVENTS.RETURN_TICKET_ON_HOLD,
    label: "Return Ticket on hold until the day before travel",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626RT001",
      serviceName: "Return Verified Ticket",
      destination: "United Arab Emirates",
      travelDate: "30 Oct 2026",
    },
  },
  {
    // Client doc 16 Nov — upsell campaign (Admin → Automation).
    event: NOTIFICATION_EVENTS.OTB_UPSELL,
    label: "OTB upsell (UAE / Oman visa or ticket)",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate", "applyLink", "dayNumber", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      destination: "United Arab Emirates",
      travelDate: "20 Dec 2026",
      applyLink: "https://tripnexio.com/services",
      dayNumber: "50",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    // Client doc 16 Nov — upsell campaign (Admin → Automation).
    event: NOTIFICATION_EVENTS.RETURN_TICKET_UPSELL,
    label: "Return Ticket upsell (international visa or flight)",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate", "applyLink", "dayNumber", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      destination: "United Arab Emirates",
      travelDate: "20 Dec 2026",
      applyLink: "https://tripnexio.com/services",
      dayNumber: "50",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    // Client doc 16 Nov — upsell campaign (Admin → Automation).
    event: NOTIFICATION_EVENTS.VISA_EXTENSION_UPSELL,
    label: "Visa Extension upsell after a Visa Change",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate", "applyLink", "dayNumber", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      destination: "United Arab Emirates",
      travelDate: "20 Dec 2026",
      applyLink: "https://tripnexio.com/services",
      dayNumber: "50",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    // Client doc 16 Nov — upsell campaign (Admin → Automation).
    event: NOTIFICATION_EVENTS.NEW_VISA_UPSELL,
    label: "New Visa upsell after a flight ticket",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate", "applyLink", "dayNumber", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      destination: "United Arab Emirates",
      travelDate: "20 Dec 2026",
      applyLink: "https://tripnexio.com/services",
      dayNumber: "50",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    // Client doc 16 Nov — upsell campaign (Admin → Automation).
    event: NOTIFICATION_EVENTS.FLIGHT_UPSELL,
    label: "Special Fare flight upsell after a New Visa",
    variables: ["customerName", "bookingId", "serviceName", "destination", "travelDate", "applyLink", "dayNumber", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      destination: "United Arab Emirates",
      travelDate: "20 Dec 2026",
      applyLink: "https://tripnexio.com/services",
      dayNumber: "50",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    event: NOTIFICATION_EVENTS.DOCUMENT_REMINDER,
    label: "Document reminder (12:00 PM and 5:00 PM while documents are pending)",
    variables: ["customerName", "bookingId", "serviceName", "documentName", "uploadLink", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VI001",
      serviceName: "New Visa",
      documentName: "Passport copy, Photograph",
      uploadLink: "https://tripnexio.com/pay/sample-token#documents",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    event: NOTIFICATION_EVENTS.DOCUMENTS_REQUIRED,
    label: "Document(s) required",
    // P11 — requestReason / uploadLink are filled for staff-requested documents and the daily reminder.
    variables: ["customerName", "documentName", "leadReference", "requestReason", "uploadLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      documentName: "Bank statement",
      leadReference: "10626VI001",
      requestReason: "The embassy asked for the last 3 months",
      uploadLink: "https://tripnexio.com/pay/sample",
    },
  },
  {
    event: NOTIFICATION_EVENTS.DOCUMENT_APPROVED,
    label: "Document approved",
    variables: ["customerName", "documentName", "leadReference"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", documentName: "PASSPORT", leadReference: "10626VI001" },
  },
  {
    event: NOTIFICATION_EVENTS.DOCUMENT_REJECTED,
    label: "Document rejected",
    variables: ["customerName", "documentName", "leadReference", "rejectionReason"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", documentName: "PASSPORT", leadReference: "10626VI001", rejectionReason: "The photo is blurred" },
  },
  {
    event: NOTIFICATION_EVENTS.LEAD_FOLLOWUP,
    label: "Lead follow-up (periodic nudge)",
    variables: ["customerName", "serviceType", "leadReference", "unsubscribeLink"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", serviceType: "New Visa", leadReference: "10626VI001", unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample" },
  },
  {
    event: NOTIFICATION_EVENTS.VISA_EXTENSION_REMINDER,
    label: "UAE visa extension reminder (day 20/25/30, 50/55/60 from travel; 25/29 after an extension)",
    variables: ["customerName", "bookingId", "extensionExpiryDate", "dayNumber", "applyLink", "unsubscribeLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      bookingId: "10626VE003",
      extensionExpiryDate: "30 Oct 2026",
      unsubscribeLink: "https://tripnexio.com/follow-ups/stop/sample-token",
    },
  },
  {
    // P08 — sent when a Lead/Booking enters a per-service status whose
    // "Notify customer" is set to this event (Admin → Service Statuses).
    // {{status}} is the customer-safe label, never the internal name.
    event: NOTIFICATION_EVENTS.SERVICE_STATUS_UPDATE,
    label: "Service status update",
    variables: ["customerName", "leadReference", "status"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", leadReference: "10626VI001", status: "Applied to Embassy" },
  },
  {
    // P09 — staff delivered the service result (visa, ticket, package...).
    // {{downloadLink}} is a secure link that only works for this booking.
    event: NOTIFICATION_EVENTS.OUTPUT_DELIVERED,
    label: "Document delivered to the customer",
    variables: ["customerName", "leadReference", "documentName", "downloadLink"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", leadReference: "10626VI001", documentName: "Visa", downloadLink: "https://tripnexio.com/api/files/sample.pdf?token=sample" },
  },
  {
    // P18 — OTB.md §13: staff recorded the airline's OTB PNR/reference.
    // {{returnTicketOffer}} is a Return Verified Ticket offer line, empty when one already exists.
    event: NOTIFICATION_EVENTS.OTB_APPROVED,
    label: "OTB approved by the airline",
    variables: ["customerName", "leadReference", "otbReference", "returnTicketOffer"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      leadReference: "10626OT001",
      otbReference: "ABC123",
      returnTicketOffer: "Need a return ticket? Get a Return Verified Ticket: https://tripnexio.com/services/return-ticket",
    },
  },
  {
    // P24 — sent by the abandoned-quotation coupon automation (n8n →
    // /api/automation/abandoned-quote-coupons) when Admin has enabled it.
    // {{couponValue}} is already formatted ("10% (up to Rs. 500.00)" / "Rs. 500.00").
    event: NOTIFICATION_EVENTS.ABANDONED_QUOTE_COUPON,
    label: "Coupon offer (New Visa / OTB / Return Ticket, not paid yet)",
    variables: ["customerName", "leadReference", "serviceName", "couponCode", "couponValue", "validUntil", "paymentLink"],
    wired: true,
    sampleVariables: {
      customerName: "Sample Customer",
      leadReference: "10626VI001",
      couponCode: "SAMPLEAQ7K2P",
      couponValue: "10% (up to Rs. 500.00)",
      validUntil: "7 Oct 2026",
      serviceName: "New Visa",
      paymentLink: "https://tripnexio.com/pay/sample",
    },
  },
  {
    event: NOTIFICATION_EVENTS.ENQUIRY_RECEIVED,
    label: "Contact form: enquiry received",
    variables: ["customerName", "enquiryReference", "subject", "category"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", enquiryReference: "ENQ-SAMPLE", subject: "Question about visa documents", category: "General Enquiry" },
  },
  {
    event: NOTIFICATION_EVENTS.ENQUIRY_RESOLVED,
    label: "Contact form: enquiry resolved / closed",
    variables: ["customerName", "enquiryReference", "subject", "statusWord", "resolutionNote"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", enquiryReference: "ENQ-TNA0001", subject: "Question about visa documents", statusWord: "resolved", resolutionNote: "We've shared the document checklist on WhatsApp." },
  },
  {
    event: NOTIFICATION_EVENTS.COMPLAINT_RECEIVED,
    label: "Contact form: complaint registered",
    variables: ["customerName", "enquiryReference", "subject"],
    wired: true,
    sampleVariables: { customerName: "Sample Customer", enquiryReference: "CMP-SAMPLE", subject: "Delay in my application" },
  },
];
