/**
 * Payment gateway service layer — every route talks to this interface, never
 * to a specific provider's SDK directly, so the provider can be swapped
 * later without touching route code. Razorpay was chosen for being
 * INR/GST-friendly (see CLAUDE.md's locked India-to-GCC market scope).
 */

export interface CreatePaymentLinkInput {
  /** Rupees, not paise — the gateway implementation converts as needed. */
  amountInRupees: number;
  /** Shown on the gateway's hosted checkout page. */
  description: string;
  customerName: string;
  /** E.164-ish mobile string as already stored on Customer — the gateway implementation normalizes if needed. */
  customerMobile: string;
  customerEmail: string | null;
  /** Arbitrary key-value metadata attached to the gateway's order/link (e.g. bookingId, paymentId) for reconciliation. */
  notes: Record<string, string>;
  /** null = the link never expires (New Visa / OTB / Return Ticket, client 2026-10-14). */
  expiresAt: Date | null;
  /** Client corrections 2026-10-05 — where the customer returns after paying (their /pay/<token> page), so checkout stays in one tab. */
  callbackUrl?: string;
}

export interface CreatePaymentLinkResult {
  /** The gateway's own id for this link/order — stored as Payment.gatewayRef and used to match incoming webhooks. */
  gatewayRef: string;
  /** The hosted checkout URL — stored as Payment.paymentLink. */
  paymentLink: string;
}

export type GatewayWebhookEventType = "PAYMENT_SUCCESS" | "PAYMENT_FAILED";

export interface GatewayWebhookEvent {
  type: GatewayWebhookEventType;
  /** Matches CreatePaymentLinkResult.gatewayRef — how we find the Payment row this event is about. */
  gatewayRef: string;
  /** The gateway's own id for the actual payment attempt (distinct from the link/order id) — recorded in the audit note for traceability. */
  gatewayPaymentId: string | null;
  /** Raw provider event name, for logging/debugging (e.g. "payment_link.paid"). */
  rawEventName: string;
  /** Amount the gateway reports as paid, in paise — null when the payload doesn't carry one. */
  amountInPaise: number | null;
  /** ISO currency code reported by the gateway (e.g. "INR") — null when absent. */
  currency: string | null;
  /** The gateway's own event id when it's in the payload body (Razorpay sends it as a header instead — see the webhook route). */
  eventId: string | null;
  /** I9 — how the customer paid, as the gateway names it (null when it does not say). */
  method: string | null;
}

/** What the gateway currently says about one payment link (the "Check status" action). */
export interface GatewayLinkStatus {
  paid: boolean;
  gatewayPaymentId: string | null;
  amountInPaise: number | null;
  currency: string | null;
  /** I9 — how the customer paid, as the gateway names it (null when it does not say). */
  method: string | null;
}

export interface PaymentGateway {
  readonly providerName: string;
  createPaymentLink(input: CreatePaymentLinkInput): Promise<CreatePaymentLinkResult>;
  /** Asks the gateway for a link's current state, so a missed webhook can be recovered without a manual override. */
  fetchPaymentLinkStatus(gatewayRef: string): Promise<GatewayLinkStatus>;
  /** Returns null if the signature is invalid or the payload isn't a recognized event — callers must reject the webhook request in that case. */
  verifyAndParseWebhook(rawBody: string, signatureHeader: string | null): GatewayWebhookEvent | null;
  /** Client corrections 2026-10-05 §27 — a cheap authenticated call proving the account's credentials work (Admin health check). */
  healthCheck(): Promise<GatewayHealth>;
  /**
   * Client testing 2026-10-09 (E5) — refunds an approved refund straight
   * through the gateway (amount in paise, against the payment made on the
   * link `gatewayRef`). Throws when the gateway refuses or can't refund
   * automatically — the caller then leaves the refund for manual processing.
   */
  refundPayment(gatewayRef: string, amountInPaise: number, notes: Record<string, string>): Promise<GatewayRefundResult>;
  /** Client doc 2026-10-15 (I5) — the gateway's current status of a refund it accepted ("processed", "pending", "failed"). */
  fetchRefundStatus(refundId: string): Promise<GatewayRefundResult>;
  /**
   * Client doc 16 Nov (I1) — cancels an unpaid payment link (staff switch the payment to bank transfer), so the customer
   * can't also pay the old link. Throws when the gateway refuses (e.g. the link was already paid).
   */
  cancelPaymentLink(gatewayRef: string): Promise<void>;
}

export interface GatewayRefundResult {
  refundId: string;
  /** The gateway's own status for the refund (e.g. Razorpay "processed" / "pending"). */
  status: string;
}

export interface GatewayHealth {
  ok: boolean;
  message: string;
}
