import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { configuredGatewayFee, gatewayMethodOf, paymentSettlement } from "../src/lib/payments/gateway-fee";
import { RazorpayGateway } from "../src/lib/payments/razorpay-gateway";

const rates = { gatewayFeePercent: 2, upiFeePercent: 0.5, cardFeePercent: 2.5, netBankingFeePercent: null };
const payment = { method: "GATEWAY", amount: 1000, couponDiscount: 100, gstAmount: 18, gatewayFee: 18.36, gatewayFeeAbsorbed: 0, gatewayFeeByMethod: null, invoiceOverride: null };

describe("Gateway fee by the method the customer used (I9)", () => {
  it("reads the provider's method names", () => {
    expect(["upi", "card", "netbanking", "credit_card", "net_banking", "wallet", "", undefined].map(gatewayMethodOf)).toEqual(["UPI", "CARD", "NET_BANKING", "CARD", "NET_BANKING", "OTHER", null, null]);
  });

  it("uses the method's own rate, else the general one", () => {
    expect(configuredGatewayFee(1000, rates, "UPI")).toBe(5);
    expect(configuredGatewayFee(1000, rates, "CARD")).toBe(25);
    expect(configuredGatewayFee(1000, rates, "NET_BANKING")).toBe(20);
    expect(configuredGatewayFee(1000, rates, null)).toBe(20);
  });

  it("a payment with no method recorded costs nothing beyond what the customer paid", () => {
    expect(paymentSettlement(payment)).toMatchObject({ billed: 936.36, providerFee: 18.36, netReceived: 918, cost: 0, basis: "CONFIGURED" });
  });

  it("the fee by method, the actual fee and the actual collection drive the net received and the profit", () => {
    expect(paymentSettlement({ ...payment, gatewayFeeByMethod: 4.68 })).toMatchObject({ providerFee: 4.68, netReceived: 931.68, cost: -13.68 });
    const override = { actualGatewayFee: 22, actualCollected: 930 };
    expect(paymentSettlement({ ...payment, gatewayFeeByMethod: 4.68, invoiceOverride: override })).toMatchObject({ basis: "ACTUAL", providerFee: 22, netReceived: 908, cost: 10 });
    expect(paymentSettlement({ ...payment, gatewayFeeByMethod: 4.68, invoiceOverride: { ...override, gatewayFeeBasis: "CONFIGURED" } })).toMatchObject({ basis: "CONFIGURED", providerFee: 4.68 });
  });

  it("an absorbed fee is our cost; a bank transfer has none", () => {
    expect(paymentSettlement({ ...payment, gatewayFee: 0, gatewayFeeAbsorbed: 20 }).cost).toBe(20);
    expect(paymentSettlement({ ...payment, method: "BANK_TRANSFER", gatewayFee: 0, gatewayFeeAbsorbed: 0 })).toMatchObject({ providerFee: 0, cost: 0 });
  });

  it("reads the method from a signed Razorpay payment_link.paid event", () => {
    const body = JSON.stringify({
      event: "payment_link.paid",
      payload: { payment_link: { entity: { id: "plink_1", amount_paid: 10200, currency: "INR" } }, payment: { entity: { id: "pay_1", amount: 10200, currency: "INR", method: "netbanking" } } },
    });
    const signature = crypto.createHmac("sha256", "test-hook").update(body).digest("hex");
    const event = new RazorpayGateway("rzp_test_x", "x", "test-hook").verifyAndParseWebhook(body, signature);
    expect(event).toMatchObject({ type: "PAYMENT_SUCCESS", method: "netbanking" });
    expect(gatewayMethodOf(event?.method)).toBe("NET_BANKING");
  });
});
