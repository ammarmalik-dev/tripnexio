import { SERVICE_TYPE_LABELS } from "../crm/labels";
import type { ServiceType } from "../../generated/prisma/enums";

// Pure helpers (no DB) so client components and tests can use them too.

/**
 * Client doc 16 Nov (I11) + client decision 2 Dec — coupons exist only for New Visa, OTB and Return Ticket. Every place a
 * coupon is created, listed, applied or sent takes the services from here.
 */
export const COUPON_SERVICES = ["NEW_VISA", "OTB", "RETURN_TICKET"] as const satisfies readonly ServiceType[];
export type CouponService = (typeof COUPON_SERVICES)[number];

export function isCouponService(serviceType: string): serviceType is CouponService {
  return (COUPON_SERVICES as readonly string[]).includes(serviceType);
}

const ALL_COUPON_SERVICES_LABEL = COUPON_SERVICES.map((type) => SERVICE_TYPE_LABELS[type]).join(", ");

/**
 * Admin handover §17 — a coupon's service restriction. An empty list means every coupon service. Returns the
 * customer-facing error, or null when the coupon covers `serviceType`.
 */
export function couponServiceError(couponServiceTypes: readonly ServiceType[], serviceType: ServiceType): string | null {
  if (!isCouponService(serviceType)) return `Coupons can't be used for ${SERVICE_TYPE_LABELS[serviceType]}.`;
  if (couponServiceTypes.length === 0 || couponServiceTypes.includes(serviceType)) return null;
  return `This code isn't valid for ${SERVICE_TYPE_LABELS[serviceType]}.`;
}

/** "New Visa, OTB" — the list label for a coupon's service restriction. */
export function couponServicesLabel(couponServiceTypes: readonly ServiceType[]): string {
  return couponServiceTypes.length === 0 ? ALL_COUPON_SERVICES_LABEL : couponServiceTypes.map((type) => SERVICE_TYPE_LABELS[type]).join(", ");
}

/** The services a coupon can be restricted to in the Admin / CRM pickers. */
export const COUPON_SERVICE_OPTIONS: { value: ServiceType; label: string }[] = COUPON_SERVICES.map((value) => ({ value, label: SERVICE_TYPE_LABELS[value] }));
