/**
 * Canonical list of background workflows n8n runs against this app — the
 * single source of truth for `workflowKey` values, used by the Admin
 * monitoring screen (to show every expected workflow, even ones that have
 * never run yet) and documented in AUTOMATION_WORKFLOWS.md, which must stay
 * in sync with this list and with the actual n8n workflow JSON under
 * n8n/workflows/. `intendedSchedule` is informational only — n8n owns the
 * real schedule; the app has no way to know it live.
 */
export const AUTOMATION_WORKFLOWS: { key: string; label: string; intendedSchedule: string; endpoint: string }[] = [
  {
    key: "quote-expiry",
    label: "Quote Expiry Handling",
    intendedSchedule: "Every 15 minutes",
    endpoint: "/api/automation/quote-expiry",
  },
  {
    key: "payment-followup",
    label: "Payment Follow-up Reminders",
    intendedSchedule: "Every hour",
    endpoint: "/api/automation/payment-followup",
  },
  {
    key: "otb-requirement-check",
    label: "OTB Requirement Checks",
    intendedSchedule: "Daily at 9:00 AM IST",
    endpoint: "/api/automation/otb-requirement-check",
  },
  {
    key: "lead-followup",
    label: "Periodic Service Follow-ups",
    intendedSchedule: "Daily at 10:00 AM IST",
    endpoint: "/api/automation/lead-followup",
  },
  {
    key: "document-reminder",
    label: "Document Reminders (every 24h while documents are outstanding)",
    intendedSchedule: "Daily at 11:00 AM IST",
    endpoint: "/api/automation/document-reminder",
  },
  {
    key: "document-retention",
    label: "Document Retention Purge",
    intendedSchedule: "Weekly, Sunday 3:00 AM IST",
    endpoint: "/api/automation/document-retention",
  },
  {
    key: "visa-extension-reminder",
    label: "Visa Extension: Day-25 Re-Extension Reminder",
    intendedSchedule: "Daily at 9:00 AM IST",
    endpoint: "/api/automation/visa-extension-reminder",
  },
  {
    key: "audit-retention",
    label: "Audit Trail Retention (dry-run only until confirmed)",
    intendedSchedule: "Weekly, Sunday 4:00 AM IST",
    endpoint: "/api/automation/audit-retention",
  },
  {
    key: "return-ticket-auto-complete",
    label: "Return Ticket: Auto-complete After Travel",
    intendedSchedule: "Daily at 6:00 AM IST",
    endpoint: "/api/automation/return-ticket-auto-complete",
  },
  {
    key: "upsell-campaigns",
    label: "Upsell campaigns: OTB, Return Ticket, Visa Extension, Flight ↔ New Visa",
    intendedSchedule: "Every hour (each campaign sends at its own local hour)",
    endpoint: "/api/automation/upsell-campaigns",
  },
  {
    key: "staff-reports",
    label: "Staff alerts (11/3/6), Admin daily report (8 PM), weekly report (Mon 12 PM) — with Excel",
    intendedSchedule: "Every hour (each report sends at its own local hour)",
    endpoint: "/api/automation/staff-reports",
  },
  {
    key: "staff-alerts",
    label: "Staff Alerts: Follow-ups Due & Delayed Bookings",
    intendedSchedule: "Every hour",
    endpoint: "/api/automation/staff-alerts",
  },
  {
    key: "sla-escalation",
    label: "SLA Escalation: Bookings Stuck in a Status",
    intendedSchedule: "Every hour",
    endpoint: "/api/automation/sla-escalation",
  },
  {
    key: "abandoned-quote-coupons",
    label: "Coupon Offers: unpaid New Visa / OTB / Return Ticket (Admin toggle)",
    intendedSchedule: "Every hour",
    endpoint: "/api/automation/abandoned-quote-coupons",
  },
];
