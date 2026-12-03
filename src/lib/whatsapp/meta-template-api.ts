import { isPlaceholder } from "../env-placeholder";
import { siteConfig } from "../site-config";
import type { MetaTemplateDraft } from "./meta-template";

const GRAPH = "https://graph.facebook.com/v21.0";
/** TripNexio's WhatsApp Business Account (an id, not a secret); WHATSAPP_BUSINESS_ACCOUNT_ID overrides it. */
const DEFAULT_WABA_ID = "27938959075768891";

export function isMetaTemplateApiConfigured(): boolean {
  return !isPlaceholder(process.env.WHATSAPP_ACCESS_TOKEN);
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${GRAPH}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await response.json()) as T & { error?: { message?: string; error_user_title?: string; error_user_msg?: string } };
  if (!response.ok || data.error) {
    throw new Error(data.error?.error_user_msg || data.error?.error_user_title || data.error?.message || `Meta answered ${response.status}`);
  }
  return data;
}

const account = () => (isPlaceholder(process.env.WHATSAPP_BUSINESS_ACCOUNT_ID) ? DEFAULT_WABA_ID : process.env.WHATSAPP_BUSINESS_ACCOUNT_ID!);

export interface MetaTemplateStatus {
  name: string;
  status: string;
  reason: string | null;
}

/** Every template of the account (paged). */
export async function listMetaTemplates(): Promise<MetaTemplateStatus[]> {
  const all: MetaTemplateStatus[] = [];
  let after = "";
  for (let page = 0; page < 20; page += 1) {
    const data = await call<{ data: { name: string; status: string; rejected_reason?: string }[]; paging?: { cursors?: { after?: string }; next?: string } }>(
      `${account()}/message_templates?fields=name,status,rejected_reason&limit=200${after ? `&after=${encodeURIComponent(after)}` : ""}`
    );
    all.push(...data.data.map((row) => ({ name: row.name, status: row.status, reason: row.rejected_reason && row.rejected_reason !== "NONE" ? row.rejected_reason : null })));
    after = data.paging?.next ? (data.paging.cursors?.after ?? "") : "";
    if (!after) break;
  }
  return all;
}

/** Sends one template to Meta's review; returns the status Meta gave it (usually PENDING). */
export async function createMetaTemplate(name: string, draft: MetaTemplateDraft): Promise<string> {
  const site = siteConfig.url.replace(/\/$/, "");
  const result = await call<{ status?: string }>(`${account()}/message_templates`, {
    name,
    language: "en",
    category: draft.category,
    allow_category_change: true,
    components: [
      { type: "BODY", text: draft.text, ...(draft.samples.length ? { example: { body_text: [draft.samples] } } : {}) },
      ...(draft.button ? [{ type: "BUTTONS", buttons: [{ type: "URL", text: draft.button.label, url: `${site}/{{1}}`, example: [`${site}/track`] }] }] : []),
    ],
  });
  return result.status ?? "PENDING";
}
