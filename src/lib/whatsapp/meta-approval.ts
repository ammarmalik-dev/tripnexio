import { db } from "../db";
import { writeAudit } from "../audit/log";
import { buildMetaTemplate, buttonKeyOf, metaApprovalOf, nextMetaName } from "./meta-template";
import { createMetaTemplate, isMetaTemplateApiConfigured, listMetaTemplates } from "./meta-template-api";

/**
 * Reads Meta's decisions on the submitted templates: an approved one is put to use (name, text and button), a rejected
 * one keeps Meta's reason. Nothing at Meta is changed.
 */
export async function syncMetaApprovals(actor: { id: string; name: string } | null): Promise<{ approved: number; rejected: number }> {
  const summary = { approved: 0, rejected: 0 };
  if (!isMetaTemplateApiConfigured()) return summary;
  const waiting = await db.notificationTemplate.findMany({ where: { channel: "WHATSAPP", metaPendingName: { not: null } } });
  if (waiting.length === 0) return summary;
  const atMeta = new Map((await listMetaTemplates()).map((row) => [row.name, row]));
  for (const template of waiting) {
    const row = atMeta.get(template.metaPendingName!);
    if (!row || (row.status === template.metaPendingStatus && row.status !== "APPROVED")) continue;
    await db.$transaction(async (tx) => {
      // Only while it still waits under this name (two syncs may run at once).
      const moved = await tx.notificationTemplate.updateMany({
        where: { id: template.id, metaPendingName: template.metaPendingName },
        data:
          row.status === "APPROVED"
            ? {
                metaTemplateName: template.metaPendingName,
                metaTemplateLanguage: "en",
                metaTemplateBody: template.metaPendingBody,
                metaTemplateButton: template.metaPendingButton,
                metaPendingName: null,
                metaPendingBody: null,
                metaPendingButton: null,
                metaPendingStatus: null,
                metaPendingReason: null,
              }
            : { metaPendingStatus: row.status, metaPendingReason: row.reason },
      });
      if (moved.count === 0) return;
      await writeAudit(tx, {
        entityType: "NotificationTemplate",
        entityId: template.id,
        action: "META_STATUS",
        byUserId: actor?.id,
        note: `WhatsApp template "${template.event}" (${row.name}): Meta ${row.status}${row.reason ? ` (${row.reason})` : ""}${actor ? ` (by ${actor.name})` : ""}`,
      });
      if (row.status === "APPROVED") summary.approved += 1;
      if (row.status === "REJECTED") summary.rejected += 1;
    });
  }
  return summary;
}

export interface SubmitResult {
  id: string;
  event: string;
  ok: boolean;
  message: string;
}

/** Sends the given WhatsApp templates to Meta's review, each as a new version; approved or waiting ones are skipped. */
export async function submitToMeta(ids: string[], actor: { id: string; name: string }): Promise<SubmitResult[]> {
  const templates = await db.notificationTemplate.findMany({ where: { id: { in: ids }, channel: "WHATSAPP", active: true } });
  const taken = new Set((await listMetaTemplates()).map((row) => row.name));
  const results: SubmitResult[] = [];
  for (const template of templates) {
    const approval = metaApprovalOf(template);
    if (approval === "APPROVED" || approval === "PENDING") {
      results.push({ id: template.id, event: template.event, ok: true, message: "Already with Meta" });
      continue;
    }
    const built = buildMetaTemplate(template);
    if ("problem" in built) {
      results.push({ id: template.id, event: template.event, ok: false, message: built.problem });
      continue;
    }
    const name = nextMetaName(template.event, taken);
    try {
      const status = await createMetaTemplate(name, built.draft);
      taken.add(name);
      await db.$transaction(async (tx) => {
        await tx.notificationTemplate.update({
          where: { id: template.id },
          data: {
            metaPendingName: name,
            metaPendingBody: template.body,
            metaPendingButton: buttonKeyOf(template),
            metaPendingStatus: status === "APPROVED" ? "PENDING" : status,
            metaPendingReason: null,
          },
        });
        await writeAudit(tx, {
          entityType: "NotificationTemplate",
          entityId: template.id,
          action: "META_SUBMIT",
          byUserId: actor.id,
          note: `WhatsApp template "${template.event}" sent to Meta for approval as ${name} (by ${actor.name})`,
        });
      });
      results.push({ id: template.id, event: template.event, ok: true, message: `Sent as ${name}` });
    } catch (error) {
      results.push({ id: template.id, event: template.event, ok: false, message: error instanceof Error ? error.message : "Meta refused it" });
    }
  }
  return results;
}
