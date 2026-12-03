import type { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/api/respond";
import { requirePermission } from "@/lib/auth/require-permission";
import { db } from "@/lib/db";
import { describeError } from "@/lib/api/describe-error";
import { metaApprovalOf } from "@/lib/whatsapp/meta-template";
import { isMetaTemplateApiConfigured } from "@/lib/whatsapp/meta-template-api";
import { submitToMeta, syncMetaApprovals } from "@/lib/whatsapp/meta-approval";

/** Where every active WhatsApp template stands with Meta; reads Meta's latest decisions first. */
export async function GET() {
  const auth = await requirePermission("masters.manage");
  if (auth.error) return auth.error;
  let syncError: string | null = null;
  try {
    await syncMetaApprovals(auth.session);
  } catch (error) {
    console.error("[meta-templates] sync", describeError(error));
    syncError = "Couldn't read the latest status from Meta.";
  }
  try {
    const templates = await db.notificationTemplate.findMany({ where: { channel: "WHATSAPP", active: true }, orderBy: { event: "asc" } });
    return jsonSuccess({
      configured: isMetaTemplateApiConfigured(),
      syncError,
      templates: templates.map((template) => ({
        id: template.id,
        event: template.event,
        approval: metaApprovalOf(template),
        metaName: template.metaPendingName ?? template.metaTemplateName,
        reason: template.metaPendingReason,
      })),
    });
  } catch (error) {
    console.error("[meta-templates] list", describeError(error));
    return jsonError(500, "Couldn't load the WhatsApp approval status.");
  }
}

const submitSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(10) });

/** Sends up to 10 templates to Meta's review (the screen calls it batch by batch). */
export async function POST(request: NextRequest) {
  const auth = await requirePermission("masters.manage");
  if (auth.error) return auth.error;
  if (!isMetaTemplateApiConfigured()) return jsonError(409, "WhatsApp isn't connected on this server.");
  const parsed = submitSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Choose the templates to send.");
  try {
    return jsonSuccess(await submitToMeta(parsed.data.ids, auth.session));
  } catch (error) {
    console.error("[meta-templates] submit", describeError(error));
    return jsonError(502, "Meta couldn't be reached. Please try again.");
  }
}
