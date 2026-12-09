import { leadListFacts } from "./list-facts";
import { tripSummaryForLead } from "./trip-summary";
import { db } from "../db";
import { Prisma, type Lead, type ServiceType } from "../../generated/prisma/client";
import { leadReference, nextLeadReference } from "./reference";
import { getInitialServiceStatusId } from "../service-status/engine";
import { writeAudit } from "../audit/log";
import { sendCurrentStatusTemplate } from "../notifications/status-template";
import { notifyCustomer } from "../notifications/notify";
import { NOTIFICATION_EVENTS } from "../notifications/events";
import { SERVICE_TYPE_LABELS } from "@/lib/crm/labels";
import { toWhatsAppId } from "@/lib/whatsapp/phone";
import { generateToken } from "../quotations/select-quotation";
import { findCustomerByMobile } from "../customers/find-by-mobile";
import { ABANDONED_DRAFT_SOURCE, findOpenDraftLead } from "./abandoned-draft";
import { autoAssignLead } from "../staff/auto-assign";
import { notifyStaff } from "@/lib/staff-notifications/notify";
import { requestReceivedMessage } from "./request-received-message";
import { requestConfirmationMessage } from "./request-confirmation";

/** Client doc 2026-10-15 (C2) — how long an identical resubmission counts as the same request. */
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

/**
 * The services that go through a staff-prepared quotation the customer
 * reviews at /quote/<token>. New Visa moved OFF this list in Step 35 — it
 * now pays right after the form, like OTB/Return Ticket, since its price is
 * auto-computable from Admin-configured country+processing-type rates.
 */
const QUOTE_REVIEW_SERVICES = new Set<ServiceType>(["VISA_EXTENSION", "VISA_CHANGE", "FLIGHT_SPECIAL_FARE"]);

export interface LeadContact {
  fullName: string;
  mobile: string;
  email: string;
}

export interface LeadPassengerInput {
  fullName: string;
  paxType?: "ADULT" | "CHILD" | "INFANT";
  nationality?: string;
  /** Nationality master id, when the form picked one (P06). */
  nationalityId?: string;
  passportNumber?: string;
  /** ISO date string (YYYY-MM-DD). */
  dob?: string;
}

export interface CreateLeadInput {
  serviceType: ServiceType;
  source?: string;
  contact: LeadContact;
  /** Defaults to a single passenger derived from `contact.fullName` when omitted. */
  passengers?: LeadPassengerInput[];
  /** Service-specific fields already validated by that service's own zod schema. */
  details: Record<string, unknown>;
  /**
   * Staff-created leads (Manual Lead): the creating staff member becomes the
   * POC, so automatic assignment never replaces them (client corrections 2026-10-05).
   */
  createdBy?: { id: string; name: string };
  /**
   * Client testing 2026-10-09 — New Visa / OTB / Return Ticket pay straight
   * after the request: skip the "request received, our team will reach out"
   * message; the caller sends the payment link instead, or calls
   * notifyLeadReceived() itself when no payment link could be created.
   */
  deferLeadReceivedNotice?: boolean;
}

export interface CreateLeadResult {
  leadId: string;
  referenceId: string;
  customerId: string;
  status: string;
  /** In submission order, matching `input.passengers` (or the single default passenger derived from `contact.fullName`). */
  passengerIds: string[];
  /**
   * Client doc 2026-10-15 (C2) — true when this exact request had just been submitted (double tap,
   * a retried message): the earlier lead is returned and nothing new is created or sent.
   */
  duplicate?: boolean;
  /**
   * Client 2026-10-28 — the "request received" message the customer is sent (the service's "New" status template,
   * rendered for this lead), so the website success screen and the WhatsApp bot reply say exactly the same.
   */
  confirmationMessage: string;
}

