import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { itinerarySegmentSchema, isRoundTrip } from "../src/lib/quotations/itinerary";
import { DRAFT_TRIP_FIELDS, leadDraftSchema } from "../src/lib/validation/lead-draft-schema";

describe("client 9 Dec — Special Fare", () => {
  it("saves a quotation whose outbound sector posts a blank leg", () => {
    const sector = { from: "DEL", to: "DXB", departAt: "", arriveAt: "", airline: "", flightNumber: "", departTerminal: "", arriveTerminal: "", notes: "" };
    expect(itinerarySegmentSchema.safeParse({ ...sector, leg: "" }).success).toBe(true);
    expect(itinerarySegmentSchema.safeParse({ ...sector, leg: "RETURN" }).success).toBe(true);
    expect(itinerarySegmentSchema.safeParse({ ...sector, leg: "SIDEWAYS" }).success).toBe(false);
    expect(isRoundTrip([{ leg: "" }])).toBe(false);
  });

  it("an abandoned flight form keeps its sector and return date", () => {
    expect(DRAFT_TRIP_FIELDS).toEqual(expect.arrayContaining(["origin", "destination", "returnDate"]));
    const parsed = leadDraftSchema.parse({
      serviceType: "FLIGHT_SPECIAL_FARE",
      fullName: "Test Person",
      mobile: "919876543210",
      email: "test@example.com",
      trip: { origin: "New Delhi - Indira Gandhi International Airport (DEL)", destination: "Dubai - Dubai International Airport (DXB)", returnDate: "2027-01-20" },
    });
    expect(parsed.trip).toMatchObject({ origin: expect.stringContaining("DEL"), destination: expect.stringContaining("DXB") });
    expect(readFileSync("src/lib/whatsapp-bot/engine.ts", "utf8")).toMatch(/BOT_DRAFT_TRIP_KEYS = \["origin", "destination", "returnDate"/);
  });

  it("a lead completed from a draft counts from its completion", () => {
    expect(readFileSync("src/lib/leads/create-lead.ts", "utf8")).toMatch(/createdAt: new Date\(\),\s*\n?\s*details: \{ \.\.\.safeDetails, passengerIds, completedFromDraft: true, draftStartedAt/);
  });
});
