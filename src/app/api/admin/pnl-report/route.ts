import type { NextRequest } from "next/server";
import { jsonError, jsonSuccess } from "@/lib/api/respond";
import { db } from "@/lib/db";
import { paymentSettlement } from "@/lib/payments/gateway-fee";
import { quotationCost } from "@/lib/reports/finance/shared";
import { requirePermission } from "@/lib/auth/require-permission";

function toNumber(value: { toString(): string } | null | undefined): number {
  return value ? Number(value.toString()) : 0;
}

/**
 * Step 28 (audit §4.8) — ADMIN.md §29's P&L report, reporting-only (no
 * write path here). Every figure is a real, computed aggregate — never
 * estimated or fabricated.
 *
 * Scoping: the whole report is anchored to SUCCESS payments whose
 * `updatedAt` falls in [from, to] — the same "succeeded today" proxy
 * already used and disclosed in Step 27's TODAY_PAYMENTS_SUMMARY handler
 * (Payment has no dedicated succeeded-at timestamp). Vendor cost and
 * margin are pulled from those SAME bookings' selected quotations, so
 * revenue and its matched costs always reconcile to the same underlying
 * booking set for the period — not two independently-date-filtered
 * queries that could silently drift apart.
 *
 * Refunds are scoped independently, by the refund's OWN createdAt (a
 * refund issued this period reduces this period's net result regardless
 * of which period the original sale fell in — standard P&L practice, and
 * the only sensible interpretation here since Refund has no link back to
 * "the period its original payment was recognized in" beyond the payment
 * row itself, which this report deliberately doesn't re-join for refunds).
 *
 * Client decision 2 Dec — Gross Sale, Coupon Discount and Net Sale are separate lines. Client doc 16 Nov (I9) — the
 * gateway's fee follows the method the customer used (or the actual fee entered on the invoice edit), and only the part
 * the customer didn't pay is our cost; an actual collection different from the billed total moves the result too
 * (src/lib/payments/gateway-fee.ts). GST is informational. Vendor cost counts once per booking, with its main payment.
 */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("finance.manage");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (!from || !to) {
    return jsonError(400, "Provide both a from and to date.");
  }
  const fromDate = new Date(from);
  const toDate = new Date(to);
  // Inclusive of the entire `to` day — a bare date parses to that day's UTC
  // midnight, which would otherwise exclude anything that happened later
  // that same day.
  const toDateEndOfDay = new Date(toDate.getTime() + 24 * 60 * 60 * 1000 - 1);

  const payments = await db.payment.findMany({
    where: { status: "SUCCESS", updatedAt: { gte: fromDate, lte: toDateEndOfDay } },
    include: { booking: { include: { lead: { include: { quotations: { where: { isSelected: true } } } } } } },
  });

  let grossSale = 0;
  let couponDiscount = 0;
  let gstCollected = 0;
  let vendorCost = 0;
  let margin = 0;
  let gatewayCharged = 0;
  let gatewayFees = 0;
  let collected = 0;
  let netReceived = 0;
  let gatewayCost = 0;
  const costedBookings = new Set<string>();
  for (const payment of payments) {
    grossSale += toNumber(payment.amount);
    couponDiscount += toNumber(payment.couponDiscount);
    gstCollected += toNumber(payment.gstAmount);
    const settlement = paymentSettlement(payment);
    gatewayCharged += settlement.chargedToCustomer;
    gatewayFees += settlement.providerFee;
    collected += settlement.collected;
    netReceived += settlement.netReceived;
    gatewayCost += settlement.cost;
    const quotation = payment.booking.lead.quotations[0];
    if (quotation && payment.purpose === "PRIMARY" && !costedBookings.has(payment.bookingId)) {
      costedBookings.add(payment.bookingId);
      vendorCost += quotationCost(quotation);
      margin += toNumber(quotation.margin);
    }
  }

  const refunds = await db.refund.findMany({
    where: { status: "COMPLETED", createdAt: { gte: fromDate, lte: toDateEndOfDay } },
    select: { refundAmount: true },
  });
  const totalRefunds = refunds.reduce((sum, refund) => sum + toNumber(refund.refundAmount), 0);

  const expenses = await db.expense.findMany({
    where: { date: { gte: fromDate, lte: toDateEndOfDay } },
    include: { category: true },
  });
  const expensesByCategory = new Map<string, { categoryId: string; categoryName: string; total: number }>();
  for (const expense of expenses) {
    const existing = expensesByCategory.get(expense.categoryId);
    // Client corrections 2026-10-05 — an expense costs its total, GST included.
    const amount = toNumber(expense.amount) + toNumber(expense.gstAmount);
    if (existing) existing.total += amount;
    else expensesByCategory.set(expense.categoryId, { categoryId: expense.categoryId, categoryName: expense.category.name, total: amount });
  }
  const totalExpenses = [...expensesByCategory.values()].reduce((sum, entry) => sum + entry.total, 0);

  const netSale = grossSale - couponDiscount;
  const netPnl = netSale - vendorCost - gatewayCost - totalRefunds - totalExpenses;

  return jsonSuccess({
    from,
    to,
    paymentCount: payments.length,
    grossSale: grossSale.toFixed(2),
    couponDiscount: couponDiscount.toFixed(2),
    netSale: netSale.toFixed(2),
    vendorCost: vendorCost.toFixed(2),
    margin: margin.toFixed(2),
    collected: collected.toFixed(2),
    gatewayCharged: gatewayCharged.toFixed(2),
    gatewayFees: gatewayFees.toFixed(2),
    netReceived: netReceived.toFixed(2),
    gatewayCost: gatewayCost.toFixed(2),
    gstCollected: gstCollected.toFixed(2),
    refunds: totalRefunds.toFixed(2),
    expensesByCategory: [...expensesByCategory.values()]
      .sort((a, b) => b.total - a.total)
      .map((entry) => ({ ...entry, total: entry.total.toFixed(2) })),
    totalExpenses: totalExpenses.toFixed(2),
    netPnl: netPnl.toFixed(2),
    assumptions: [
      "Sales are scoped to Payments whose status became SUCCESS with an updatedAt in this range — Payment has no dedicated succeeded-at timestamp.",
      "Gateway fee: the rate of the method the customer used (Admin → Tax & Fees), or the actual fee entered on the invoice edit. Only the part not covered by the gateway charge the customer paid reduces the profit; an actual collection different from the billed total is included too.",
      "Vendor cost and margin count once per booking, with its main payment (extra payments add sales only). GST is informational.",
      "Refunds are scoped by their own date, independent of which period the original payment fell in.",
    ],
  });
}
