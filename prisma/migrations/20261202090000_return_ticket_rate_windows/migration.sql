-- Client doc 16 Nov (B2) + client decision 2 Dec - Return Ticket: separate customer and vendor rates for a return date
-- within 20 days and after 20 days. Both columns are nullable: NULL = the existing rate applies to every return date.
ALTER TABLE "ReturnTicketDestination" ADD COLUMN "rateAfter20Days" DECIMAL(10,2);
ALTER TABLE "VendorServiceRate" ADD COLUMN "returnWindow" TEXT;

-- Client doc 16 Nov (B1) + client decision 2 Dec - the customer is told when an early Return Ticket goes On Hold.
-- Admin-editable afterwards; never overwrites an existing template.
INSERT INTO "NotificationTemplate" ("id", "event", "channel", "subject", "heading", "body", "active", "updatedAt")
VALUES
  ('notification-template-return-ticket-on-hold', 'RETURN_TICKET_ON_HOLD', 'EMAIL',
   'Your Return Ticket booking {{bookingId}} is on hold', 'Booking On Hold',
   E'Hi {{customerName}},\n\nYour booking {{bookingId}} is currently on hold due to your travel schedule. We will process and issue your return ticket within 24 hours before departure (travel date {{travelDate}}).\n\nYou do not need to do anything.',
   true, CURRENT_TIMESTAMP),
  ('notification-template-return-ticket-on-hold-wa', 'RETURN_TICKET_ON_HOLD', 'WHATSAPP', NULL, NULL,
   E'Hi {{customerName}}, your booking {{bookingId}} is currently on hold due to your travel schedule. We will process and issue your return ticket within 24 hours before departure (travel date {{travelDate}}).',
   true, CURRENT_TIMESTAMP)
ON CONFLICT ("event", "channel") DO NOTHING;
