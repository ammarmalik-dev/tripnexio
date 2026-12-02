/**
 * Client doc 16 Nov (I9) + client decision 2 Dec — the gateway's real fee depends on how the customer paid. The payment
 * link stays as it is; once paid, the gateway tells us the method (UPI / Card / Net Banking) and the fee configured for it
 * (Admin → Tax & Fees) is calculated and stored on the payment. The invoice edit can record the provider's actual fee and
 * the amount really collected, and choose which of the two fees the P&L uses. Pure — no DB.
 */
export const GATEWAY_METHODS = ["UPI", "CARD", "NET_BANKING", "OTHER"] as const;
export type GatewayMethod = (typeof GATEWAY_METHODS)[number];

export const GATEWAY_METHOD_LABELS: Record<GatewayMethod, string> = { UPI: "UPI", CARD: "Card", NET_BANKING: "Net Banking", OTHER: "Wallet / other" };

/** The provider's method name ("upi", "card", "netbanking", "credit_card", "wallet"…) as ours; null when it sent none. */
export function gatewayMethodOf(raw: unknown): GatewayMethod | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (value.startsWith("upi")) return "UPI";
  if (value.includes("card") || value === "emi") return "CARD";
  if (value.startsWith("netbanking")) return "NET_BANKING";
  return "OTHER";
}

type DecimalLike = { toString(): string } | number | null | undefined;
const num = (value: DecimalLike): number => (value == null ? 0 : Number(value.toString()));
const round = (value: number): number => Math.round(value * 100) / 100;

export interface GatewayFeeRates {
  gatewayFeePercent: DecimalLike;
  upiFeePercent: DecimalLike;
  cardFeePercent: DecimalLike;
  netBankingFeePercent: DecimalLike;
}

/** The configured percentage for a method; a method without its own rate (or an unknown one) uses the general rate. */
export function methodFeePercent(rates: GatewayFeeRates, method: GatewayMethod | null): number {
  const own = method === "UPI" ? rates.upiFeePercent : method === "CARD" ? rates.cardFeePercent : method === "NET_BANKING" ? rates.netBankingFeePercent : null;
  return num(own ?? rates.gatewayFeePercent);
}

/** The fee the gateway keeps from `total` (everything the customer paid). */
export function configuredGatewayFee(total: number, rates: GatewayFeeRates, method: GatewayMethod | null): number {
  return round((total * methodFeePercent(rates, method)) / 100);
}

export type GatewayFeeBasis = "CONFIGURED" | "ACTUAL";

export interface SettlementPayment {
  method: string;
  amount: DecimalLike;
  couponDiscount: DecimalLike;
  gstAmount: DecimalLike;
  gatewayFee: DecimalLike;
  gatewayFeeAbsorbed: DecimalLike;
  gatewayFeeByMethod: DecimalLike;
  invoiceOverride: unknown;
}

export interface Settlement {
  /** What the payment asked for. */
  billed: number;
  /** Really collected (the invoice edit's actual amount, else billed). */
  collected: number;
  /** The gateway charge the customer paid on top. */
  chargedToCustomer: number;
  /** What the gateway keeps, on the chosen basis. */
  providerFee: number;
  configuredFee: number;
  actualFee: number | null;
  basis: GatewayFeeBasis;
  netReceived: number;
  /** What this does to the profit: the fee not covered by the customer, less any over-collection (negative = gain). */
  cost: number;
}

/** One successful payment as it reached the company. A bank transfer has no gateway fee. */
export function paymentSettlement(payment: SettlementPayment): Settlement {
  const raw = (payment.invoiceOverride && typeof payment.invoiceOverride === "object" && !Array.isArray(payment.invoiceOverride) ? payment.invoiceOverride : {}) as Record<string, unknown>;
  const chargedToCustomer = num(payment.gatewayFee);
  const billed = round(Math.max(0, num(payment.amount) - num(payment.couponDiscount)) + num(payment.gstAmount) + chargedToCustomer);
  const collected = typeof raw.actualCollected === "number" ? raw.actualCollected : billed;
  // Before the method was recorded, the fee estimated at link creation stands in.
  const configuredFee =
    payment.method === "BANK_TRANSFER" ? 0 : payment.gatewayFeeByMethod != null ? num(payment.gatewayFeeByMethod) : round(chargedToCustomer + num(payment.gatewayFeeAbsorbed));
  const actualFee = typeof raw.actualGatewayFee === "number" ? raw.actualGatewayFee : null;
  const basis: GatewayFeeBasis = actualFee !== null && raw.gatewayFeeBasis !== "CONFIGURED" ? "ACTUAL" : "CONFIGURED";
  const providerFee = basis === "ACTUAL" && actualFee !== null ? actualFee : configuredFee;
  return {
    billed,
    collected,
    chargedToCustomer,
    providerFee,
    configuredFee,
    actualFee,
    basis,
    netReceived: round(collected - providerFee),
    cost: round(providerFee - chargedToCustomer - (collected - billed)),
  };
}
