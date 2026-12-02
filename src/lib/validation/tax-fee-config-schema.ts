import { z } from "zod";

const methodRate = (label: string) => z.number({ error: `Enter the ${label} fee rate` }).min(0, "Can't be negative").max(100, "Can't exceed 100%").nullable().optional();

export const updateTaxFeeConfigSchema = z.object({
  gstRatePercent: z.number({ error: "Enter the GST/tax rate" }).min(0, "Can't be negative").max(100, "Can't exceed 100%"),
  gatewayFeePercent: z.number({ error: "Enter the gateway fee rate" }).min(0, "Can't be negative").max(100, "Can't exceed 100%"),
  /** Client doc 16 Nov (I9) — the gateway's rate per payment method; null = the general rate. */
  upiFeePercent: methodRate("UPI"),
  cardFeePercent: methodRate("card"),
  netBankingFeePercent: methodRate("net banking"),
  /** Client doc 2026-10-15 (G5) — charge the gateway fee to the customer, or absorb it as our expense. */
  gatewayFeeChargedToCustomer: z.boolean().optional(),
});

export type UpdateTaxFeeConfigValues = z.infer<typeof updateTaxFeeConfigSchema>;
