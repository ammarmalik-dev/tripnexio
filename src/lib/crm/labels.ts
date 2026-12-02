import type {
  ServiceType,
  LeadStatus,
  LeadTemperature,
  DocumentStatus,
  BookingStatus,
  PaxType,
  PaymentStatus,
  RefundStatus,
  CouponType,
  CouponCategory,
  NotificationChannel,
  TaskType,
  TaskPriority,
  TaskStatus,
  ProtectionPlanStatus,
  LeaveStatus,
  LeaveType,
  KnowledgeArticleCategory,
} from "../../generated/prisma/enums";

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  NEW_VISA: "New Visa",
  VISA_EXTENSION: "Visa Extension",
  VISA_CHANGE: "Visa Change",
  FLIGHT_SPECIAL_FARE: "Flight Special Fare",
  RETURN_TICKET: "Return Ticket",
  OTB: "OTB",
  OTHER: "Other",
};

export const SERVICE_TYPE_OPTIONS: { value: ServiceType; label: string }[] = (
  Object.entries(SERVICE_TYPE_LABELS) as [ServiceType, string][]
).map(([value, label]) => ({ value, label }));

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP_REQUIRED: "Follow-up Required",
  CUSTOMER_RESPONDED: "Customer Responded",
  QUALIFIED: "Qualified",
  QUOTATION_CREATED: "Quotation Created",
  QUOTATION_ACCEPTED: "Quotation Accepted",
  PAYMENT_PENDING: "Payment Pending",
  CONVERTED: "Converted",
  LOST: "Lost",
  CLOSED: "Closed",
};

/** J3 — New Visa / OTB / Return Ticket have no quotation: their accepted stage is an unpaid payment link. */
export function leadStatusLabel(status: LeadStatus, serviceType: ServiceType): string {
  const direct = serviceType === "NEW_VISA" || serviceType === "OTB" || serviceType === "RETURN_TICKET";
  return LEAD_STATUS_LABELS[direct && (status === "QUOTATION_ACCEPTED" || status === "QUOTATION_CREATED") ? "PAYMENT_PENDING" : status];
}

export const LEAD_STATUS_OPTIONS: { value: LeadStatus; label: string }[] = (
  Object.entries(LEAD_STATUS_LABELS) as [LeadStatus, string][]
).map(([value, label]) => ({ value, label }));

export const LEAD_TEMPERATURE_LABELS: Record<LeadTemperature, string> = {
  HOT: "Hot",
  WARM: "Warm",
  COLD: "Cold",
};

export const LEAD_TEMPERATURE_OPTIONS: { value: LeadTemperature; label: string }[] = (
  Object.entries(LEAD_TEMPERATURE_LABELS) as [LeadTemperature, string][]
).map(([value, label]) => ({ value, label }));

/** Client doc 2026-10-15 (I6) — Pending, Received, Validated, Rejected, Additional Required. */
export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  REQUIRED: "Pending",
  MISSING: "Additional Documents Required",
  RECEIVED: "Uploaded / Received",
  VERIFIED: "Validated",
  REJECTED: "Rejected",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Cancelled (Refunded)",
};

export const BOOKING_STATUS_OPTIONS: { value: BookingStatus; label: string }[] = (
  Object.entries(BOOKING_STATUS_LABELS) as [BookingStatus, string][]
).map(([value, label]) => ({ value, label }));

export const PAX_TYPE_LABELS: Record<PaxType, string> = {
  ADULT: "Adult",
  CHILD: "Child",
  INFANT: "Infant",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  SUCCESS: "Success",
  FAILED: "Failed",
  EXPIRED: "Expired",
};

export const PAYMENT_STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = (
  Object.entries(PAYMENT_STATUS_LABELS) as [PaymentStatus, string][]
).map(([value, label]) => ({ value, label }));

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
};

export const REFUND_STATUS_OPTIONS: { value: RefundStatus; label: string }[] = (
  Object.entries(REFUND_STATUS_LABELS) as [RefundStatus, string][]
).map(([value, label]) => ({ value, label }));

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  SICK: "Sick",
  CASUAL: "Casual",
  OTHER: "Other",
};

export const LEAVE_TYPE_OPTIONS: { value: LeaveType; label: string }[] = (
  Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][]
).map(([value, label]) => ({ value, label }));

export const DOCUMENT_STATUS_OPTIONS: { value: DocumentStatus; label: string }[] = (
  Object.entries(DOCUMENT_STATUS_LABELS) as [DocumentStatus, string][]
).map(([value, label]) => ({ value, label }));

