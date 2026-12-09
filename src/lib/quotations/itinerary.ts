import { z } from "zod";
import type { ServiceType } from "../../generated/prisma/enums";

/**
 * P22 item 7 — multi-sector itinerary on a quotation (Quotation.itinerary,
 * a Json column). Pure module (no `db` import) so the CRM quote builder and
 * the customer quote page can import it directly — see validity-cap.ts's
 * doc comment for why DB-backed helpers must stay out of client bundles.
 */

export const MAX_ITINERARY_SEGMENTS = 8;

const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).optional();

/** Empty string is allowed (an untouched <input type="datetime-local">); anything else must parse as a date. */
const optionalDateTime = z
  .string()
  .trim()
  .refine((value) => value === "" || !Number.isNaN(new Date(value).getTime()), "Enter a valid date/time")
  .optional();

export const itinerarySegmentSchema = z.object({
  from: z.string().trim().min(1, "Enter where this sector departs from").max(80, "Keep this under 80 characters"),
  to: z.string().trim().min(1, "Enter where this sector arrives").max(80, "Keep this under 80 characters"),
  departAt: optionalDateTime,
  arriveAt: optionalDateTime,
  airline: optionalText(80),
  flightNumber: optionalText(20),
  /** Client doc 2026-10-14 — each sector's departure / arrival terminal. */
  departTerminal: optionalText(60),
  arriveTerminal: optionalText(60),
  notes: optionalText(300),
  /** Client doc 16 Nov (A9) — a round-trip quote marks its return sectors; absent / blank = outbound (the form's
   * hidden field posts "" for an outbound sector — client 9 Dec "Invalid option: expected one of OUTBOUND|RETURN"). */
  leg: z.enum(["", "OUTBOUND", "RETURN"]).optional(),
});

export const itinerarySchema = z
  .array(itinerarySegmentSchema)
  .max(MAX_ITINERARY_SEGMENTS, `An itinerary can have at most ${MAX_ITINERARY_SEGMENTS} sectors`);

export type ItinerarySegment = z.infer<typeof itinerarySegmentSchema>;

/** Only Visa Change (A2A/Border flight legs) and Flight Special Fare quotes carry a multi-sector itinerary. */
export function supportsMultiSectorItinerary(serviceType: ServiceType): boolean {
  return serviceType === "VISA_CHANGE" || serviceType === "FLIGHT_SPECIAL_FARE";
}

/** Normalized, storage-ready segment: blank optional strings dropped, date/times stored as ISO strings. */
export interface StoredItinerarySegment {
  from: string;
  to: string;
  departAt?: string;
  arriveAt?: string;
  airline?: string;
  flightNumber?: string;
  departTerminal?: string;
  arriveTerminal?: string;
  notes?: string;
  /** Client doc 16 Nov (A9) — only stored for a return sector. */
  leg?: "RETURN";
}

/** Client doc 16 Nov (A9) — a quote is round trip when any sector is marked as the return. */
export function isRoundTrip(segments: { leg?: string }[]): boolean {
  return segments.some((segment) => segment.leg === "RETURN");
}

function blankToUndefined(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === "" ? undefined : value.trim();
}

function toIso(value: string | undefined): string | undefined {
  const present = blankToUndefined(value);
  return present ? new Date(present).toISOString() : undefined;
}

/** Validated form/API input → what gets written to Quotation.itinerary. */
export function normalizeItinerary(segments: ItinerarySegment[]): StoredItinerarySegment[] {
  return segments.map((segment) => {
    const stored: StoredItinerarySegment = { from: segment.from.trim(), to: segment.to.trim() };
    const departAt = toIso(segment.departAt);
    const arriveAt = toIso(segment.arriveAt);
    const airline = blankToUndefined(segment.airline);
    const flightNumber = blankToUndefined(segment.flightNumber);
    const notes = blankToUndefined(segment.notes);
    const departTerminal = blankToUndefined(segment.departTerminal);
    const arriveTerminal = blankToUndefined(segment.arriveTerminal);
    if (departTerminal) stored.departTerminal = departTerminal;
    if (arriveTerminal) stored.arriveTerminal = arriveTerminal;
    if (departAt) stored.departAt = departAt;
    if (arriveAt) stored.arriveAt = arriveAt;
    if (airline) stored.airline = airline;
    if (flightNumber) stored.flightNumber = flightNumber;
    if (notes) stored.notes = notes;
    if (segment.leg === "RETURN") stored.leg = "RETURN";
    return stored;
  });
}

/** Defensive read of the Json column — anything malformed is dropped rather than trusted. */
export function parseStoredItinerary(value: unknown): StoredItinerarySegment[] {
  if (!Array.isArray(value)) return [];
  const result: StoredItinerarySegment[] = [];
  for (const raw of value) {
    const parsed = itinerarySegmentSchema.safeParse(raw);
    if (parsed.success) result.push(normalizeItinerary([parsed.data])[0]);
  }
  return result;
}

/** The main flight fields a Special Fare quote derives from its sectors. */
export interface SectorFlightFields {
  fromAirportCode: string;
  toAirportCode: string;
  airline?: string;
  flightNumber?: string;
  flightDateTime?: string;
  arrivalDateTime?: string;
  /** The first sector's departure terminal (the quote's "Terminal"). */
  terminal?: string;
}

/**
 * Client 2026-10-13 ("lots of duplicancy" in Special Fare): the flight is
 * entered once, as sectors, and the quote's route / airline / flight number /
 * departure / arrival come from them — first sector's departure, last
 * sector's arrival. A round trip (back where it started) takes the outbound
 * destination as the route's "to", so DEL → DXB → DEL reads "DEL → DXB".
 */
export function flightFieldsFromSectors(
  allSegments: { from: string; to: string; departAt?: string; arriveAt?: string; airline?: string; flightNumber?: string; departTerminal?: string; leg?: string }[]
): SectorFlightFields | null {
  // Client doc 16 Nov (A9) — a round trip's route / times are its outbound journey; the return sectors stay in the itinerary.
  const outbound = allSegments.filter((segment) => segment.leg !== "RETURN");
  const segments = outbound.length > 0 ? outbound : allSegments;
  if (segments.length === 0) return null;
  const first = segments[0];
  const last = segments[segments.length - 1];
  const from = first.from.trim().toUpperCase();
  let to = last.to.trim().toUpperCase();
  if (to === from && segments.length > 1) to = segments[Math.ceil(segments.length / 2) - 1].to.trim().toUpperCase();
  const text = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);
  return {
    fromAirportCode: from,
    toAirportCode: to,
    airline: text(first.airline),
    flightNumber: text(first.flightNumber),
    flightDateTime: text(first.departAt),
    arrivalDateTime: text(last.arriveAt),
    terminal: text(first.departTerminal),
  };
}
