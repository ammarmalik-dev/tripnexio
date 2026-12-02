import type { ServiceType } from "../../generated/prisma/enums";

/**
 * Client doc 16 Nov (J3) — only these services are quoted. New Visa / OTB / Return Ticket are paid by a direct payment
 * link; the priced row behind their payment is internal and never shown as a quotation. Client-safe.
 */
export const QUOTED_SERVICES: ServiceType[] = ["FLIGHT_SPECIAL_FARE", "VISA_CHANGE", "VISA_EXTENSION"];

export function isQuotedService(serviceType: ServiceType): boolean {
  return QUOTED_SERVICES.includes(serviceType);
}