// GCC_COUNTRY_LABELS/GCC_COUNTRY_OPTIONS removed (Step 6.1, client-locked-
// spec roadmap) — Country is now a real Admin-managed table, not a fixed
// enum; see src/lib/admin/use-countries.ts for the client-side fetch hook.

export const COUPON_TYPE_LABELS: Record<CouponType, string> = {
  PERCENTAGE: "Percentage",
  FIXED_AMOUNT: "Fixed Amount",
};

export const COUPON_TYPE_OPTIONS: { value: CouponType; label: string }[] = (
  Object.entries(COUPON_TYPE_LABELS) as [CouponType, string][]
).map(([value, label]) => ({ value, label }));

/** CRM.md §8 / ADMIN.md §25 (Step 22) — who the coupon is for, separate from CouponType's discount shape. */
export const COUPON_CATEGORY_LABELS: Record<CouponCategory, string> = {
  EMPLOYEE: "Employee",
  EXTERNAL: "External",
  ABANDONED_QUOTATION: "Abandoned Quotation",
};

export const COUPON_CATEGORY_OPTIONS: { value: CouponCategory; label: string }[] = (
  Object.entries(COUPON_CATEGORY_LABELS) as [CouponCategory, string][]
).map(([value, label]) => ({ value, label }));

export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  SMS: "SMS",
};

export const NOTIFICATION_CHANNEL_OPTIONS: { value: NotificationChannel; label: string }[] = (
  Object.entries(NOTIFICATION_CHANNEL_LABELS) as [NotificationChannel, string][]
).map(([value, label]) => ({ value, label }));

export const KNOWLEDGE_ARTICLE_CATEGORY_LABELS: Record<KnowledgeArticleCategory, string> = {
  SOP: "SOP / Documentation",
  STAFF_FAQ: "Staff FAQ",
  TRAINING: "Training Material",
};

export const KNOWLEDGE_ARTICLE_CATEGORY_OPTIONS: { value: KnowledgeArticleCategory; label: string }[] = (
  Object.entries(KNOWLEDGE_ARTICLE_CATEGORY_LABELS) as [KnowledgeArticleCategory, string][]
).map(([value, label]) => ({ value, label }));

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  DOCUMENT_COLLECTION: "Document Collection",
  MANUAL_VERIFICATION: "Manual Verification",
  QUOTE_FOLLOW_UP: "Quote Follow-up",
  CROSS_SELL_FOLLOW_UP: "Cross-sell Follow-up",
  PROTECTION_PLAN_REVIEW: "Protection Plan Review",
  PROTECTION_PLAN_REFUND_REVIEW: "Protection Plan Refund Review",
  MANUAL: "Manual Task",
  SUPPORT_REQUEST: "Support Request",
};

export const TASK_TYPE_OPTIONS: { value: TaskType; label: string }[] = (
  Object.entries(TASK_TYPE_LABELS) as [TaskType, string][]
).map(([value, label]) => ({ value, label }));

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
};

export const TASK_PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = (
  Object.entries(TASK_PRIORITY_LABELS) as [TaskPriority, string][]
).map(([value, label]) => ({ value, label }));

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = (
  Object.entries(TASK_STATUS_LABELS) as [TaskStatus, string][]
).map(([value, label]) => ({ value, label }));

/** Exact 14-status list, New_Visa.md §9 — display labels only, values must match the enum verbatim. */
export const PROTECTION_PLAN_STATUS_LABELS: Record<ProtectionPlanStatus, string> = {
  NOT_OFFERED: "Not Offered",
  OFFERED: "Offered",
  SELECTED_TERMS_PENDING: "Selected — Terms Pending",
  TERMS_ACCEPTED: "Terms Accepted",
  PURCHASED: "Purchased",
  UNDER_ELIGIBILITY_REVIEW: "Under Eligibility Review",
  ELIGIBLE: "Eligible",
  INELIGIBLE: "Ineligible",
  CANCELLED: "Cancelled",
  REFUND_UNDER_REVIEW: "Refund Under Review",
  REFUND_APPROVED: "Refund Approved",
  REFUND_REJECTED: "Refund Rejected",
  REFUND_PROCESSING: "Refund Processing",
  REFUND_COMPLETED: "Refund Completed",
};

export const PROTECTION_PLAN_STATUS_OPTIONS: { value: ProtectionPlanStatus; label: string }[] = (
  Object.entries(PROTECTION_PLAN_STATUS_LABELS) as [ProtectionPlanStatus, string][]
).map(([value, label]) => ({ value, label }));
