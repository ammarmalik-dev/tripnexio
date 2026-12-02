import { describe, expect, it } from "vitest";
import { lastWithinWindowDate, returnTicketRate, returnWindowFor } from "../src/lib/return-ticket/rate-window";
import { pickVendorRate } from "../src/lib/vendors/service-rates";

describe("Return Ticket rate by return date (B2)", () => {
  it("day 20 after travel is within, day 21 is after", () => {
    expect(returnWindowFor("2026-12-10", "2026-12-30")).toBe("WITHIN_20");
    expect(returnWindowFor("2026-12-10", "2026-12-31")).toBe("AFTER_20");
    expect(lastWithinWindowDate("2026-12-10")).toBe("2026-12-30");
    expect(returnWindowFor("2026-12-10", "")).toBeNull();
  });

  it("uses the after-20-days rate only when Admin set one", () => {
    const both = { ratePerApplicant: 100, rateAfter20Days: 180 };
    expect(returnTicketRate(both, "2026-12-10", "2026-12-30")).toBe(100);
    expect(returnTicketRate(both, "2026-12-10", "2026-12-31")).toBe(180);
    expect(returnTicketRate(both, "2026-12-10", undefined)).toBe(100);
    expect(returnTicketRate({ ratePerApplicant: 100, rateAfter20Days: null }, "2026-12-10", "2027-03-01")).toBe(100);
  });

  it("the vendor rate for the same window wins over a rate for any return date", () => {
    const row = (returnWindow: string | null, cost: number) => ({ airlineId: null, processingType: null, returnWindow, cost });
    const rows = [row(null, 50), row("WITHIN_20", 40), row("AFTER_20", 90)];
    expect(pickVendorRate(rows, { processingType: null, returnWindow: "WITHIN_20" })?.cost).toBe(40);
    expect(pickVendorRate(rows, { processingType: null, returnWindow: "AFTER_20" })?.cost).toBe(90);
    expect(pickVendorRate(rows, { processingType: null, returnWindow: null })?.cost).toBe(50);
    expect(pickVendorRate([row("WITHIN_20", 40)], { processingType: null, returnWindow: "AFTER_20" })).toBeNull();
  });
});
