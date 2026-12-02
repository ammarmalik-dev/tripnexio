"use client";

import { LeadDetailsEditor } from "./LeadDetailsEditor";
import { useEffect, useState, type ReactNode } from "react";
import { PurgedFileTag } from "./PurgedFileTag";
import { DocumentFileLinks } from "./DocumentFileLinks";
import { DocumentUploadButton } from "./DocumentUploadButton";
import { AddDocumentForm } from "./AddDocumentForm";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { RecordHeader, RecordSection, RecordTabs } from "./detail/RecordDetail";
import { LeadDirectPaymentButton } from "./LeadDirectPaymentButton";
import { PendingBookingPaymentActions } from "./PendingBookingPaymentActions";
import { PaymentLinkAction } from "./PaymentLinkAction";
import { VisaChangeMethodControl } from "./VisaChangeMethodControl";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { LeadStatusControl } from "./LeadStatusControl";
import { LeadAssignmentControl } from "./LeadAssignmentControl";
import { LeadTemperatureControl } from "./LeadTemperatureControl";
import { LeadFollowUpControl } from "./LeadFollowUpControl";
import { LeadServiceTypeControl } from "./LeadServiceTypeControl";
import { BookingStatusBadge } from "./BookingStatusBadge";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { ListPagination } from "./ListPagination";
import { useClientPagination } from "./usePagination";
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { DocumentStatusControl } from "./DocumentStatusControl";
import { PassportExtractionReview } from "./PassportExtractionReview";
import { VisaExtensionEligibilityPanel } from "./VisaExtensionEligibilityPanel";
import { LeadTimeline } from "./LeadTimeline";
import { CommunicationsPanel } from "./CommunicationsPanel";
import { QuoteBuilder } from "./QuoteBuilder";
import { AddTaskPanel } from "./tasks/CreateTaskForm";
import { SERVICE_TYPE_LABELS, PAX_TYPE_LABELS } from "@/lib/crm/labels";
import { humanizeKey, formatDetailValue } from "@/lib/crm/humanize";
import { useProcessingTypes } from "@/lib/processing-types/use-processing-types";
import { VisaExtensionPriorVisaPanel, type PriorVisaMatchItem } from "./VisaExtensionPriorVisaPanel";
import { getJson, postJson, ApiError } from "@/lib/api/client";
import { toast } from "@/components/ui/Toaster";
import type { ServiceType, LeadStatus, LeadTemperature, BookingStatus, PaymentStatus, PaxType, DocumentStatus } from "../../generated/prisma/enums";
import { ApplicantsTable } from "./ApplicantsTable";
import type { ApplicantRow } from "@/lib/new-visa/applicants";
import { urgentDeadlineFromDetails, passengerChecksFrom } from "@/lib/visa-extension/rules";
import { documentTypeLabel } from "@/lib/documents/type-label";
import { DocumentDescription } from "./DocumentDescription";

/**
 * Client-side pagination for a lead-detail list that can grow without bound
 * (the customer's other requests, all their passengers, the timeline): the
 * first 10 entries, plus a pager once there is more than one default page.
 */
function Paged<T>({ items, noun, children }: { items: readonly T[]; noun: string; children: (pageItems: T[]) => ReactNode }) {
  const { pageItems, paginationProps } = useClientPagination(items);
  return (
    <>
      {children(pageItems)}
      {items.length > DEFAULT_PAGE_SIZE ? <ListPagination className="mt-3" noun={noun} {...paginationProps} /> : null}
    </>
  );
}

interface QuotationSummary {
  id: string;
  isSelected: boolean;
  isExpired: boolean;
}

interface PaymentItem {
  id: string;
  amount: string;
  gstAmount: string;
  gatewayFee: string;
  status: PaymentStatus;
  createdAt: string;
}

interface BookingItem {
  id: string;
  bookingId: string;
  status: BookingStatus;
  createdAt: string;
  payments: PaymentItem[];
}

interface PassengerDocument {
  id: string;
  type: string;
  status: DocumentStatus;
  rejectionReason?: string | null;
  fileUrl: string | null;
  /** P27 - set when the retention job deleted the file. */
  purgedAt?: string | null;
}

