import { db } from "../db";
import { isReminderEvent } from "./reminder-events";
import { EVENT_CTA, ctaFor, ctaUrlSuffix, withoutLinkPlaceholder } from "./cta";
import { writeAudit } from "../audit/log";
import { getWhatsAppGateway } from "../whatsapp/get-gateway";
import { dropEmptyPlaceholderLines, renderTemplate, tidyRenderedText, withRequiredLines } from "./render-template";
import { withOneRetry } from "./retry";

/** Meta lets a business send free-text messages for 24 hours after the customer's last message. */
const SESSION_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface NotificationAuditTarget {
  entityType: string;
  entityId: string;
}

export interface SendNotificationWhatsAppInput {
  /** A NOTIFICATION_EVENTS constant at every real trigger site — kept as `string` for the same reason as the email dispatcher (an Admin "Send Test" action needs to pass an arbitrary saved template's own event value). */
  event: string;
  /** The customer's WhatsApp id (digits, country code, no `+`) — see src/lib/whatsapp/phone.ts. Null/undefined is a normal case (no mobile on file), not an error. */
  to: string | null | undefined;
  variables: Record<string, string>;
  auditTarget: NotificationAuditTarget;
}

/** Extracts `{{var}}` names from a template body, in the order they first appear — WhatsApp Message Templates take POSITIONAL {{1}}, {{2}}… parameters, so our named-placeholder body has to be flattened into an ordered array to match. */
function extractOrderedVariableNames(body: string): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const match of body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      ordered.push(name);
    }
  }
  return ordered;
}

/** The Meta template's body values in order. Meta rejects an empty value ("-" instead) and any line break or run of spaces in one. */
export function metaBodyParameters(body: string, variables: Record<string, string>): string[] {
  return extractOrderedVariableNames(body).map(
    (name) =>
      (variables[name] ?? "")
        .trim()
        .replace(/\s*[\r\n]+\s*/g, ", ")
        .replace(/\s{2,}/g, " ") || "-"
  );
}

/** The dynamic part of the Meta template's URL button, undefined when the template has none (its link is in the text). */
export function metaButtonSuffix(event: string, variables: Record<string, string>, template: { body: string; ctaLabel?: string | null; ctaLink?: string | null }): string | undefined {
  const buttonVariable = template.ctaLabel?.trim() && template.ctaLink?.trim() ? template.ctaLink.trim() : EVENT_CTA[event]?.variable;
  if (!buttonVariable || extractOrderedVariableNames(template.body).includes(buttonVariable)) return undefined;
  const cta = ctaFor(event, variables, template);
  const suffix = cta ? ctaUrlSuffix(cta.url) : null;
  if (suffix) return suffix;
  const reference = (variables.booking_id ?? variables.bookingId ?? variables.leadReference ?? "").trim();
  return `track${reference ? `?ref=${encodeURIComponent(reference)}` : ""}`;
}

/**
 * WhatsApp counterpart to sendNotificationEmail() — same never-throws,
 * always-audits contract. The key difference: outside an active 24h
 * customer session, WhatsApp Cloud API requires a Meta-APPROVED Message
 * Template (not our own free-text body) — so this looks up
 * `metaTemplateName`/`metaTemplateLanguage` on the NotificationTemplate row
 * and skips (audited, not silently dropped) when they're not yet
 * configured. See the model's schema comment and
 * docs/deployment/WHATSAPP_SETUP.md.
 */
