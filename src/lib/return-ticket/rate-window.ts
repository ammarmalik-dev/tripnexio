/**
 * Client doc 16 Nov (B2) + client decision 2 Dec — a Return Ticket has two rates: the return date within 20 days of the
 * travel date, or after 20 days. Day 20 itself is "within". The one place this is decided: website, Manual Lead,
 * WhatsApp bot, payment link and vendor cost all use it. Client-safe (no imports).
 */
export const RETURN_WINDOW_DAYS = 20;

export const RETURN_WINDOWS = ["WITHIN_20", "AFTER_20"] as const;
export type ReturnWindow = (typeof RETURN_WINDOWS)[number];

export const RETURN_WINDOW_LABELS: Record<ReturnWindow, string> = {
  WITHIN_20: `Return within ${RETURN_WINDOW_DAYS} days`,
  AFTER_20: `Return after ${RETURN_WINDOW_DAYS} days`,
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** A "YYYY-MM-DD…" date as its UTC day, or null. */
function dayOf(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(value)) return null;
  const time = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(time) ? null : time;
}

/** Which rate the trip falls in; null while either date is missing. */
export function returnWindowFor(travelDate: unknown, returnDate: unknown): ReturnWindow | null {
  const travel = dayOf(travelDate);
  const back = dayOf(returnDate);
  if (travel === null || back === null) return null;
  return (back - travel) / DAY_MS > RETURN_WINDOW_DAYS ? "AFTER_20" : "WITHIN_20";
}

/** The last return date ("YYYY-MM-DD") that still gets the within-20-days rate. */
export function lastWithinWindowDate(travelDate: unknown): string | null {
  const travel = dayOf(travelDate);
  return travel === null ? null : new Date(travel + RETURN_WINDOW_DAYS * DAY_MS).toISOString().slice(0, 10);
}

/** The per-applicant rate for the trip's dates. No "after 20 days" rate set in Admin = one rate for every date. */
export function returnTicketRate(rates: { ratePerApplicant: number; rateAfter20Days: number | null }, travelDate: unknown, returnDate: unknown): number {
  return returnWindowFor(travelDate, returnDate) === "AFTER_20" && rates.rateAfter20Days !== null ? rates.rateAfter20Days : rates.ratePerApplicant;
}