interface LeadPassenger {
  id: string;
  fullName: string;
  paxType: PaxType;
  nationality: string | null;
  passportNumber: string | null;
  documents: PassengerDocument[];
}

interface LeadDetailResponse {
  id: string;
  referenceId: string;
  /** P11 — every applicant: passport, DOB, occupation, passenger type, guardian. */
  applicants: ApplicantRow[];
  serviceType: ServiceType;
  status: LeadStatus;
  temperature: LeadTemperature | null;
  nextFollowUpAt: string | null;
  followUpNote: string | null;
  source: string | null;
  details: Record<string, unknown>;
  createdAt: string;
  countryName: string | null;
  travelDate: string | null;
  paxCount: number | null;
  /** Client doc 2026-10-27 (A6) — the counts the server prices a Special Fare quote with. */
  specialFarePaxCounts?: { adult: number; child: number; infant: number } | null;
  subService: string | null;
  assignedStaff: { id: string; name: string; email: string; active: boolean } | null;
  customer: {
    id: string;
    name: string;
    mobile: string;
    email: string | null;
    createdAt: string;
  };
  passengers: LeadPassenger[];
  priorVisaMatches: PriorVisaMatchItem[];
  quotations: QuotationSummary[];
  bookings: BookingItem[];
  /** Client doc 2026-10-27 (K1) — staff-created lead: Bank Transfer is offered too. */
  offlinePaymentAllowed?: boolean;
  timeline: {
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    note: string | null;
    timestamp: string;
    byUser: { name: string } | null;
  }[];
}

type FetchState = "loading" | "success" | "error";

/** Fixed-price services: paid via a direct payment link from the lead, no quotation. */
const DIRECT_PAYMENT_SERVICES = new Set<ServiceType>(["NEW_VISA", "OTB", "RETURN_TICKET"]);

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Client doc 2026-10-14 — the Special Fare quote is priced per Adult / Child / Infant. */
/** Client doc 16 Nov (E2) — a Visa Extension is quoted only for the passengers verified eligible (once any is verified). */
function quotablePassengers(lead: { serviceType: ServiceType; details: Record<string, unknown>; passengers: LeadPassenger[] }): LeadPassenger[] {
  if (lead.serviceType !== "VISA_EXTENSION") return lead.passengers;
  const checks = passengerChecksFrom(lead.details);
  if (Object.keys(checks).length === 0) return lead.passengers;
  return lead.passengers.filter((passenger) => checks[passenger.id]?.outcome === "ELIGIBLE" || checks[passenger.id]?.outcome === "URGENT_TODAY");
}

function paxCountsOf(passengers: { paxType: PaxType }[]): { adult: number; child: number; infant: number } {
  const counts = {
    adult: passengers.filter((p) => p.paxType === "ADULT").length,
    child: passengers.filter((p) => p.paxType === "CHILD").length,
    infant: passengers.filter((p) => p.paxType === "INFANT").length,
  };
  return counts.adult + counts.child + counts.infant > 0 ? counts : { adult: 1, child: 0, infant: 0 };
}

/** "Delhi - Indira Gandhi International Airport (DEL)" (the website's airport field) -> "DEL". */
function airportCodeOf(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.match(/\(([A-Z0-9]{3,4})\)\s*$/i) ?? value.trim().match(/^([A-Z]{3})$/i);
  return match ? match[1].toUpperCase() : null;
}

