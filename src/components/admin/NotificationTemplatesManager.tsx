"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Plus, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/forms/TextField";
import { Textarea } from "@/components/forms/Textarea";
import { FormField, fieldControlClass, fieldBorderClass } from "@/components/forms/FormField";
import { NOTIFICATION_CHANNEL_OPTIONS } from "@/lib/crm/labels";
import { getJson, postJson, patchJson, ApiError } from "@/lib/api/client";
import { toast } from "@/components/ui/Toaster";
import { cn } from "@/lib/cn";
import { ListPagination } from "@/components/crm/ListPagination";
import { useClientPagination } from "@/components/crm/usePagination";
import type { NotificationChannel } from "../../generated/prisma/enums";
import { NOTIFICATION_EVENT_CATALOG } from "@/lib/notifications/events";
import { TEMPLATE_GROUP_OPTIONS, isRetiredNotificationEvent, templateGroupFor, type TemplateGroup } from "@/lib/notifications/template-groups";
import { TEMPLATE_KIND_OPTIONS, templateKindFor, templateStageFor, type TemplateKind } from "@/lib/notifications/template-kinds";
import { MetaApprovalPanel } from "./MetaApprovalPanel";
import { AutomationSettingsPanel } from "./AutomationSettingsPanel";

interface TemplateData {
  id: string;
  event: string;
  channel: NotificationChannel;
  subject: string | null;
  body: string;
  active: boolean;
  metaTemplateName: string | null;
  metaTemplateLanguage: string | null;
  heading: string | null;
  ctaLabel: string | null;
  ctaLink: string | null;
}

type FetchState = "loading" | "success" | "error";

/** Client 2026-10-28 — templates listed per service (New Visa, Visa Change… then General / system), in this order. */
const GROUP_ORDER = new Map<TemplateGroup, number>(TEMPLATE_GROUP_OPTIONS.map((option, index) => [option.value, index]));
const groupLabel = (group: TemplateGroup) => TEMPLATE_GROUP_OPTIONS.find((option) => option.value === group)?.label ?? group;

function compareTemplates(a: TemplateData, b: TemplateData): number {
  const byGroup = (GROUP_ORDER.get(templateGroupFor(a.event)) ?? 99) - (GROUP_ORDER.get(templateGroupFor(b.event)) ?? 99);
  if (byGroup !== 0) return byGroup;
  return a.event.localeCompare(b.event, "en", { numeric: true }) || a.channel.localeCompare(b.channel);
}

/** The shared customer messages still sent by the app — retired legacy events are left out of the coverage table. */
const ACTIVE_EVENT_CATALOG = NOTIFICATION_EVENT_CATALOG.filter((entry) => !isRetiredNotificationEvent(entry.event));

interface FormState {
  event: string;
  channel: NotificationChannel | "";
  subject: string;
  body: string;
  metaTemplateName: string;
  metaTemplateLanguage: string;
  heading: string;
  ctaLabel: string;
  ctaLink: string;
}

const EMPTY_FORM: FormState = { event: "", channel: "", subject: "", body: "", metaTemplateName: "", metaTemplateLanguage: "", heading: "", ctaLabel: "", ctaLink: "" };

/** Client doc 2026-10-20 — the secure links a message button can open (filled in per booking). */
const CTA_LINK_OPTIONS = [
  { value: "", label: "No button" },
  { value: "secure_link", label: "Booking page (status / view booking)" },
  { value: "secure_upload_link", label: "Upload documents" },
  { value: "payment_link", label: "Payment" },
  { value: "quote_link", label: "Quotation" },
  { value: "visa_download_url", label: "Download visa" },
  { value: "ticket_download_link", label: "Download ticket" },
  { value: "secure_package_link", label: "Download package" },
  { value: "new_quote_link", label: "Request a new quotation" },
  { value: "support_link", label: "Contact support" },
  { value: "track_status_url", label: "Track status" },
  { value: "secure_refund_link", label: "Track refund / cancellation" },
  // The general messages' own links.
  { value: "paymentLink", label: "Payment (general messages)" },
  { value: "reviewLink", label: "Quotation (general messages)" },
  { value: "uploadLink", label: "Upload documents (general messages)" },
  { value: "downloadLink", label: "Download document (general messages)" },
  { value: "applyLink", label: "Apply page of the offered service" },
];