export async function sendNotificationWhatsApp(input: SendNotificationWhatsAppInput): Promise<void> {
  const { event, to, auditTarget } = input;
  // Client 3 Dec — on WhatsApp a reminder is stopped by replying STOP (in its text), not with a link.
  const variables: Record<string, string> = { ...input.variables, unsubscribeLink: "" };

  if (!to) {
    await writeAudit(db, {
      entityType: auditTarget.entityType,
      entityId: auditTarget.entityId,
      action: "WHATSAPP_SKIPPED",
      note: `${event}: customer has no mobile number on file`,
    });
    return;
  }

  try {
    const template = await db.notificationTemplate.findUnique({
      where: { event_channel: { event, channel: "WHATSAPP" } },
    });
    if (!template || !template.active) {
      await writeAudit(db, {
        entityType: auditTarget.entityType,
        entityId: auditTarget.entityId,
        action: "WHATSAPP_SKIPPED",
        note: `${event}: no active WHATSAPP template configured`,
      });
      return;
    }
    // Client feedback 2026-10-07 — inside the customer's 24h session window
    // (they messaged us on WhatsApp in the last 24 hours) Meta allows a normal
    // free-text message, so send the template body as text even when no
    // Meta-approved template is set up yet. Outside the window a template is
    // required (below).
    const conversation = await db.whatsAppConversation.findUnique({ where: { waId: to }, select: { lastInboundAt: true, remindersStoppedAt: true } });
    if (conversation?.remindersStoppedAt && isReminderEvent(event)) {
      await writeAudit(db, {
        entityType: auditTarget.entityType,
        entityId: auditTarget.entityId,
        action: "WHATSAPP_SKIPPED",
        note: `${event}: the customer wrote STOP on WhatsApp`,
      });
      return;
    }
    // Client 2026-10-14 — the event's link (Pay Now, Download…) goes as a tappable button, not a bare URL.
    const cta = ctaFor(event, variables, template);
    if (conversation?.lastInboundAt && conversation.lastInboundAt.getTime() > Date.now() - SESSION_WINDOW_MS) {
      const body = cta ? withoutLinkPlaceholder(template.body, cta.variable) : template.body;
      const text = tidyRenderedText(renderTemplate(dropEmptyPlaceholderLines(withRequiredLines(body, variables), variables), variables, { escape: false }))
        .replace(/<[^>]+>/g, "")
        .trim();
      const gateway = getWhatsAppGateway();
      const result = cta
        ? await withOneRetry(() => gateway.sendCtaUrl(to, { bodyText: text, buttonText: cta.label, url: cta.url }))
        : await withOneRetry(() => gateway.sendSessionText(to, text));
      await writeAudit(db, {
        entityType: auditTarget.entityType,
        entityId: auditTarget.entityId,
        action: "WHATSAPP_SENT",
        note: `${event} sent to ${to} via ${gateway.providerName} (24h session message)${result.id ? ` (id ${result.id})` : ""}`,
      });
      return;
    }

    if (!template.metaTemplateName || !template.metaTemplateName.trim()) {
      await writeAudit(db, {
        entityType: auditTarget.entityType,
        entityId: auditTarget.entityId,
        action: "WHATSAPP_SKIPPED",
        note: `${event}: template has no Meta-approved template name yet — register it in Meta Business Manager and set it in the Admin template editor`,
      });
      return;
    }

    // Client 3 Dec — the values follow the text and button Meta approved, also after the text was edited in Admin.
    const [approvedLabel = "", approvedLink = ""] = (template.metaTemplateButton ?? "").split("|");
    const approved = template.metaTemplateBody === null ? template : { body: template.metaTemplateBody, ctaLabel: approvedLabel, ctaLink: approvedLink };
    const bodyParameters = metaBodyParameters(approved.body, variables);

    const gateway = getWhatsAppGateway();
    // A body without the link placeholder means the Meta template carries the link as its
    // URL button (https://tripnexio.com/{{1}}) — send the dynamic part for it.
    // Client 2026-10-23 audit — a template whose button link is blank (e.g. nothing to pay yet) still needs a value for
    // Meta's URL button: Track Status with the reference filled in.
    const buttonUrlSuffix = template.metaTemplateBody !== null && !approvedLabel ? undefined : metaButtonSuffix(event, variables, approved);
    const templateName = template.metaTemplateName;
    const result = await withOneRetry(() =>
      gateway.sendTemplateMessage(to, {
        templateName,
        languageCode: template.metaTemplateLanguage?.trim() || "en",
        bodyParameters,
        buttonUrlSuffix,
      })
    );

    await writeAudit(db, {
      entityType: auditTarget.entityType,
      entityId: auditTarget.entityId,
      action: "WHATSAPP_SENT",
      note: `${event} sent to ${to} via ${gateway.providerName} (template ${template.metaTemplateName})${result.id ? ` (id ${result.id})` : ""}`,
    });
  } catch (error) {
    await writeAudit(db, {
      entityType: auditTarget.entityType,
      entityId: auditTarget.entityId,
      action: "WHATSAPP_FAILED",
      note: `${event} to ${to} failed: ${error instanceof Error ? error.message : "unknown error"}`,
    });
  }
}
