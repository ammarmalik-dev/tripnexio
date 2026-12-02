import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/forms/TextField";
import { Textarea } from "@/components/forms/Textarea";
import { QuoteCountdown } from "./QuoteCountdown";
import { customerBlockRows, OPERATIONAL_BLOCK_TITLE, parseOperationalBlock } from "@/lib/visa-change/operational";
import { parseStoredItinerary } from "@/lib/quotations/itinerary";
import { QUOTATION_STATUS_LABELS, QUOTATION_STATUS_STYLES, quotationStatus } from "@/lib/quotations/status";
import { cn } from "@/lib/cn";
import { AirlineLogo } from "@/components/ui/AirlineLogo";
import { ItinerarySectors } from "@/components/quotations/ItinerarySectors";

export interface QuoteCardData {
  id: string;
  airline: string | null;
  flightNumber: string | null;
  route: string | null;
  fromAirportCode?: string | null;
  toAirportCode?: string | null;
  /** Client corrections 2026-10-05 — Domestic / International (picks the T&C). */
  flightScope?: "DOMESTIC" | "INTERNATIONAL" | null;
  flightDateTime: string | null;
  arrivalDateTime: string | null;
  baggageAllowance: string | null;
  fareType: string | null;
  adultFare: string | null;
  childFare: string | null;
  infantFare: string | null;
  /** Client doc 2026-10-14 — Special Fare vendor cost per passenger type (internal). */
  adultVendorCost?: string | null;
  childVendorCost?: string | null;
  infantVendorCost?: string | null;
  feeAmount: string | null;
  fineOrCharges: string | null;
  otherCharges?: string | null;
  /** Client corrections 2026-10-05 — government / airline fee inside the total (shown apart on the invoice). */
  governmentFee?: string | null;
  inclusions?: string[];
  exclusions?: string[];
  /** P14 — Visa Change: the A2A / Border block snapshot this option carries. */
  operationalBlock?: unknown;
  /** Client doc 2026-10-15 — Visa Extension / Visa Change per-passenger costing (staff view). */
  paxCosting?: unknown;
  /** P15 — Flight Special Fare quote details / cancellation terms. */
  terminal?: string | null;
  reportingTime?: string | null;
  fareRules?: string | null;
  restrictions?: string | null;
  vendorReference?: string | null;
  bookingDeadline?: string | null;
  cancellationAllowed?: boolean | null;
  cancellationCharge?: string | null;
  chargeBasis?: string | null;
  timeCondition?: string | null;
  noShowCharge?: string | null;
  estimatedRefund?: string | null;
  customerCancellationPolicy?: string | null;
  flightTicketPrice: string | null;
  vendorId: string;
  vendorCost: string;
  sellingPrice: string;
  margin: string;
  couponCode: string | null;
  couponDiscount: string | null;
  validityExpiresAt: string | null;
  isSelected: boolean;
  isExpired: boolean;
  alternativeOfId: string | null;
  createdAt: string;
  /** P22 — unsent draft: invisible to the customer, can't be selected/booked/paid until sent. */
  isDraft?: boolean;
  /** R1 — the lead has a successful payment (Selected instead of Unpaid). */
  leadPaid?: boolean;
  sentAt?: string | null;
  /** P22 — 1 for the original send; +1 per "Send revision". */
  revision?: number;
  /** P22 — multi-sector itinerary Json (Visa Change / Special Fare). */
  itinerary?: unknown;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function money(value: string | null): string | null {
  return value == null ? null : `₹${Number(value).toLocaleString("en-IN")}`;
}

export function QuoteCard({
  quotation,
  isFlightQuote,
  hasItinerary = false,
  vendorName,
  now,
  onSelect,
  selecting,
  onRevalidate,
  revalidating,
  onEdit,
  onSend,
  sending = false,
  onRevise,
  airlines = {},
}: {
  /** Client corrections 2026-10-05 — airline name + logo per IATA code. */
  airlines?: Record<string, { name: string; logoUrl: string | null }>;
  quotation: QuoteCardData;
  isFlightQuote: boolean;
  /** Visa Change itinerary option: simple fee pricing plus flight details. */
  hasItinerary?: boolean;
  vendorName: string;
  now: number;
  onSelect: () => void;
  selecting: boolean;
  /** Business Rules §9 "Staff revalidation" — re-enables an expired quote's same payment link with a new validity window. Optional so other QuoteCard call sites (e.g. the customer-facing review page, if it ever reuses this) aren't forced to wire it up. */
  onRevalidate?: (validityExpiresAt: string, reason: string) => void;
  revalidating?: boolean;
  /** P22 — open the builder on this draft. */
  onEdit?: () => void;
  /** P22 — send this draft to the customer. */
  onSend?: () => void;
  sending?: boolean;
  /** P22 — open the builder to revise this sent, unselected quote (edited in place, customer re-notified). */
  onRevise?: () => void;
}) {
  const isDraft = quotation.isDraft === true;
  const revision = quotation.revision ?? 1;
  const itinerary = parseStoredItinerary(quotation.itinerary);
  // A draft's validity only starts to matter once it's sent (the send route
  // refuses a lapsed one), so it isn't shown as "Expired" — only a draft
  // closed by another quote's selection (isExpired) is.
  const liveExpired =
    quotation.isExpired ||
    (!isDraft && Boolean(quotation.validityExpiresAt && new Date(quotation.validityExpiresAt).getTime() <= now));
  // R1 — Sent / Unpaid / Selected / Expired (or Draft); an unpaid accepted quotation past its validity also needs re-validating (below).
  const status = quotationStatus({ ...quotation, paid: quotation.leadPaid === true }, now);
  const isAlternative = Boolean(quotation.alternativeOfId);
  const [showRevalidate, setShowRevalidate] = useState(false);
  const [newValidity, setNewValidity] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  const submitRevalidate = () => {
    if (!newValidity) {
      setFormError("Set the new validity date/time.");
      return;
    }
    if (reason.trim().length < 5) {
      setFormError("Enter a reason (at least 5 characters) — required for this sensitive action.");
      return;
    }
    setFormError("");
    onRevalidate?.(new Date(newValidity).toISOString(), reason.trim());
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-hairline p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            {quotation.airline && (isFlightQuote || hasItinerary) ? (
              <AirlineLogo
                src={airlines[quotation.airline.toUpperCase()]?.logoUrl}
                name={airlines[quotation.airline.toUpperCase()]?.name ?? quotation.airline}
              />
            ) : null}
            <span className="text-sm font-medium text-ink-primary">
              {isFlightQuote || hasItinerary
                ? `${quotation.airline ?? (hasItinerary ? "Itinerary option" : "Quotation")}${quotation.flightNumber ? ` ${quotation.flightNumber}` : ""}`
                : "Quotation"}
            </span>
            {!isDraft && revision > 1 ? (
              <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-ink-accent">Revision {revision}</span>
            ) : null}
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", QUOTATION_STATUS_STYLES[status])}>{QUOTATION_STATUS_LABELS[status]}</span>
            {status === "UNPAID" && liveExpired ? <span className="rounded-full bg-error/10 px-2.5 py-0.5 text-xs font-medium text-error">Expired</span> : null}
            {isAlternative ? (
              <span className="rounded-full bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">Alternative Route</span>
            ) : null}
          </div>
          {(isFlightQuote || hasItinerary) && quotation.route ? (
            <span className="flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
              {quotation.route}
              {quotation.flightScope ? (
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-ink-accent">
                  {quotation.flightScope === "DOMESTIC" ? "Domestic T&C" : "International T&C"}
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
        {isDraft ? (
          <span className="text-xs text-ink-tertiary">Not sent — invisible to the customer</span>
        ) : quotation.validityExpiresAt ? (
          <QuoteCountdown validityExpiresAt={quotation.validityExpiresAt} now={now} />
        ) : (
          <span className="text-xs text-ink-tertiary">No expiry set</span>
        )}
      </div>

      {isFlightQuote ? (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {/* With sectors, the times are on each sector below (client 2026-10-13: no repeats). */}
          {quotation.flightDateTime && itinerary.length === 0 ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Departure</dt>
              <dd className="font-medium text-ink-primary">{formatDateTime(quotation.flightDateTime)}</dd>
            </div>
          ) : null}
          {quotation.arrivalDateTime && itinerary.length === 0 ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Arrival</dt>
              <dd className="font-medium text-ink-primary">{formatDateTime(quotation.arrivalDateTime)}</dd>
            </div>
          ) : null}
          {quotation.baggageAllowance ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Baggage</dt>
              <dd className="font-medium text-ink-primary">{quotation.baggageAllowance}</dd>
            </div>
          ) : null}
          {quotation.fareType ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Fare Type</dt>
              <dd className="font-medium text-ink-primary">{quotation.fareType}</dd>
            </div>
          ) : null}
          {money(quotation.adultFare) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Adult Fare</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.adultFare)}</dd>
            </div>
          ) : null}
          {money(quotation.childFare) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Child Fare</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.childFare)}</dd>
            </div>
          ) : null}
          {money(quotation.infantFare) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Infant Fare</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.infantFare)}</dd>
            </div>
          ) : null}
          {(
            [
              ["Adult cost (internal)", money(quotation.adultVendorCost ?? null)],
              ["Child cost (internal)", money(quotation.childVendorCost ?? null)],
              ["Infant cost (internal)", money(quotation.infantVendorCost ?? null)],
              ["Terminal", quotation.terminal],
              ["Reporting Time", quotation.reportingTime],
              ["Booking Deadline", quotation.bookingDeadline ? formatDateTime(quotation.bookingDeadline) : null],
              ["Cancellation", quotation.cancellationAllowed == null ? null : quotation.cancellationAllowed ? "Allowed" : "Not allowed (non-refundable)"],
              ["Cancellation Charge", money(quotation.cancellationCharge ?? null)],
              ["Charge Basis", quotation.chargeBasis],
              ["Time Condition", quotation.timeCondition],
              ["No-show Charge", money(quotation.noShowCharge ?? null)],
              ["Estimated Refund", money(quotation.estimatedRefund ?? null)],
            ] as [string, string | null | undefined][]
          )
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-ink-tertiary">{label}</dt>
                <dd className="font-medium text-ink-primary">{value}</dd>
              </div>
            ))}
          {(
            [
              ["Fare Rules", quotation.fareRules],
              ["Restrictions", quotation.restrictions],
              ["Customer Cancellation Policy", quotation.customerCancellationPolicy],
            ] as [string, string | null | undefined][]
          )
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="col-span-full flex flex-col gap-0.5">
                <dt className="text-ink-tertiary">{label}</dt>
                <dd className="whitespace-pre-line text-ink-primary">{value}</dd>
              </div>
            ))}
        </dl>
      ) : (
        <>
        {(() => {
          const block = parseOperationalBlock(quotation.operationalBlock);
          if (!block) return null;
          return (
            <div className="mb-2 rounded-lg bg-surface-2 p-3 text-xs">
              <p className="mb-1 font-semibold text-ink-heading">{OPERATIONAL_BLOCK_TITLE[block.kind]}</p>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                {customerBlockRows(block).map((row) => (
                  <div key={row.label} className="flex justify-between gap-2">
                    <dt className="text-ink-tertiary">{row.label}</dt>
                    <dd className="font-medium text-ink-primary">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })()}
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {!hasItinerary && quotation.airline ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Airline</dt>
              <dd className="font-medium text-ink-primary">{quotation.airline}</dd>
            </div>
          ) : null}
          {hasItinerary && quotation.flightDateTime ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Departure</dt>
              <dd className="font-medium text-ink-primary">{formatDateTime(quotation.flightDateTime)}</dd>
            </div>
          ) : null}
          {hasItinerary && quotation.arrivalDateTime ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Arrival</dt>
              <dd className="font-medium text-ink-primary">{formatDateTime(quotation.arrivalDateTime)}</dd>
            </div>
          ) : null}
          {hasItinerary && quotation.baggageAllowance ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Baggage</dt>
              <dd className="font-medium text-ink-primary">{quotation.baggageAllowance}</dd>
            </div>
          ) : null}
          {hasItinerary && money(quotation.flightTicketPrice) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Flight Ticket</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.flightTicketPrice)}</dd>
            </div>
          ) : null}
          {money(quotation.feeAmount) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Fee</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.feeAmount)}</dd>
            </div>
          ) : null}
          {money(quotation.fineOrCharges) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Fine / Charges</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.fineOrCharges)}</dd>
            </div>
          ) : null}
          {money(quotation.otherCharges ?? null) ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Other Charges</dt>
              <dd className="font-medium text-ink-primary">{money(quotation.otherCharges ?? null)}</dd>
            </div>
          ) : null}
          {quotation.couponCode ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-tertiary">Coupon ({quotation.couponCode})</dt>
              <dd className="font-medium text-success">− {money(quotation.couponDiscount)}</dd>
            </div>
          ) : null}
        </dl>
        </>
      )}

      {itinerary.length > 0 ? <ItinerarySectors segments={itinerary} airlines={airlines} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-ink-heading">
            {isFlightQuote ? "Selling Price" : "Total"}: {money(quotation.sellingPrice)}
            {quotation.couponDiscount ? (
              <span className="ml-1.5 text-xs font-normal text-ink-tertiary">
                (payable {money(String(Number(quotation.sellingPrice) - Number(quotation.couponDiscount)))} after coupon)
              </span>
            ) : null}
          </span>
          <span className="text-xs text-ink-tertiary">
            Vendor: {vendorName} · <span title="Internal — never shown to the customer">Cost {money(quotation.vendorCost)} · Margin {money(quotation.margin)} (internal)</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDraft ? (
            <>
              {onEdit && !liveExpired ? (
                <Button type="button" size="sm" variant="ghost" onClick={onEdit} disabled={sending}>
                  Edit
                </Button>
              ) : null}
              {onSend && !liveExpired ? (
                <Button type="button" size="sm" onClick={onSend} isLoading={sending}>
                  Send
                </Button>
              ) : null}
            </>
          ) : (
            <>
              <a
                href={`/api/quotations/${quotation.id}/invoice`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-hairline px-3 text-xs font-medium text-ink-primary transition-colors duration-200 hover:border-glass-border hover:bg-white/[0.03]"
              >
                Download Proforma
              </a>
              {!quotation.isSelected && !liveExpired && onRevise ? (
                <Button type="button" size="sm" variant="ghost" onClick={onRevise}>
                  Revise
                </Button>
              ) : null}
              {quotation.isSelected ? null : (
                <Button type="button" size="sm" variant="ghost" onClick={onSelect} isLoading={selecting} disabled={liveExpired}>
                  Select
                </Button>
              )}
            </>
          )}
          {!isDraft && liveExpired && onRevalidate ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => setShowRevalidate((current) => !current)}>
              Revalidate
            </Button>
          ) : null}
        </div>
      </div>

      {showRevalidate && onRevalidate ? (
        <div className="flex flex-col gap-3 rounded-lg border border-hairline bg-white/[0.02] p-3">
          <p className="text-xs text-ink-tertiary">
            If the same fare/terms are still valid, revalidating sets a new validity window and re-enables the same
            payment link — no new quote needed. A reason is required and is recorded in the audit trail (Business
            Rules §9/§14).
          </p>
          <TextField
            name="revalidate-validity"
            label="New validity expires at"
            type="datetime-local"
            value={newValidity}
            onChange={(e) => setNewValidity(e.target.value)}
            required
          />
          <Textarea
            name="revalidate-reason"
            label="Reason"
            placeholder="e.g. Confirmed with vendor — same fare still available"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
          {formError ? <p className="text-xs text-error">{formError}</p> : null}
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={submitRevalidate} isLoading={revalidating}>
              Confirm Revalidation
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setShowRevalidate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
