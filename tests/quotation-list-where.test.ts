import { describe, expect, it } from "vitest";
import { leadStatusLabel } from "../src/lib/crm/labels";
import { quotationListWhere } from "../src/lib/quotations/list-where";
import { quotationListQuerySchema } from "../src/lib/validation/quotation-query-schema";

const staff = { id: "staff-1", permissions: ["quotations.view"], allowedServiceTypes: [] } as unknown as Parameters<typeof quotationListWhere>[0];

describe("Quotations list and export filter", () => {
  it("shows only quoted services, and a staff member only their own and unassigned leads", () => {
    const where = JSON.stringify(quotationListWhere(staff, quotationListQuerySchema.parse({}), new Date()));
    expect(where).toContain('{"serviceType":{"in":["FLIGHT_SPECIAL_FARE","VISA_CHANGE","VISA_EXTENSION"]}}');
    expect(where).toContain('{"OR":[{"assignedStaffId":"staff-1"},{"assignedStaffId":null}]}');
  });

  it("a direct-payment lead waiting for its payment reads Payment Pending, a quoted one Quotation Accepted", () => {
    expect(leadStatusLabel("QUOTATION_ACCEPTED", "NEW_VISA")).toBe("Payment Pending");
    expect(leadStatusLabel("QUOTATION_ACCEPTED", "VISA_CHANGE")).toBe("Quotation Accepted");
    expect(leadStatusLabel("NEW", "OTB")).toBe("New");
  });
});