/** Same request = same details, ignoring the fields the pipeline adds itself. Key order doesn't matter. */
function sameRequestDetails(stored: unknown, submitted: Record<string, unknown>): boolean {
  const stable = (value: unknown): string => {
    if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.keys(value)
        .filter((key) => key !== "passengerIds" && key !== "completedFromDraft")
        .sort()
        .map((key) => `${JSON.stringify(key)}:${stable((value as Record<string, unknown>)[key])}`)
        .join(",")}}`;
    }
    return JSON.stringify(value ?? null);
  };
  return stable(stored) === stable(submitted);
}

/** Reuses an existing Customer by normalised mobile (primary) or email so returning customers keep their history. */
export async function findOrCreateCustomer(tx: Prisma.TransactionClient, contact: LeadContact) {
  let customer = await findCustomerByMobile(tx, contact.mobile);
  if (!customer && contact.email) {
    customer = await tx.customer.findUnique({ where: { email: contact.email } });
  }
  if (!customer) {
    customer = await tx.customer.create({
      data: { name: contact.fullName, mobile: contact.mobile, email: contact.email || null },
    });
  }
  return customer;
}

/**
 * Reuses an existing Passenger under the customer instead of duplicating it:
 * matched by passport number first (case-insensitive), then by name. A
 * reused passenger picks up a nationality it didn't have yet.
 *
 * Client 2026-10-23 audit (11026FL080: 1 Adult + 1 Child + 1 Infant showed as 1 Adult) — two travellers of one
 * request never collapse into one passenger, a name match never overrides a different passport, and a reused
 * passenger takes this request's date of birth / passenger type (they decide the fare).
 */
async function findOrCreatePassengers(
  tx: Prisma.TransactionClient,
  customerId: string,
  passengers: LeadPassengerInput[]
) {
  const ids: string[] = [];
  for (const passenger of passengers) {
    const passportNumber = passenger.passportNumber?.trim();
    const existing =
      (passportNumber
        ? await tx.passenger.findFirst({
            where: { customerId, id: { notIn: ids }, passportNumber: { equals: passportNumber, mode: "insensitive" } },
            orderBy: { createdAt: "asc" },
          })
        : null) ??
      (await tx.passenger.findFirst({
        where: {
          customerId,
          id: { notIn: ids },
          fullName: { equals: passenger.fullName, mode: "insensitive" },
          ...(passportNumber ? { passportNumber: null } : {}),
        },
        orderBy: { createdAt: "asc" },
      }));

    if (existing) {
      const data: Prisma.PassengerUpdateInput = {};
      if (passenger.nationalityId && !existing.nationalityId) {
        data.nationalityRef = { connect: { id: passenger.nationalityId } };
        data.nationality = passenger.nationality ?? existing.nationality;
      }
      if (passenger.paxType && passenger.paxType !== existing.paxType) data.paxType = passenger.paxType;
      if (passenger.dob) data.dob = new Date(passenger.dob);
      if (passportNumber && !existing.passportNumber) data.passportNumber = passportNumber;
      if (Object.keys(data).length > 0) await tx.passenger.update({ where: { id: existing.id }, data });
      ids.push(existing.id);
      continue;
    }

    const record = await tx.passenger.create({
      data: {
        customerId,
        fullName: passenger.fullName,
        paxType: passenger.paxType ?? "ADULT",
        nationality: passenger.nationality,
        nationalityId: passenger.nationalityId,
        passportNumber: passenger.passportNumber,
        dob: passenger.dob ? new Date(passenger.dob) : undefined,
      },
    });
    ids.push(record.id);
  }
  return ids;
}

/**
 * Shared Customer-match/create + Passenger-match/create + Lead-create
 * transaction used by every service's lead-intake API route (OTB, New
 * Visa, Visa Extension, Visa Change, Flight Special Fare, Return Ticket).
 *
 * Enforces one cross-cutting spec rule server-side, not just by frontend
 * field omission (per CLAUDE.md "validate every mutation server-side"):
 * OTB requests never store a nationality, even if one somehow arrives in
 * `details` or a passenger entry.
 */
export async function createLeadFromSubmission(input: CreateLeadInput): Promise<CreateLeadResult> {
  const { serviceType, source, contact, details } = input;
  const passengers = input.passengers?.length ? input.passengers : [{ fullName: contact.fullName }];

  const safeDetails = { ...details };
  const safePassengers = passengers.map((passenger) => ({ ...passenger }));
  if (serviceType === "OTB") {
    delete (safeDetails as Record<string, unknown>).nationality;
    for (const passenger of safePassengers) {
      delete passenger.nationality;
      delete passenger.nationalityId;
    }
  }

  const result = await db.$transaction(async (tx) => {
    const customer = await findOrCreateCustomer(tx, contact);
    const passengerIds = await findOrCreatePassengers(tx, customer.id, safePassengers);

    // A customer review/payment token is only useful for the services that
    // actually get a staff-prepared quotation to review (see
    // QUOTE_REVIEW_SERVICES) — OTB/Return Ticket skip straight to a
    // Booking.customerToken via the automatic checkout instead.
    const customerToken = QUOTE_REVIEW_SERVICES.has(serviceType) ? generateToken() : undefined;

    // P21 — abandoned-form takeover. If this customer left a step-1 draft
    // for the same service (POST /api/leads/draft), the full submission
    // completes THAT Lead row instead of creating a second one: same id,
    // same reference, staff's existing notes/assignment/status kept;
    // details are replaced by the real submission (which clears
    // `abandonedDraft`) and `source` becomes the real source.
    // Client doc 2026-10-15 (C2) — the same request again within a few minutes (double submit, a retried
    // WhatsApp message) returns the lead already created, so it never takes a second lead number.
    const recent = await tx.lead.findMany({
      where: { customerId: customer.id, serviceType, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) }, source: { not: ABANDONED_DRAFT_SOURCE } },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    const duplicateOf = recent.find((row) => row.reference && sameRequestDetails(row.details, safeDetails as Record<string, unknown>));
    if (duplicateOf) {
      return {
        leadId: duplicateOf.id,
        referenceId: duplicateOf.reference as string,
        customerId: customer.id,
        status: duplicateOf.status,
        customerName: customer.name,
        customerEmail: customer.email,
        customerMobile: customer.mobile,
        passengerIds,
        assignedStaffId: duplicateOf.assignedStaffId,
        duplicate: true,
      };
    }

    const draft = await findOpenDraftLead(tx, customer.id, serviceType);
    let lead: Lead;
    let reference: string;
    if (draft) {
      reference = draft.reference ?? (await nextLeadReference(tx, serviceType));
      lead = await tx.lead.update({
        where: { id: draft.id },
        data: {
          source: source ?? "Website",
          reference,
          // Client 9 Dec — the lead counts from its submission (lists are newest first), not from the old draft; the
          // draft's own time stays in details.
          createdAt: new Date(),
          details: { ...safeDetails, passengerIds, completedFromDraft: true, draftStartedAt: draft.createdAt.toISOString() } as Prisma.InputJsonValue,
          ...(await leadListFacts(tx, { ...safeDetails, passengerIds }, serviceType)),
          customerToken: draft.customerToken ?? customerToken,
          serviceStatusId: draft.serviceStatusId ?? (await getInitialServiceStatusId(tx, serviceType, "LEAD")),
        },
      });
      await writeAudit(tx, {
        entityType: "Lead",
        entityId: lead.id,
        action: "DRAFT_COMPLETED",
        note: `Abandoned ${serviceType} draft completed — full form submitted via ${source ?? "Website"} for customer ${customer.id}`,
      });
    } else {
      // Locked reference (1 + MM + YY + ServiceCode + monthly sequence), taken
      // from the shared counter in this same transaction.
      reference = await nextLeadReference(tx, serviceType);
      lead = await tx.lead.create({
        data: {
          customerId: customer.id,
          serviceType,
          source: source ?? "Website",
          reference,
          serviceStatusId: await getInitialServiceStatusId(tx, serviceType, "LEAD"),
          details: { ...safeDetails, passengerIds } as Prisma.InputJsonValue,
          ...(await leadListFacts(tx, { ...safeDetails, passengerIds }, serviceType)),
          customerToken,
          ...(input.createdBy ? { assignedStaffId: input.createdBy.id } : {}),
        },
      });

      await writeAudit(tx, {
        entityType: "Lead",
        entityId: lead.id,
        action: "CREATE",
        byUserId: input.createdBy?.id,
        note: input.createdBy
          ? `${serviceType} lead created via ${source ?? "Website"} for customer ${customer.id}; POC ${input.createdBy.name} (by ${input.createdBy.name})`
          : `${serviceType} lead created via ${source ?? "Website"} for customer ${customer.id}`,
      });
    }

    return {
      leadId: lead.id,
      referenceId: reference,
      customerId: customer.id,
      status: lead.status,
      customerName: customer.name,
      customerEmail: customer.email,
      customerMobile: customer.mobile,
      passengerIds,
      assignedStaffId: lead.assignedStaffId,
    };
  });

  // P22 item 8 — Admin roster auto-assignment, run AFTER the transaction
  // commits (never the global client inside an open transaction). A
  // completed abandoned draft is assigned here too (its details no longer
  // carry `abandonedDraft`); a bare draft never reaches this function —
  // createOrRefreshDraftLead() is separate and deliberately not assigned.
  // Never throws; no eligible staff → the lead stays unassigned.
  if ("duplicate" in result && result.duplicate) {
    return {
      leadId: result.leadId,
      referenceId: result.referenceId,
      customerId: result.customerId,
      status: result.status,
      passengerIds: result.passengerIds,
      duplicate: true,
      confirmationMessage: await requestConfirmationMessage({ leadId: result.leadId, serviceType, referenceId: result.referenceId }),
    };
  }

  let assigneeId = result.assignedStaffId;
  if (!assigneeId) {
    const autoAssigned = await autoAssignLead(result.leadId, serviceType);
    assigneeId = autoAssigned?.staffId ?? null;
  }

  // P22 item 8 — new-lead staff notification: the assignee if there is one,
  // otherwise everyone who can view leads for this service. notifyStaff()
  // never throws by contract.
  await notifyStaff({
    type: "NEW_LEAD",
    title: `New ${SERVICE_TYPE_LABELS[serviceType]} lead ${result.referenceId}`,
    body: `${result.customerName} submitted a ${SERVICE_TYPE_LABELS[serviceType]} request via ${source ?? "Website"}.`,
    link: `/crm/leads/${result.leadId}`,
    entityType: "Lead",
    entityId: result.leadId,
    recipients: assigneeId ? { userIds: [assigneeId] } : { permission: "leads.view", serviceType },
  });

  if (!input.deferLeadReceivedNotice) {
    await sendLeadReceivedNotice({
      leadId: result.leadId,
      serviceType,
      referenceId: result.referenceId,
      customerName: result.customerName,
      customerEmail: result.customerEmail,
      customerMobile: result.customerMobile,
    });
  }

  return {
    leadId: result.leadId,
    referenceId: result.referenceId,
    customerId: result.customerId,
    status: result.status,
    passengerIds: result.passengerIds,
    confirmationMessage: await requestConfirmationMessage({ leadId: result.leadId, serviceType, referenceId: result.referenceId }),
  };
}

async function sendLeadReceivedNotice(input: {
  leadId: string;
  serviceType: ServiceType;
  referenceId: string;
  customerName: string;
  customerEmail: string | null;
  customerMobile: string;
  /** The WhatsApp bot's own reply already confirms the request (client doc 2026-10-15). */
  skipWhatsApp?: boolean;
}): Promise<void> {
  // Client doc 2026-10-20 — services on the client's status templates send their "New" status message instead.
  if (await sendCurrentStatusTemplate("LEAD", input.leadId, { skipWhatsApp: input.skipWhatsApp })) return;
  await notifyCustomer({
    event: NOTIFICATION_EVENTS.LEAD_RECEIVED,
    emailTo: input.customerEmail,
    whatsappTo: toWhatsAppId(input.customerMobile),
    smsTo: toWhatsAppId(input.customerMobile),
    variables: {
      customerName: input.customerName,
      serviceType: SERVICE_TYPE_LABELS[input.serviceType],
      leadReference: input.referenceId,
      // Client testing 2026-10-09 (C8) — the same per-service text as the website success screen.
      requestMessage: requestReceivedMessage(input.serviceType),
      // Client 2026-10-14 — passengers, route / destination, travel date.
      tripSummary: await tripSummaryForLead(input.leadId, SERVICE_TYPE_LABELS[input.serviceType]),
    },
    auditTarget: { entityType: "Lead", entityId: input.leadId },
    skipWhatsApp: input.skipWhatsApp,
  });
}

/** The deferred "request received" message, for a lead whose payment link couldn't be created (e.g. no configured price). Never throws. */
export async function notifyLeadReceived(leadId: string, options: { skipWhatsApp?: boolean } = {}): Promise<void> {
  const lead = await db.lead.findUnique({ where: { id: leadId }, include: { customer: true } });
  if (!lead) return;
  await sendLeadReceivedNotice({
    leadId,
    serviceType: lead.serviceType,
    referenceId: leadReference(lead),
    customerName: lead.customer.name,
    customerEmail: lead.customer.email,
    customerMobile: lead.customer.mobile,
    skipWhatsApp: options.skipWhatsApp,
  });
}
