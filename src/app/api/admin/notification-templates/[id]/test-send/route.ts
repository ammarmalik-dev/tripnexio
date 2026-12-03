import type { NextRequest } from "next/server";
import { testSendNotificationTemplateSchema } from "@/lib/validation/notification-template-schema";
import { jsonError, jsonSuccess } from "@/lib/api/respond";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/require-permission";
import { sendNotificationEmail } from "@/lib/notifications/send-notification-email";
import { sendNotificationWhatsApp } from "@/lib/notifications/send-notification-whatsapp";
import { sendNotificationSms } from "@/lib/notifications/send-notification-sms";
import { sampleVariablesFor } from "@/lib/notifications/sample-values";
import { toWhatsAppId } from "@/lib/whatsapp/phone";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The senders never throw: what really happened is their audit row, so Admin sees a refused or skipped test as such. */
async function testOutcome(templateId: string) {
  const last = await db.auditTrail.findFirst({
    where: { entityType: "NotificationTemplate", entityId: templateId, action: { in: ["EMAIL_SENT", "EMAIL_SKIPPED", "EMAIL_FAILED", "WHATSAPP_SENT", "WHATSAPP_SKIPPED", "WHATSAPP_FAILED"] } },
    orderBy: { timestamp: "desc" },
    select: { action: true, note: true },
  });
  if (last?.action.endsWith("_SENT")) return jsonSuccess({ sent: true });
  return jsonError(409, `The test was not sent. ${last?.note ?? ""}`.trim());
}

/**
 * Lets an admin verify a saved EMAIL or WHATSAPP template actually sends —
 * fills in the event's documented sample variables (NOTIFICATION_EVENT_CATALOG)
 * rather than real customer data. EMAIL sends via whichever provider
 * getEmailSender() currently selects (ConsoleEmailSender until real Resend
 * keys are set); WHATSAPP sends via getWhatsAppGateway(): the approved
 * template, or the text itself when that number wrote to us in the last 24
 * hours; otherwise the reason it wasn't sent is returned. Tests the
 * persisted template, not unsaved form edits — save first.
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const auth = await requirePermission("masters.manage");
  if (auth.error) return auth.error;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body.");
  }

  const parsed = testSendNotificationTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Please check the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const template = await db.notificationTemplate.findUnique({ where: { id } });
  if (!template) return jsonError(404, "Notification template not found.");
  if (!template.active) {
    return jsonError(409, "Enable this template before sending a test.");
  }

  // Client 3 Dec — every placeholder of the text, the approved text and the button gets a sample value.
  const sampleVariables = sampleVariablesFor(
    template.event,
    [template.subject, template.heading, template.body, template.metaTemplateBody].filter(Boolean).join("\n"),
    template.ctaLink
  );

  if (template.channel === "EMAIL") {
    if (!EMAIL_RE.test(parsed.data.to)) {
      return jsonError(400, "Enter a valid email address.", { to: ["Enter a valid email address."] });
    }
    await sendNotificationEmail({
      event: template.event,
      to: parsed.data.to,
      variables: sampleVariables,
      auditTarget: { entityType: "NotificationTemplate", entityId: template.id },
    });
    return testOutcome(template.id);
  }

  if (template.channel === "WHATSAPP") {
    await sendNotificationWhatsApp({
      event: template.event,
      to: toWhatsAppId(parsed.data.to),
      variables: sampleVariables,
      auditTarget: { entityType: "NotificationTemplate", entityId: template.id },
    });
    return testOutcome(template.id);
  }

  // SMS — no Meta-approval concept (that's WhatsApp-specific); sends via
  // whichever provider getSmsSender() currently selects (ConsoleSmsSender
  // until a real gateway is chosen and wired — see that module's own doc
  // comment).
  await sendNotificationSms({
    event: template.event,
    to: toWhatsAppId(parsed.data.to),
    variables: sampleVariables,
    auditTarget: { entityType: "NotificationTemplate", entityId: template.id },
  });
  return jsonSuccess({ sent: true });
}
