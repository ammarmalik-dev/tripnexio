import type { NextRequest } from "next/server";
import { updateTaxFeeConfigSchema } from "@/lib/validation/tax-fee-config-schema";
import { jsonError, jsonSuccess } from "@/lib/api/respond";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit/log";
import { requirePermission } from "@/lib/auth/require-permission";
import { TAX_FEE_CONFIG_ID } from "@/lib/settings/tax-fee-config";
import { readBodyReason } from "@/lib/api/sensitive-reason";
import { GATEWAY_METHOD_LABELS, type GatewayFeeRates } from "@/lib/payments/gateway-fee";
import { withReason } from "@/lib/validation/sensitive-action";

/** "UPI 0.5%, Card 2.5%, Net Banking general rate" for the audit note. */
const methodRates = (config: GatewayFeeRates) =>
  (["UPI", "CARD", "NET_BANKING"] as const)
    .map((method) => {
      const own = method === "UPI" ? config.upiFeePercent : method === "CARD" ? config.cardFeePercent : config.netBankingFeePercent;
      return `${GATEWAY_METHOD_LABELS[method]} ${own == null ? "general rate" : `${own}%`}`;
    })
    .join(", ");

export async function GET() {
  const auth = await requirePermission("masters.manage");
  if (auth.error) return auth.error;

  const config = await db.taxFeeConfig.findUnique({ where: { id: TAX_FEE_CONFIG_ID } });
  if (!config) return jsonError(404, "Tax/fee configuration not found — run the seed script.");

  return jsonSuccess(config);
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("masters.manage");
  if (auth.error) return auth.error;
  const { session } = auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body.");
  }

  const parsed = updateTaxFeeConfigSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Please check the highlighted fields.", parsed.error.flatten().fieldErrors);
  }
  const reasonResult = readBodyReason(body);
  if (reasonResult.error) return reasonResult.error;
  const { reason } = reasonResult;

  const existing = await db.taxFeeConfig.findUnique({ where: { id: TAX_FEE_CONFIG_ID } });
  if (!existing) return jsonError(404, "Tax/fee configuration not found — run the seed script.");

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.taxFeeConfig.update({ where: { id: TAX_FEE_CONFIG_ID }, data: parsed.data });
    await writeAudit(tx, {
      entityType: "TaxFeeConfig",
      entityId: TAX_FEE_CONFIG_ID,
      action: "UPDATE",
      byUserId: session.id,
      note: withReason(
        `Tax/fee config updated: GST ${existing.gstRatePercent}% -> ${result.gstRatePercent}%, gateway fee ${existing.gatewayFeePercent}% -> ${result.gatewayFeePercent}%, gateway fee ${result.gatewayFeeChargedToCustomer ? "charged to the customer" : "absorbed by TripNexio"}; per method: ${methodRates(existing)} -> ${methodRates(result)} (by ${session.name})`,
        reason
      ),
    });
    return result;
  });

  return jsonSuccess(updated);
}
