import { describe, expect, it } from "vitest";
import { metaBodyParameters, metaButtonSuffix } from "../src/lib/notifications/send-notification-whatsapp";

describe("Meta template message values", () => {
  it("gives one value per variable in first-use order, never blank and never with a line break", () => {
    const body = "Hi {{customerName}}, we need:\n{{documentName}}\nBooking {{bookingId}} ({{customerName}})";
    expect(metaBodyParameters(body, { customerName: "Asha", documentName: "Passport\nPhoto  page\n", bookingId: "" })).toEqual(["Asha", "Passport, Photo page", "-"]);
  });

  it("always fills the button a template has: its link, else Track Status", () => {
    const template = { body: "Payment pending", ctaLabel: null, ctaLink: null };
    expect(metaButtonSuffix("PAYMENT_REMINDER", { paymentLink: "https://tripnexio.com/pay/abc" }, template)).toBe("pay/abc");
    expect(metaButtonSuffix("PAYMENT_REMINDER", { bookingId: "11226RT001" }, template)).toBe("track?ref=11226RT001");
    expect(metaButtonSuffix("NV_CANCELLED", { booking_id: "X1" }, { body: "Cancelled", ctaLabel: "View Booking", ctaLink: "track_status_url" })).toBe("track?ref=X1");
  });

  it("sends no button when the link is in the text or the event has none", () => {
    expect(metaButtonSuffix("OTB_UPSELL", { applyLink: "https://tripnexio.com/services/otb" }, { body: "Apply: {{applyLink}}" })).toBeUndefined();
    expect(metaButtonSuffix("PAYMENT_RECEIVED", {}, { body: "Thanks" })).toBeUndefined();
  });
});