export function LeadDetail({
  leadId,
  canReassignLeads,
  currentStaffId,
}: {
  leadId: string;
  canReassignLeads: boolean;
  currentStaffId: string;
}) {
  const [state, setState] = useState<FetchState>("loading");
  const [lead, setLead] = useState<LeadDetailResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [creatingBooking, setCreatingBooking] = useState(false);
  // P23 — processing-type labels from the Admin master for this lead's service.
  const { options: processingTypeOptions } = useProcessingTypes(lead?.serviceType);

  useEffect(() => {
    let cancelled = false;

    async function loadLead() {
      setState("loading");
      try {
        const result = await getJson<LeadDetailResponse>(`/api/leads/${leadId}`);
        if (cancelled) return;
        setLead(result);
        setState("success");
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof ApiError ? error.message : "Couldn't load this lead. Please try again.");
        setState("error");
      }
    }

    void loadLead();
    return () => {
      cancelled = true;
    };
  }, [leadId, reloadNonce]);

  if (state === "loading") {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (state === "error") {
    return (
      <ErrorState
        title="Couldn't load this lead"
        description={errorMessage}
        action={
          <Button type="button" size="sm" onClick={() => setReloadNonce((current) => current + 1)}>
            Try again
          </Button>
        }
      />
    );
  }

  if (!lead) return null;

  const INTERNAL_DETAIL_KEYS = new Set([
    "passengerIds",
    "visaTypeId",
    "newVisaConfigId",
    "verifiedExpiryDate",
    "eligibilityOutcome",
    "verifiedByStaffId",
    "verifiedAt",
    "urgentDeadline",
    "noPriorVisa",
    "noPriorVisaApplicants",
    "passengerReuse",
    "newQuoteRequestedAt",
    "borderOperationalDetails",
    "a2aOperationalDetails",
    "methodHistory",
    "passengers",
    "applicants",
    // Already in the header facts (PAX, Travel date) — client 2026-10-13: no repeats.
    "travelDate",
    "passengerCount",
    "travelers",
    "manualEntry",
  ]);
  // (New Visa/Visa Extension/Return Ticket store an applicant-wise list under details.applicants.)
  const detailEntries = Object.entries(lead.details).filter(([key]) => !INTERNAL_DETAIL_KEYS.has(key));
  const leadPaid = lead.bookings.some((booking) => booking.payments.some((payment) => payment.status === "SUCCESS"));
  const selectedQuotation = lead.quotations.find((quotation) => quotation.isSelected && !quotation.isExpired);
  // Client doc 2026-10-20 (C6) — once a booking was paid (even if later cancelled / refunded) no new booking is offered.
  const hasActiveBooking = lead.bookings.some((booking) => booking.status !== "CANCELLED" || booking.payments.some((payment) => payment.status === "SUCCESS"));

  const handleCreateBooking = async () => {
    if (!selectedQuotation) return;
    setCreatingBooking(true);
    try {
      await postJson("/api/bookings", { quotationId: selectedQuotation.id });
      toast.success("Booking created.");
      setReloadNonce((current) => current + 1);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't create a booking. Please try again.");
    } finally {
      setCreatingBooking(false);
    }
  };

  const refresh = () => setReloadNonce((current) => current + 1);
  const documentCount = lead.passengers.reduce((sum, passenger) => sum + passenger.documents.length, 0);

  return (
    <div className="flex flex-col gap-5">
      <RecordHeader
        backHref="/crm/leads"
        backLabel="Back to Leads"
        eyebrow={
          <>
            <span>
              {SERVICE_TYPE_LABELS[lead.serviceType]} · {lead.referenceId}
            </span>
            {lead.quotations.length === 0 && lead.bookings.length === 0 ? (
              <span className="normal-case">
                <LeadServiceTypeControl leadId={lead.id} serviceType={lead.serviceType} onChanged={refresh} />
              </span>
            ) : null}
          </>
        }
        title={lead.customer.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{lead.customer.mobile}</span>
            {lead.customer.email ? <span>{lead.customer.email}</span> : null}
            <span>Customer since {formatDate(lead.customer.createdAt)}</span>
            <Link href={`/crm/customers/${lead.customer.id}`} className="font-medium text-ink-accent hover:underline">
              Open Customer 360
            </Link>
          </span>
        }
        facts={[
          {
            label: "Service",
            value: lead.subService ? `${SERVICE_TYPE_LABELS[lead.serviceType]} · ${lead.subService}` : SERVICE_TYPE_LABELS[lead.serviceType],
          },
          { label: "PAX", value: lead.paxCount ?? lead.passengers.length },
          { label: "Country", value: lead.countryName ?? "—" },
          { label: "Travel date", value: lead.travelDate ? formatDate(lead.travelDate) : "—" },
          { label: "Source", value: lead.source ?? "—" },
          { label: "Created", value: formatDate(lead.createdAt) },
        ]}
        status={
          <LeadStatusControl
            leadId={lead.id}
            serviceType={lead.serviceType}
            status={lead.status}
            onChanged={(status) => setLead((current) => (current ? { ...current, status } : current))}
          />
        }
        controls={
          <>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold tracking-wide text-ink-tertiary uppercase">POC</span>
              <LeadAssignmentControl
                leadId={lead.id}
                serviceType={lead.serviceType}
                assignedStaff={lead.assignedStaff}
                canReassign={canReassignLeads}
                currentStaffId={currentStaffId}
                onChanged={(assignedStaff) =>
                  setLead((current) =>
                    current ? { ...current, assignedStaff: assignedStaff ? { ...assignedStaff, email: "" } : null } : current
                  )
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold tracking-wide text-ink-tertiary uppercase">Temperature</span>
              <LeadTemperatureControl
                leadId={lead.id}
                temperature={lead.temperature}
                onChanged={(temperature) => setLead((current) => (current ? { ...current, temperature } : current))}
              />
            </div>
            {/* Client doc 16 Nov (J1) — follow-up until the lead converts or is unqualified. */}
            {lead.status !== "CONVERTED" && lead.status !== "LOST" && lead.status !== "CLOSED" ? (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold tracking-wide text-ink-tertiary uppercase">Follow-up</span>
                <LeadFollowUpControl
                  leadId={lead.id}
                  nextFollowUpAt={lead.nextFollowUpAt}
                  followUpNote={lead.followUpNote}
                  onChanged={(value) => setLead((current) => (current ? { ...current, ...value } : current))}
                />
              </div>
            ) : null}
          </>
        }
        actions={
          selectedQuotation && !hasActiveBooking ? (
            <Button type="button" size="sm" onClick={() => void handleCreateBooking()} isLoading={creatingBooking}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Booking
            </Button>
          ) : DIRECT_PAYMENT_SERVICES.has(lead.serviceType) && !hasActiveBooking ? (
            // Client corrections 2026-10-05 §16 — Lead → Direct Payment Link → Booking for fixed-price services.
            <a href="#tab-quotation" onClick={() => document.getElementById("record-tab-quotation")?.click()} className="inline-flex h-9 items-center rounded-md bg-accent px-3 text-sm font-semibold text-white">
              Create Payment Link
            </a>
          ) : null
        }
      />

      <RecordTabs
        label="Lead sections"
        tabs={[
          {
            id: "overview",
            label: "Overview",
            content: (
              <div className="flex flex-col gap-5">
                <RecordSection
                  title="Service Details"
                  action={
                    // Client doc 16 Nov (J11) — a manual lead's details are edited here until it is paid.
                    lead.details.manualEntry === true && !leadPaid ? (
                      <LeadDetailsEditor leadId={lead.id} serviceType={lead.serviceType} details={lead.details} onSaved={refresh} />
                    ) : undefined
                  }
                >
                  {detailEntries.length === 0 ? (
                    <p className="text-sm text-ink-tertiary">No captured details.</p>
                  ) : (
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                      {detailEntries.map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between gap-4 border-b border-hairline py-2 sm:flex-col sm:items-start sm:gap-0.5">
                          <dt className="text-xs text-ink-tertiary">{humanizeKey(key)}</dt>
                          <dd className="text-sm font-medium break-words text-ink-primary">
                            {formatDetailValue(lead.serviceType, key, value, processingTypeOptions)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </RecordSection>

                {lead.serviceType === "FLIGHT_SPECIAL_FARE" && typeof lead.details.newQuoteRequestedAt === "string" ? (
                  <div role="status" className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                    <span className="font-semibold">New quote requested</span> by the customer on{" "}
                    {new Date(lead.details.newQuoteRequestedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{" "}
                    after the Special Fare quotation expired. Reconfirm availability, then revalidate the quote or build a new one.
                  </div>
                ) : null}

                {Array.isArray(lead.details.passengerReuse) && lead.details.passengerReuse.length > 0 ? (
                  <RecordSection title="Returning passengers">
                    <ul className="flex flex-col gap-0.5 text-sm text-ink-secondary">
                      {(lead.details.passengerReuse as { fullName?: string; reusePassport?: string | null }[]).map((row, index) => (
                        <li key={index}>
                          {row.fullName ?? "Passenger"} — reuse passport details:{" "}
                          {row.reusePassport === "yes" ? "Yes" : row.reusePassport === "no" ? "No (updated passport needed)" : "—"}
                        </li>
                      ))}
                    </ul>
                  </RecordSection>
                ) : null}

                {lead.serviceType === "VISA_EXTENSION" && lead.details.noPriorVisa === true ? (
                  <div role="status" className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                    <span className="font-semibold">No prior TripNexio visa</span>
                    {Array.isArray(lead.details.noPriorVisaApplicants) && lead.details.noPriorVisaApplicants.length > 0
                      ? ` for ${(lead.details.noPriorVisaApplicants as unknown[]).filter((name): name is string => typeof name === "string").join(", ")}`
                      : ""}
                    . The customer was shown the Visa Change (inside the UAE) / New Visa (outside the UAE) options.
                  </div>
                ) : null}

                {lead.serviceType === "VISA_EXTENSION" ? (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <VisaExtensionPriorVisaPanel
                      items={lead.priorVisaMatches}
                      visaExpiryByPassport={Object.fromEntries(
                        (Array.isArray(lead.details.applicants) ? (lead.details.applicants as { passportNumber?: string; visaExpiryDate?: string }[]) : [])
                          .filter((a) => a.passportNumber && a.visaExpiryDate)
                          .map((a) => [a.passportNumber as string, a.visaExpiryDate as string])
                      )}
                    />
                    <VisaExtensionEligibilityPanel
                      leadId={lead.id}
                      verifiedExpiryDate={typeof lead.details.verifiedExpiryDate === "string" ? lead.details.verifiedExpiryDate : undefined}
                      eligibilityOutcome={
                        lead.details.eligibilityOutcome === "ELIGIBLE" ||
                        lead.details.eligibilityOutcome === "URGENT_TODAY" ||
                        lead.details.eligibilityOutcome === "NOT_ELIGIBLE"
                          ? lead.details.eligibilityOutcome
                          : undefined
                      }
                      urgentDeadline={urgentDeadlineFromDetails(lead.details)}
                      passengers={lead.passengers.map((passenger) => ({ id: passenger.id, fullName: passenger.fullName, passportNumber: passenger.passportNumber }))}
                      passengerChecks={passengerChecksFrom(lead.details)}
                      onVerified={(result) =>
                        setLead((current) =>
                          current
                            ? {
                                ...current,
                                details: {
                                  ...current.details,
                                  verifiedExpiryDate: result.verifiedExpiryDate ?? undefined,
                                  eligibilityOutcome: result.outcome,
                                  ...(result.passengerChecks ? { passengerChecks: result.passengerChecks } : {}),
                                  urgentDeadline: result.urgentDeadline ?? undefined,
                                },
                              }
                            : current
                        )
                      }
                    />
                  </div>
                ) : null}

                {lead.serviceType === "VISA_CHANGE" && !hasActiveBooking ? (
                  <VisaChangeMethodControl
                    leadId={lead.id}
                    method={lead.details.changeType === "AIRPORT_TO_AIRPORT" || lead.details.changeType === "BORDER_EXIT" ? lead.details.changeType : null}
                    onChanged={refresh}
                  />
                ) : null}

                {lead.serviceType === "VISA_CHANGE" && lead.details.changeType === "AIRPORT_TO_AIRPORT" ? (
                  // Client testing 2026-10-09 (B32) — each quotation option carries its own exit and
                  // re-entry flights, cost and selling price; nothing to fill on the lead itself.
                  <RecordSection title="Airport-to-Airport flights">
                    <p className="text-sm text-ink-secondary">
                      Each option on the Quotation &amp; Payment tab has its own exit flight, re-entry flight, cost and selling price.
                      The option the customer selects is the one used for the booking and the package PDF.
                    </p>
                  </RecordSection>
                ) : null}
              </div>
            ),
          },
          {
            id: "quotation",
            label: DIRECT_PAYMENT_SERVICES.has(lead.serviceType) ? "Payment" : "Quotation & Payment",
            count: lead.bookings.length > 0 ? lead.bookings.length : undefined,
            content: (
              <div className="flex flex-col gap-5">
                {DIRECT_PAYMENT_SERVICES.has(lead.serviceType) ? (
                  // Client testing 2026-10-09 (A2) — no quotation for these services: payment link straight from the lead.
                  <RecordSection title="Payment">
                    <p className="mb-3 text-sm text-ink-secondary">
                      {SERVICE_TYPE_LABELS[lead.serviceType]} is paid by a direct payment link at the Admin-configured price — no quotation.
                      The booking becomes active once the payment succeeds.
                    </p>
                    {!hasActiveBooking ? <LeadDirectPaymentButton leadId={lead.id} onCreated={refresh} /> : null}
                  </RecordSection>
                ) : (
                  <QuoteBuilder
                    leadId={lead.id}
                    serviceType={lead.serviceType}
                    visaChangeMethod={typeof lead.details.changeType === "string" ? lead.details.changeType : null}
                    paxCounts={lead.specialFarePaxCounts ?? paxCountsOf(lead.passengers)}
                    passengers={quotablePassengers(lead).map((passenger) => ({ id: passenger.id, fullName: passenger.fullName }))}
                    flightRequest={{
                      fromCode: airportCodeOf(lead.details.origin),
                      toCode: airportCodeOf(lead.details.destination),
                      returnDate: typeof lead.details.returnDate === "string" && lead.details.returnDate ? lead.details.returnDate : null,
                    }}
                    leadStatus={lead.status}
                    onLeadChanged={refresh}
                  />
                )}

                {lead.bookings.length > 0 || selectedQuotation ? (
                  <RecordSection title="Bookings & Payments">
                    {lead.bookings.length === 0 ? (
                      <p className="text-sm text-ink-tertiary">No booking yet — use Create Booking at the top for the selected quotation.</p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {lead.bookings.map((booking) => (
                          <div key={booking.id} className="rounded-lg border border-hairline bg-surface-1 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Link href={`/crm/bookings/${booking.id}`} className="text-sm font-medium text-ink-accent hover:underline">
                                {booking.bookingId}
                              </Link>
                              <BookingStatusBadge status={booking.status} />
                            </div>
                            {booking.payments.length > 0 ? (
                              <div className="mt-2 flex flex-col gap-1">
                                {booking.payments.map((payment) => (
                                  <div key={payment.id} className="flex items-center justify-between text-xs text-ink-tertiary">
                                    <span>
                                      ₹{payment.amount} + GST ₹{payment.gstAmount} + fee ₹{payment.gatewayFee}
                                    </span>
                                    <PaymentStatusBadge status={payment.status} />
                                  </div>
                                ))}
                              </div>
                            ) : null}
                            {booking.status === "PENDING" && !booking.payments.some((payment) => payment.status === "PENDING" || payment.status === "SUCCESS") ? (
                              <PendingBookingPaymentActions bookingId={booking.id} offlinePaymentAllowed={Boolean(lead.offlinePaymentAllowed)} onCreated={refresh} />
                            ) : null}
                            {/* Client doc 16 Nov (I3) — once the link exists it stays reachable here: copy it or send it again. */}
                            {booking.status === "PENDING" && booking.payments.some((payment) => payment.status === "PENDING") ? (
                              <div className="mt-3">
                                <PaymentLinkAction bookingId={booking.id} />
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </RecordSection>
                ) : null}
              </div>
            ),
          },
          {
            id: "documents",
            label: "Documents & PAX",
            count: documentCount,
            content: (
              <div className="flex flex-col gap-5">
                {/* Client doc 2026-10-20 (K3) — once booked, every document (request + booking) lives in one Booking Documents section. */}
                {lead.bookings.filter((booking) => booking.status !== "PENDING" && booking.status !== "CANCELLED").map((booking) => (
                  <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
                    <span className="text-ink-secondary">
                      Booking <span className="font-semibold text-ink-heading">{booking.bookingId}</span> holds every traveller&rsquo;s documents — from this request and after booking.
                    </span>
                    <Link href={`/crm/bookings/${booking.id}#tab-documents`} className="inline-flex h-8 items-center rounded-md bg-accent px-3 text-xs font-semibold text-white">
                      Open Booking Documents
                    </Link>
                  </div>
                ))}
                <RecordSection title="Applicants">
                  <ApplicantsTable
                    applicants={lead.applicants}
                    // Client doc 2026-10-27 (C12) — no passenger can be added free of charge once the lead is paid.
                    // Client doc 16 Nov (J11) — a manual lead has no separate Add Passenger: its passengers are edited.
                    editable={{ leadId: lead.id, onChanged: refresh, canAdd: !leadPaid && lead.details.manualEntry !== true }}
                  />
                </RecordSection>
                <RecordSection title="Passengers & Documents">
                  {lead.passengers.length > 0 ? (
                    <div className="mb-4">
                      <AddDocumentForm leadId={lead.id} passengers={lead.passengers} onAdded={refresh} />
                    </div>
                  ) : null}
                  {lead.passengers.length === 0 ? (
                    <p className="text-sm text-ink-tertiary">No passengers linked to this request.</p>
                  ) : (
                    <div className={cn("grid grid-cols-1 gap-3", lead.passengers.length > 1 && "xl:grid-cols-2")}>
                      {lead.passengers.map((passenger) => (
                        <div key={passenger.id} className="rounded-lg border border-hairline bg-surface-1 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-ink-primary">{passenger.fullName}</p>
                            <span className="text-xs text-ink-tertiary">
                              {PAX_TYPE_LABELS[passenger.paxType]}
                              {passenger.nationality ? ` · ${passenger.nationality}` : ""}
                              {passenger.passportNumber ? ` · ${passenger.passportNumber}` : ""}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-col gap-1.5">
                            {passenger.documents.length === 0 ? (
                              <span className="text-xs text-ink-tertiary">No documents yet.</span>
                            ) : (
                              passenger.documents.map((document) => (
                                // Client testing 2026-10-09 (E10) — per traveller: view, download, upload, validate / reject (with a reason).
                                <div key={document.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline px-2.5 py-1.5">
                                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                                    <span className="font-medium text-ink-primary">{documentTypeLabel(document.type)}</span>
                                    <PurgedFileTag purgedAt={document.purgedAt} />
                                    <DocumentDescription type={document.type} />
                                    <DocumentFileLinks fileUrl={document.fileUrl} purgedAt={document.purgedAt} />
                                    {!document.purgedAt ? (
                                      <DocumentUploadButton documentId={document.id} hasFile={Boolean(document.fileUrl)} onUploaded={refresh} />
                                    ) : null}
                                  </span>
                                  <DocumentStatusControl
                                    documentId={document.id}
                                    status={document.status}
                                    rejectionReason={document.rejectionReason}
                                    hasFile={Boolean(document.fileUrl)}
                                    onChanged={() => refresh()}
                                  />
                                </div>
                              ))
                            )}
                          </div>
                          <PassportExtractionReview
                            passengerId={passenger.id}
                            allowUpload={!passenger.documents.some((document) => /passport/i.test(document.type) && !/photo/i.test(document.type))}
                            refreshKey={passenger.documents.map((document) => `${document.id}:${document.fileUrl ?? ""}:${document.status}`).join(",")}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </RecordSection>
              </div>
            ),
          },
          {
            id: "communication",
            label: "Communication & Tasks",
            content: (
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
                <RecordSection title="Communications" className="xl:col-span-2">
                  <CommunicationsPanel leadId={lead.id} />
                </RecordSection>
                <AddTaskPanel leadId={lead.id} />
              </div>
            ),
          },
          {
            id: "timeline",
            label: "Timeline",
            count: lead.timeline.length,
            content: (
              <RecordSection title="Activity Timeline">
                <Paged items={lead.timeline} noun="timeline event">
                  {(rows) => <LeadTimeline entries={rows} />}
                </Paged>
              </RecordSection>
            ),
          },
        ]}
      />
    </div>
  );
}
