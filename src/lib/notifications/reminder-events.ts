/**
 * Client 3 Dec — the messages a customer can stop: reminders, follow-ups and offers. Status, payment and document
 * messages of a booking always go out. Pure (unit-tested).
 */
const REMINDER_EVENTS = new Set(["PAYMENT_REMINDER", "QUOTE_REMINDER", "DOCUMENT_REMINDER", "VISA_EXTENSION_REMINDER", "LEAD_FOLLOWUP", "ABANDONED_QUOTE_COUPON", "SF_04"]);

export function isReminderEvent(event: string): boolean {
  return REMINDER_EVENTS.has(event) || event.endsWith("_UPSELL");
}
