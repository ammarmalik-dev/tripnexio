import { describe, expect, it } from "vitest";
import { buildMetaTemplate, buttonKeyOf, metaApprovalOf, nextMetaName } from "../src/lib/whatsapp/meta-template";
import { reminderCommand } from "../src/lib/whatsapp-bot/stop-reminders";
import { isReminderEvent } from "../src/lib/notifications/reminder-events";
import { sampleVariablesFor } from "../src/lib/notifications/sample-values";
import { renderEmailLayout } from "../src/lib/email/layout";
import templates from "../src/lib/service-status/template-catalog.json";
import { RETIRED_STATUS_TEMPLATE_EVENTS } from "../src/lib/service-status/catalog";

type Row = { event: string; channel: string; body: string; ctaLabel: string | null; ctaLink: string | null };
const whatsapp = (templates as Row[]).filter((row) => row.channel === "WHATSAPP" && !(RETIRED_STATUS_TEMPLATE_EVENTS as readonly string[]).includes(row.event));

describe("WhatsApp templates for Meta (client 3 Dec)", () => {
  it("every status template can be sent to Meta, with name, booking ID, service and a button", () => {
    for (const row of whatsapp) {
      const built = buildMetaTemplate(row);
      expect("problem" in built ? `${row.event}: ${built.problem}` : "").toBe("");
      if ("problem" in built) continue;
      expect(built.draft.button, row.event).not.toBeNull();
      expect(built.draft.button!.label.length, row.event).toBeLessThanOrEqual(20);
      expect(row.body, row.event).toContain("{{customer_name}}");
      expect(/\{\{(booking_id|application_id|lead_id)\}\}/.test(row.body), row.event).toBe(true);
      expect(built.draft.samples.every((value) => value.trim() && !/\n/.test(value)), row.event).toBe(true);
    }
  });

  it("numbers the placeholders and refuses what Meta refuses", () => {
    const source = { event: "X", body: "Hi {{a}}, booking {{b}} is ready.", ctaLabel: "Track", ctaLink: "track_status_url" };
    expect(buildMetaTemplate(source)).toMatchObject({ draft: { text: "Hi {{1}}, booking {{2}} is ready.", variables: ["a", "b"], button: { label: "Track", variable: "track_status_url" } } });
    expect(buildMetaTemplate({ ...source, body: "Hi {{a}} and {{a}} again" })).toHaveProperty("problem");
    expect(buildMetaTemplate({ ...source, body: "Reason: {{a}}." })).toHaveProperty("problem");
  });

  it("gives a new version name and keeps the approved text until the new one is approved", () => {
    expect(nextMetaName("NV_CANCELLED", new Set(["nv_cancelled_wa", "nv_cancelled_v2"]))).toBe("nv_cancelled_v3");
    const row = { event: "X", body: "new", ctaLabel: "Track", ctaLink: "track_status_url" };
    const none = { metaTemplateName: null, metaTemplateBody: null, metaTemplateButton: null, metaPendingName: null, metaPendingBody: null, metaPendingButton: null, metaPendingStatus: null };
    const button = buttonKeyOf(row);
    expect(metaApprovalOf({ ...row, ...none })).toBe("NOT_SUBMITTED");
    expect(metaApprovalOf({ ...row, ...none, metaTemplateName: "x_v2", metaTemplateBody: "new", metaTemplateButton: button })).toBe("APPROVED");
    expect(metaApprovalOf({ ...row, ...none, metaTemplateName: "x_v2", metaTemplateBody: "old", metaTemplateButton: button })).toBe("CHANGED");
    const pending = { ...none, metaPendingName: "x_v3", metaPendingBody: "new", metaPendingButton: button };
    expect(metaApprovalOf({ ...row, ...pending, metaPendingStatus: "PENDING" })).toBe("PENDING");
    expect(metaApprovalOf({ ...row, ...pending, metaPendingStatus: "REJECTED" })).toBe("REJECTED");
    expect(metaApprovalOf({ ...row, ...pending, metaPendingStatus: "REJECTED", body: "reworded" })).toBe("NOT_SUBMITTED");
  });

  it("test messages fill every placeholder", () => {
    const values = sampleVariablesFor("NV_CANCELLED", "{{customer_name}} {{booking_id}} {{cancelled_passenger_names}}", "track_status_url");
    expect(values).toMatchObject({ customer_name: "Rahul Sharma", booking_id: "11226VI001", track_status_url: "https://tripnexio.com/track" });
  });
});

describe("Stop reminders (client 3 Dec)", () => {
  it("reads STOP / START, not a sentence with the word in it", () => {
    expect(["STOP", "stop.", "Unsubscribe", "stop reminders", "opt out"].map(reminderCommand)).toEqual(Array(5).fill("STOP"));
    expect(reminderCommand("Start")).toBe("START");
    expect(reminderCommand("please don't stop my visa")).toBeNull();
  });

  it("stops reminders and offers only, never a booking update", () => {
    expect(["PAYMENT_REMINDER", "SF_04", "OTB_UPSELL", "ABANDONED_QUOTE_COUPON"].every(isReminderEvent)).toBe(true);
    expect(["PAYMENT_LINK_READY", "NV_VISA_APPROVED", "DOCUMENTS_REQUIRED"].some(isReminderEvent)).toBe(false);
  });

  it("puts a small Stop reminders button in the email only when there is a link", () => {
    const base = {
      bodyHtml: "Hi",
      footerText: "",
      siteUrl: "https://tripnexio.com",
      companyName: "TripNexio",
      tagline: "",
      phone: "1",
      supportEmail: "a@b.c",
      whatsappHref: "",
      socials: { instagram: "", facebook: "", linkedin: "", x: "", threads: "" },
    };
    const url = "https://tripnexio.com/follow-ups/stop/abc";
    expect(renderEmailLayout({ ...base, stopRemindersUrl: url })).toContain(`<a href="${url}"`);
    expect(renderEmailLayout(base)).not.toContain("Stop reminders");
  });
});