function toFormState(template: TemplateData): FormState {
  return {
    event: template.event,
    channel: template.channel,
    subject: template.subject ?? "",
    body: template.body,
    metaTemplateName: template.metaTemplateName ?? "",
    metaTemplateLanguage: template.metaTemplateLanguage ?? "",
    heading: template.heading ?? "",
    ctaLabel: template.ctaLabel ?? "",
    ctaLink: template.ctaLink ?? "",
  };
}

function buildPayload(form: FormState) {
  return {
    event: form.event.trim(),
    channel: form.channel || undefined,
    subject: form.channel === "EMAIL" && form.subject.trim() !== "" ? form.subject.trim() : undefined,
    body: form.body,
    metaTemplateName: form.channel === "WHATSAPP" ? form.metaTemplateName.trim() : "",
    metaTemplateLanguage: form.channel === "WHATSAPP" ? form.metaTemplateLanguage.trim() : "",
    heading: form.channel === "EMAIL" ? form.heading.trim() : "",
    ctaLabel: form.ctaLink ? form.ctaLabel.trim() : "",
    ctaLink: form.ctaLabel.trim() ? form.ctaLink : "",
  };
}

function TemplateFields({
  form,
  onChange,
  errors,
  disabled,
}: {
  form: FormState;
  onChange: (next: FormState) => void;
  errors: Record<string, string[] | undefined>;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Event"
          name="event"
          placeholder="e.g. LEAD_CREATED"
          value={form.event}
          onChange={(event) => onChange({ ...form, event: event.target.value })}
          error={errors.event?.[0]}
          disabled={disabled}
        />
        <FormField label="Channel" htmlFor="channel" error={errors.channel?.[0]}>
          <select
            id="channel"
            value={form.channel}
            disabled={disabled}
            onChange={(event) => onChange({ ...form, channel: event.target.value as NotificationChannel })}
            className={cn(fieldControlClass, fieldBorderClass(!!errors.channel))}
          >
            <option value="" disabled>
              Select a channel
            </option>
            {NOTIFICATION_CHANNEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      {form.channel === "EMAIL" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="Subject"
            name="subject"
            value={form.subject}
            onChange={(event) => onChange({ ...form, subject: event.target.value })}
            error={errors.subject?.[0]}
            disabled={disabled}
          />
          <TextField
            label="Email heading (optional)"
            name="heading"
            value={form.heading}
            onChange={(event) => onChange({ ...form, heading: event.target.value })}
            error={errors.heading?.[0]}
            disabled={disabled}
          />
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Button text"
          name="ctaLabel"
          placeholder="e.g. Upload Documents"
          value={form.ctaLabel}
          onChange={(event) => onChange({ ...form, ctaLabel: event.target.value })}
          error={errors.ctaLabel?.[0]}
          disabled={disabled}
        />
        <FormField label="Button opens" htmlFor={`ctaLink-${form.event}-${form.channel}`} error={errors.ctaLink?.[0]}>
          <select
            id={`ctaLink-${form.event}-${form.channel}`}
            value={form.ctaLink}
            disabled={disabled}
            onChange={(event) => onChange({ ...form, ctaLink: event.target.value })}
            className={cn(fieldControlClass, fieldBorderClass(!!errors.ctaLink))}
          >
            {form.ctaLink && !CTA_LINK_OPTIONS.some((option) => option.value === form.ctaLink) ? <option value={form.ctaLink}>{form.ctaLink}</option> : null}
            {CTA_LINK_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <Textarea
        label="Message Body"
        name="body"
        rows={5}
        hint="Use {{placeholder}} syntax for variables, e.g. {{customerName}}, {{referenceId}}."
        value={form.body}
        onChange={(event) => onChange({ ...form, body: event.target.value })}
        error={errors.body?.[0]}
        disabled={disabled}
      />
      {form.channel === "WHATSAPP" ? (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-dashed border-hairline p-4 sm:grid-cols-2">
          <TextField
            label="Meta Template Name"
            name="metaTemplateName"
            placeholder="e.g. lead_received_v1"
            hint="Filled in by itself once Meta approves the text (WhatsApp approval by Meta, above)."
            value={form.metaTemplateName}
            onChange={(event) => onChange({ ...form, metaTemplateName: event.target.value })}
            error={errors.metaTemplateName?.[0]}
            disabled={disabled}
          />
          <TextField
            label="Meta Template Language"
            name="metaTemplateLanguage"
            placeholder="e.g. en or en_US"
            value={form.metaTemplateLanguage}
            onChange={(event) => onChange({ ...form, metaTemplateLanguage: event.target.value })}
            error={errors.metaTemplateLanguage?.[0]}
            disabled={disabled}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Client doc 16 Nov (M4) — where each template is used (statuses + automations). */
interface UsageData {
  statuses: { event: string; serviceType: string; scope: string; name: string; stage: "BEFORE_PAYMENT" | "AFTER_PAYMENT" }[];
  automations: { key: string; label: string; description: string; events: string[] }[];
}
const EMPTY_USAGE: UsageData = { statuses: [], automations: [] };

function sentWhen(event: string, usage: UsageData): string | null {
  const automation = usage.automations.find((row) => row.events.includes(event));
  if (automation) return `${automation.label} — ${automation.description}`;
  const statuses = usage.statuses.filter((row) => row.event === event);
  if (statuses.length === 0) return null;
  const names = [...new Set(statuses.map((row) => `"${row.name}"`))];
  const stage = templateStageFor(event, usage);
  return `When the ${statuses[0].scope === "LEAD" ? "lead" : "booking"} moves to ${names.join(" / ")}${stage === "BEFORE_PAYMENT" ? " (before payment)" : stage === "AFTER_PAYMENT" ? " (after payment)" : ""}.`;
}

/** Client doc 16 Nov (M4) — how a Meta-approved WhatsApp template is changed. */
function MetaTemplateGuide() {
  return (
    <details className="rounded-xl border border-hairline bg-surface-1 px-5 py-4 text-sm text-ink-secondary">
      <summary className="cursor-pointer font-semibold text-ink-heading">How to edit a WhatsApp (Meta-approved) template</summary>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5">
        <li>Edit the WhatsApp text or button below and save. Use each {"{{placeholder}}"} once, and don&apos;t start or end the text with one.</li>
        <li>Under &quot;WhatsApp approval by Meta&quot; press &quot;Send to Meta&quot;. Nothing has to be created in Meta Business Manager.</li>
        <li>Meta usually decides within minutes to 24 hours. &quot;Check status&quot; reads its answer; an approved text is used from then on.</li>
        <li>While a new text waits, the last approved text keeps going out. Customers who wrote to us in the last 24 hours get the saved text at once.</li>
        <li>A rejected text shows Meta&apos;s reason: change the wording, save and send it again.</li>
        <li>Email templates are edited on this same page and need no approval: a saved change is used from the next email.</li>
      </ol>
    </details>
  );
}

function TemplateCard({ template, onSaved, usage = EMPTY_USAGE }: { template: TemplateData; onSaved: (template: TemplateData) => void; usage?: UsageData }) {
  const [form, setForm] = useState<FormState>(toFormState(template));
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [saving, setSaving] = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);
  const [testTarget, setTestTarget] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  const dirty = JSON.stringify(form) !== JSON.stringify(toFormState(template));
  const isWhatsApp = template.channel === "WHATSAPP";
  const whatsappNotApproved = isWhatsApp && !template.metaTemplateName?.trim();

  const handleSendTest = async () => {
    setSendingTest(true);
    try {
      await postJson(`/api/admin/notification-templates/${template.id}/test-send`, { to: testTarget.trim() });
      toast.success(
        isWhatsApp
          ? `Test WhatsApp message sent to ${testTarget.trim()}.`
          : `Test email sent to ${testTarget.trim()}.`
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't send a test. Please try again.");
    } finally {
      setSendingTest(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrors({});
    try {
      const updated = await patchJson<TemplateData>(`/api/admin/notification-templates/${template.id}`, buildPayload(form));
      toast.success(`Template "${updated.event}" updated.`);
      onSaved(updated);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) setErrors(error.fieldErrors);
      toast.error(error instanceof ApiError ? error.message : "Couldn't update this template. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setTogglingActive(true);
    try {
      const updated = await patchJson<TemplateData>(`/api/admin/notification-templates/${template.id}`, { active: !template.active });
      toast.success(updated.active ? "Enabled." : "Switched off: no longer sent, and hidden unless \"Show switched-off templates\" is ticked.");
      onSaved(updated);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't update this template. Please try again.");
    } finally {
      setTogglingActive(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-hairline bg-surface-1 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-all font-mono text-sm font-semibold text-ink-heading">{template.event}</h3>
            <span className="rounded-md bg-ink-primary/[0.05] px-1.5 py-0.5 text-xs text-ink-secondary">
              {NOTIFICATION_CHANNEL_OPTIONS.find((option) => option.value === template.channel)?.label ?? template.channel}
            </span>
            <span className="rounded-md bg-ink-primary/[0.05] px-1.5 py-0.5 text-xs text-ink-secondary">{groupLabel(templateGroupFor(template.event))}</span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                template.active ? "bg-success/10 text-success" : "bg-error/10 text-error"
              )}
            >
              {template.active ? "Active" : "Off"}
            </span>
            <span className="rounded-md bg-accent/10 px-1.5 py-0.5 text-xs text-ink-secondary">
              {TEMPLATE_KIND_OPTIONS.find((option) => option.value === templateKindFor(template.event, usage))?.label}
            </span>
          </div>
          {sentWhen(template.event, usage) ? <p className="mt-1 text-xs text-ink-secondary">Sent when: {sentWhen(template.event, usage)}</p> : null}
          <p className="mt-1 text-xs text-ink-tertiary">
            {isWhatsApp
              ? template.metaTemplateName?.trim()
                ? `Meta template: ${template.metaTemplateName} (${template.metaTemplateLanguage || "no language"})`
                : "Meta template not set — WhatsApp sends outside the 24h window are skipped"
              : template.subject?.trim()
                ? `Subject: ${template.subject}`
                : "No subject set"}
          </p>
        </div>
        {/* Client doc 16 Nov (M4) — Yes / No per notification and channel. */}
        <Button type="button" size="sm" variant="ghost" onClick={() => void handleToggleActive()} isLoading={togglingActive}>
          {template.active ? "Turn off (No)" : "Turn on (Yes)"}
        </Button>
      </div>
      <TemplateFields form={form} onChange={setForm} errors={errors} disabled={saving} />
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => void handleSave()} isLoading={saving} disabled={!dirty}>
          Save Changes
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
        <input
          type={isWhatsApp ? "text" : "email"}
          placeholder={isWhatsApp ? "919876543210" : "you@example.com"}
          value={testTarget}
          onChange={(event) => setTestTarget(event.target.value)}
          disabled={dirty || sendingTest}
          className={cn(fieldControlClass, fieldBorderClass(false), "max-w-xs")}
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => void handleSendTest()}
          isLoading={sendingTest}
          disabled={dirty || !testTarget.trim() || !template.active}
        >
          Send Test
        </Button>
        {dirty ? (
          <span className="text-xs text-ink-tertiary">Save your changes first — this tests the saved template.</span>
        ) : whatsappNotApproved ? (
          <span className="text-xs text-ink-tertiary">Not approved by Meta yet: a test reaches only a number that wrote to our WhatsApp in the last 24 hours.</span>
        ) : null}
      </div>
    </div>
  );
}

const COVERAGE_CHANNELS: { channel: NotificationChannel; label: string }[] = [
  { channel: "EMAIL", label: "Email" },
  { channel: "WHATSAPP", label: "WhatsApp" },
];

/**
 * Client testing 2026-10-09 (D2) — every customer message the system sends,
 * and whether Admin has an Email and a WhatsApp template for it. A message
 * with no template is simply not sent, so a missing one is shown clearly with
 * a Create button; an existing one opens in the list below for editing.
 */
function TemplateCoverage({
  templates,
  onCreate,
  onFind,
}: {
  templates: TemplateData[];
  onCreate: (event: string, channel: NotificationChannel) => void;
  onFind: (event: string) => void;
}) {
  const missing = ACTIVE_EVENT_CATALOG.reduce(
    (count, entry) => count + COVERAGE_CHANNELS.filter(({ channel }) => !templates.some((template) => template.event === entry.event && template.channel === channel)).length,
    0
  );
  return (
    <details className="rounded-xl border border-hairline bg-surface-1" open={missing > 0}>
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-ink-heading select-none">
        <span>General / system messages ({ACTIVE_EVENT_CATALOG.length})</span>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", missing > 0 ? "bg-warning/15 text-warning" : "bg-success/10 text-success")}>
          {missing > 0 ? `${missing} template${missing === 1 ? "" : "s"} missing` : "Every message has its templates"}
        </span>
      </summary>
      <div className="overflow-x-auto border-t border-hairline">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs font-semibold text-ink-secondary">
              <th className="px-5 py-2.5">Message</th>
              {COVERAGE_CHANNELS.map(({ channel, label }) => (
                <th key={channel} className="px-3 py-2.5">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ACTIVE_EVENT_CATALOG.map((entry) => (
              <tr key={entry.event} className="border-b border-hairline last:border-b-0">
                <td className="px-5 py-2.5">
                  <button type="button" onClick={() => onFind(entry.event)} className="text-left font-medium text-ink-heading hover:text-ink-accent hover:underline">
                    {entry.label}
                  </button>
                  <span className="block font-mono text-[11px] text-ink-tertiary">{entry.event}</span>
                </td>
                {COVERAGE_CHANNELS.map(({ channel, label }) => {
                  const template = templates.find((row) => row.event === entry.event && row.channel === channel);
                  return (
                    <td key={channel} className="px-3 py-2.5">
                      {!template ? (
                        <Button type="button" size="sm" variant="ghost" onClick={() => onCreate(entry.event, channel)}>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Create {label}
                        </Button>
                      ) : (
                        <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", template.active ? "bg-success/10 text-success" : "bg-ink-primary/[0.06] text-ink-secondary")}>
                          {template.active ? (channel === "WHATSAPP" && !template.metaTemplateName ? "Ready (24h chat only)" : "Ready") : "Off"}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function NewTemplateForm({ onCreated, initial }: { onCreated: (template: TemplateData) => void; initial?: Partial<FormState> }) {
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM, ...initial });
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    setErrors({});
    try {
      const created = await postJson<TemplateData>("/api/admin/notification-templates", buildPayload(form));
      toast.success(`Template "${created.event}" created.`);
      onCreated(created);
      setForm(EMPTY_FORM);
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) setErrors(error.fieldErrors);
      toast.error(error instanceof ApiError ? error.message : "Couldn't create this template. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const canSubmit = form.event.trim() && form.channel && form.body.trim();

  return (
    <div className="flex flex-col gap-4">
      <TemplateFields form={form} onChange={setForm} errors={errors} disabled={creating} />
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => void handleCreate()} isLoading={creating} disabled={!canSubmit}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Template
        </Button>
      </div>
    </div>
  );
}

export function NotificationTemplatesManager() {
  const [state, setState] = useState<FetchState>("loading");
  const [templates, setTemplates] = useState<TemplateData[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<NotificationChannel | "">("");
  const [groupFilter, setGroupFilter] = useState<TemplateGroup | "">("");
  // Client doc 16 Nov (M4) — filter by kind, status and stage (before / after payment).
  const [kindFilter, setKindFilter] = useState<TemplateKind | "">("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stageFilter, setStageFilter] = useState<"" | "BEFORE_PAYMENT" | "AFTER_PAYMENT">("");
  const [usage, setUsage] = useState<UsageData>(EMPTY_USAGE);
  // Client 2026-10-28 — only the templates in use by default; the ones Admin switched off on request.
  const [showRetired, setShowRetired] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  // Client testing 2026-10-09 (D2) — "Create" on the coverage table opens the form for that event + channel.
  const [prefill, setPrefill] = useState<{ event: string; channel: NotificationChannel } | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return templates
      .filter((template) => {
        if (channelFilter && template.channel !== channelFilter) return false;
        if (groupFilter && templateGroupFor(template.event) !== groupFilter) return false;
        if (kindFilter && templateKindFor(template.event, usage) !== kindFilter) return false;
        if (statusFilter && !usage.statuses.some((row) => row.event === template.event && `${row.serviceType}|${row.name}` === statusFilter)) return false;
        if (stageFilter) {
          const stage = templateStageFor(template.event, usage);
          if (stage !== stageFilter && stage !== "BOTH") return false;
        }
        if (!term) return true;
        return [template.event, template.subject ?? "", template.body, template.metaTemplateName ?? ""].some((value) =>
          value.toLowerCase().includes(term)
        );
      })
      .sort(compareTemplates);
  }, [templates, search, channelFilter, groupFilter, kindFilter, statusFilter, stageFilter, usage]);
  const statusOptions = [
    ...new Map(
      usage.statuses
        .filter((row) => !groupFilter || row.serviceType === groupFilter)
        .map((row) => [`${row.serviceType}|${row.name}`, `${groupFilter ? "" : `${groupLabel(row.serviceType as TemplateGroup)} — `}${row.name}`])
    ).entries(),
  ];
  const { pageItems, paginationProps, resetPage } = useClientPagination(filtered);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState("loading");
      try {
        const result = await getJson<TemplateData[]>(`/api/admin/notification-templates${showRetired ? "?retired=include" : ""}`);
        const usageResult = await getJson<UsageData>("/api/admin/notification-templates/usage").catch(() => EMPTY_USAGE);
        if (cancelled) return;
        setTemplates(result);
        setUsage(usageResult);
        setState("success");
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof ApiError ? error.message : "Couldn't load notification templates. Please try again.");
        setState("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadNonce, showRetired]);

  if (state === "loading") {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-56 w-full" />
        ))}
      </div>
    );
  }

  if (state === "error") {
    return (
      <ErrorState
        title="Couldn't load notification templates"
        description={errorMessage}
        action={
          <Button type="button" size="sm" onClick={() => setReloadNonce((current) => current + 1)}>
            Try again
          </Button>
        }
      />
    );
  }

  const clearFilters = () => {
    setSearch("");
    setChannelFilter("");
    setGroupFilter("");
    setKindFilter("");
    setStatusFilter("");
    setStageFilter("");
    resetPage();
  };
  const createOpen = showCreate || templates.length === 0;
  const trimmedSearch = search.trim();

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-hairline bg-surface-1">
        <button
          type="button"
          onClick={() => setShowCreate((current) => !current)}
          aria-expanded={createOpen}
          aria-controls="new-template-panel"
          className="flex w-full items-center justify-between gap-3 rounded-xl px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-ink-heading">
            <Plus className="h-4 w-4 text-accent-on-light" aria-hidden="true" />
            Add new notification template
          </span>
          <ChevronDown
            className={cn("h-4 w-4 text-ink-tertiary transition-transform duration-200", createOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
        {createOpen ? (
          <div id="new-template-panel" className="border-t border-hairline p-5">
            <NewTemplateForm
              key={prefill ? `${prefill.event}-${prefill.channel}` : "blank"}
              initial={prefill ?? undefined}
              onCreated={(created) => {
                setTemplates((current) => [created, ...current]);
                setPrefill(null);
                clearFilters();
              }}
            />
          </div>
        ) : null}
      </section>

      {/* Client doc 16 Nov (M4) — reminders, follow-ups and upsells: what is on and when it runs. */}
      <details className="rounded-xl border border-hairline bg-surface-1 px-5 py-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink-heading">Reminders, follow-ups &amp; upsells — what is on and when it runs</summary>
        <p className="mb-3 mt-2 text-xs text-ink-tertiary">
          Switch each automation and its Email / WhatsApp messages on or off; filter Type → Reminders / Upsell below to edit their wording. Every reminder
          carries its action button; an email has a small Stop reminders button and on WhatsApp the customer replies STOP.
        </p>
        <AutomationSettingsPanel />
      </details>
      <MetaApprovalPanel
        refreshKey={templates}
        onFind={(event) => {
          clearFilters();
          setSearch(event);
        }}
      />
      <MetaTemplateGuide />

      <TemplateCoverage
        templates={templates}
        onCreate={(event, channel) => {
          setPrefill({ event, channel });
          setShowCreate(true);
          document.getElementById("new-template-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
        }}
        onFind={(event) => {
          setSearch(event);
          setChannelFilter("");
          setGroupFilter("");
          resetPage();
        }}
      />

      {templates.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface-1/70 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search notification templates"
              placeholder="Search event, subject, body or Meta name"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              className={cn(fieldControlClass, fieldBorderClass(false), "h-10 pl-9")}
            />
          </div>
          <select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(event) => {
              setChannelFilter(event.target.value as NotificationChannel | "");
              resetPage();
            }}
            className={cn(fieldControlClass, fieldBorderClass(false), "h-10 sm:w-40")}
          >
            <option value="">All channels</option>
            {NOTIFICATION_CHANNEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by service"
            value={groupFilter}
            onChange={(event) => {
              setGroupFilter(event.target.value as TemplateGroup | "");
              resetPage();
            }}
            className={cn(fieldControlClass, fieldBorderClass(false), "h-10 sm:w-48")}
          >
            <option value="">All services</option>
            {TEMPLATE_GROUP_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by type"
            value={kindFilter}
            onChange={(event) => {
              setKindFilter(event.target.value as TemplateKind | "");
              resetPage();
            }}
            className={cn(fieldControlClass, fieldBorderClass(false), "h-10 sm:w-48")}
          >
            <option value="">All types</option>
            {TEMPLATE_KIND_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              resetPage();
            }}
            className={cn(fieldControlClass, fieldBorderClass(false), "h-10 sm:w-52")}
          >
            <option value="">All statuses</option>
            {statusOptions.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(event) => {
              setStageFilter(event.target.value as "" | "BEFORE_PAYMENT" | "AFTER_PAYMENT");
              resetPage();
            }}
            className={cn(fieldControlClass, fieldBorderClass(false), "h-10 sm:w-44")}
          >
            <option value="">Before & after payment</option>
            <option value="BEFORE_PAYMENT">Before payment</option>
            <option value="AFTER_PAYMENT">After payment</option>
          </select>
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={showRetired}
              onChange={(event) => {
                setShowRetired(event.target.checked);
                resetPage();
              }}
              className="h-4 w-4 rounded border-hairline accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            />
            Show switched-off templates
          </label>
          <p className="shrink-0 text-xs font-medium text-ink-tertiary sm:px-2" aria-live="polite">
            {filtered.length} template{filtered.length === 1 ? "" : "s"}
          </p>
        </div>
      ) : null}

      {templates.length === 0 ? (
        <EmptyState title="No notification templates yet" description="Add the first one using the form above." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={trimmedSearch ? `No templates match "${trimmedSearch}"` : "No templates match these filters"}
          description="Try a different search or filter."
          action={
            <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {pageItems.map((template, index) => {
            const group = templateGroupFor(template.event);
            const startsGroup = index === 0 || templateGroupFor(pageItems[index - 1].event) !== group;
            return (
              <div key={template.id} className="flex flex-col gap-3">
                {startsGroup ? <h2 className="px-1 pt-2 text-sm font-semibold text-ink-heading">{groupLabel(group)}</h2> : null}
                <TemplateCard
                  usage={usage}
                  template={template}
                  onSaved={(updated) => setTemplates((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))}
                />
              </div>
            );
          })}
        </div>
      )}

      <ListPagination noun="template" {...paginationProps} />
    </div>
  );
}
