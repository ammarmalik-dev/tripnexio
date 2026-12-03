import { EVENT_CTA } from "../notifications/cta";
import { sampleValue } from "../notifications/sample-values";

/**
 * Client 3 Dec — turns a WhatsApp template of Admin → Notification Templates into what Meta's review needs: numbered
 * variables in first-use order, sample values and the URL button. Pure (unit-tested).
 */
export interface MetaTemplateSource {
  event: string;
  body: string;
  ctaLabel: string | null;
  ctaLink: string | null;
}

/** "label|linkVariable" of the template's button, or "" without one. */
export function buttonKeyOf(template: MetaTemplateSource): string {
  const own = template.ctaLabel?.trim() && template.ctaLink?.trim() ? { label: template.ctaLabel.trim(), variable: template.ctaLink.trim() } : EVENT_CTA[template.event];
  if (!own || new RegExp(`\\{\\{\\s*${own.variable}\\s*\\}\\}`).test(template.body)) return "";
  return `${own.label}|${own.variable}`;
}

export function metaCategoryFor(event: string): "MARKETING" | "UTILITY" {
  return event.endsWith("_UPSELL") || event.includes("COUPON") || event === "LEAD_FOLLOWUP" ? "MARKETING" : "UTILITY";
}

export interface MetaTemplateDraft {
  text: string;
  variables: string[];
  samples: string[];
  button: { label: string; variable: string } | null;
  category: "MARKETING" | "UTILITY";
}

/** The draft, or the reason Meta would refuse this text (shown to Admin before anything is sent). */
export function buildMetaTemplate(template: MetaTemplateSource): { draft: MetaTemplateDraft } | { problem: string } {
  const source = template.body.replace(/\r/g, "").trim();
  const variables = [...source.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]);
  const repeated = variables.find((name, index) => variables.indexOf(name) !== index);
  if (repeated) return { problem: `{{${repeated}}} is used twice. Use each placeholder once.` };
  if (/^\W*\{\{/.test(source) || /\}\}\W*$/.test(source)) return { problem: "The text can't start or end with a placeholder. Add a few words, e.g. Team TripNexio at the end." };
  let index = 0;
  const text = source.replace(/\{\{\s*\w+\s*\}\}/g, () => `{{${(index += 1)}}}`);
  if (text.length > 1024) return { problem: "The text is longer than 1,024 characters." };
  const [label, variable] = buttonKeyOf(template).split("|");
  if (label && label.length > 25) return { problem: "The button text is longer than 25 characters." };
  return {
    draft: {
      text,
      variables,
      samples: variables.map((name) => sampleValue(template.event, name)),
      button: label ? { label, variable } : null,
      category: metaCategoryFor(template.event),
    },
  };
}

/** "nv_cancelled_v2": lower case letters, digits and underscores, the first version number not used at Meta yet. */
export function nextMetaName(event: string, taken: ReadonlySet<string>): string {
  const base = event.toLowerCase().replace(/[^a-z0-9_]+/g, "_");
  let version = 2;
  while (taken.has(`${base}_v${version}`)) version += 1;
  return `${base}_v${version}`;
}

export type MetaApproval = "APPROVED" | "PENDING" | "REJECTED" | "CHANGED" | "NOT_SUBMITTED";

/** Where a WhatsApp template stands with Meta. CHANGED = an older text is approved and still used until this one is. */
export function metaApprovalOf(
  template: MetaTemplateSource & {
    metaTemplateName: string | null;
    metaTemplateBody: string | null;
    metaTemplateButton: string | null;
    metaPendingName: string | null;
    metaPendingBody: string | null;
    metaPendingButton: string | null;
    metaPendingStatus: string | null;
  }
): MetaApproval {
  const button = buttonKeyOf(template);
  if (template.metaPendingName && template.metaPendingBody === template.body && (template.metaPendingButton ?? "") === button) {
    return template.metaPendingStatus === "REJECTED" ? "REJECTED" : "PENDING";
  }
  if (!template.metaTemplateName?.trim()) return "NOT_SUBMITTED";
  if (template.metaTemplateBody === null) return "APPROVED";
  return template.metaTemplateBody === template.body && (template.metaTemplateButton ?? "") === button ? "APPROVED" : "CHANGED";
}
