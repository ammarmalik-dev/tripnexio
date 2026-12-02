import { describe, expect, it } from "vitest";
import { quotationStatus } from "../src/lib/quotations/status";

const now = new Date("2026-12-02T10:00:00Z");
const base = { isSelected: false, isExpired: false, isDraft: false, validityExpiresAt: "2026-12-03T10:00:00Z", paid: false };

describe("Quotation status (client decision 2 Dec, R1)", () => {
  it("Sent → Unpaid once accepted → Selected once paid", () => {
    expect(quotationStatus(base, now)).toBe("SENT");
    expect(quotationStatus({ ...base, isSelected: true }, now)).toBe("UNPAID");
    expect(quotationStatus({ ...base, isSelected: true, paid: true }, now)).toBe("SELECTED");
  });

  it("Expired by flag or by time, a paid lead's other quotations included; a draft is never Sent", () => {
    expect(quotationStatus({ ...base, isExpired: true, paid: true }, now)).toBe("EXPIRED");
    expect(quotationStatus({ ...base, validityExpiresAt: "2026-12-01T10:00:00Z" }, now)).toBe("EXPIRED");
    expect(quotationStatus({ ...base, isDraft: true, validityExpiresAt: "2026-12-01T10:00:00Z" }, now)).toBe("DRAFT");
    expect(quotationStatus({ ...base, validityExpiresAt: null }, now)).toBe("SENT");
  });
});
