# Client 30 Dec corrections — tracker

Source: client's Google Doc ("TripNexio Project.docx", shared 30 Dec; the file itself is in
`client-message/new-doc-from-client-30-Dec/` — gitignored, holds live credentials, never commit it).
Client's target launch date: **7 January 2027**.

**Scope reality:** this doc is not a short correction list — it is a full rewrite of the
cancellation/rescheduling/refund/P&L logic for all 6 services, a redefinition of every status for
every service, plus ~100 CRM/Admin/Website items. It cannot all be finished, tested and deployed by
7 Jan. This tracker exists so we (Haris + Claude) can see the whole scope at once and the client can
see exact progress per item — not so every row ships by the 7th.

**Status legend**
- ✅ Done — built and matches the correction as described
- ⚠️ Partial — something exists but doesn't fully match (noted)
- ❌ Pending — not built
- 🔍 Verify — needs a closer code/production check before I can say Done or Pending

No "page numbers" are given (this machine can't render the .docx to PDF to get Word's own
pagination) — rows are numbered by the doc's own section/item numbers instead, which the client
already uses to refer to items.

---

## FLIGHT (Special Fare) — Booking, Payment, Cancellation, Rescheduling, Refunds, GST & P&L

| # | Item | Status | Note |
|---|---|---|---|
| F1.1 | WhatsApp/Email show full quotation (route, flight, date/time, fare) + mandatory "Review Quotations" button | 🔍 | Quote fields exist; need to check the actual sent message includes all of this |
| F1.2 | After payment, one notification only, with document-upload option; remove duplicate Track Status / "checking availability" messages | ❌ | Known duplicate-notification complaint from client, not yet fixed |
| F1.3 | Fix WhatsApp ticket download button; remove "No Thanks"; centre Track Status/Browse Services; green "Completed" | ❌ | |
| F1.4 | Email: Important Information / Disclaimer as separate headings, opening line visually separated | ✅ | `src/lib/email/delivery-blocks.ts` (unit 7, 16 Nov) |
| F1.5 | Unpaid quotations: 2 reminders, then expiry notice, then stop | 🔍 | Flight quote reminder cadence exists but schedule (2 reminders then stop) needs checking against new automation spec below |
| F1.6 | Manual lead: auto-notify customer with payment options; staff can switch payment method for fixed-rate services only | 🔍 | The auto-notify part is fixed (see NV3/C-P3 — Manual Lead's payment link/bank-transfer notice was being dropped). Correction to the earlier note: a payment-method-switch endpoint does exist (`/api/bookings/[id]/payment-method`, gateway ↔ bank transfer) and works, but it isn't restricted to fixed-rate services specifically — needs client confirmation on whether that restriction is actually wanted. |
| F2.1 | Separate PNR field per passenger | 🔍 | `pnr` may be booking-level only — check schema |
| F2.2 | OCR + document validation for tickets/passports/visa/route | 🔍 | `src/lib/ocr/cross-check.ts` exists for passport/ticket/visa; "Route" cross-check unclear |
| F2.3 | Service Details: show route (DEL–DXB) + One Way/Round Trip, return date below; no full airline name (keep for OTB) | ❌ | |
| F2.4 | Remove Embassy/Airline Decision options from Flight & Return Ticket | ❌ | Ties into the status-list redesign below |
| F2.5 | Workflow: Booking Received → Quotation Accepted → Payment Done → Documents Validated → Sent to Airline → Ticket Issued | ❌ | Part of status redesign |
| F3 | Admin override — roll back booking status, hide later-stage actions, no duplicate notifications on rollback, resume forward correctly | ❌ | Generic status-override exists (P15 `override`) but the specific "hide later actions after rollback" behaviour needs building |
| F4 | Alternative flight / unavailability: doesn't force Cancellation status; pending docs still continue; higher-refund never shows partial; refund-if-rejected needs no airline cancel step; show old+new quotes; fix timezone display; fix Request Refund button alignment; one combined fare-diff notification | ⚠️ | Special Fare post-payment flow exists (P16) but these specific rules need a pass |
| F5.A | Customer-initiated cancellation after ticket issued: Request → Quotation → Accept → Sent to Airline → Airline confirms → Ticket Cancelled → Refund. Refund never raised right after customer acceptance | ❌ | Current ticket-issued cancellation flow doesn't enforce airline-confirmation-before-refund |
| F5.B | Airline-initiated cancellation: separate workflow, reason + segment, reschedule-or-refund offer, separate templates, no unconfirmed timelines, profit/GST/vendor-liability adjusted | ❌ | No "Cancelled by Airline" status distinct from customer cancellation yet |
| F5.C | Cancellation notification: passenger name, segment, date, flight, Outbound/Return; separate customer-vs-airline templates; bank-refund link | ❌ | |
| F6.A | Customer-initiated reschedule: new date → quotation (fare diff + service charge) → extra payment or refund; earlier profit stays; new service charge also counts as profit; vendor cost/selling price updated | ❌ | |
| F6.B | Airline-initiated reschedule: separate workflow, no customer charge, profit unchanged, reissue after confirmation | ❌ | |
| F7 | Partial cancellation: hide cancelled passengers from active Documents/Booking views, don't block active passengers, Partially Cancelled vs Booking Cancelled by passenger count | ⚠️ | `BookingPassenger.outcome` (I4) exists; the "hide from active views, don't block others" part needs a pass |
| F8 | Offline payment approval sidebar (Approve/Reject, reject mandatory), hidden Transaction ID + duplicate check, fixed receipt-upload messaging both outcomes, fixed Reshare Payment Link (no duplicate booking), bank-transfer banner on quotation acceptance, additional/diff payments support both methods | ⚠️ | Bank-transfer approval (maker-checker) exists; duplicate-txn-id check and reshare-link-no-duplicate need verifying |
| F9 | Additional/fare-diff payment revises the existing invoice (not a separate extra-only invoice); exception — reschedule/cancellation charges get their own invoice + separate profit | ❌ | Current invoice-edit (`Payment.invoiceOverride`) is manual staff edit, not this automatic revised-invoice rule |
| F10.A | Refunds consider ALL transactions on a booking, full/partial, passenger-wise (Adult/Child/Infant separately), Outbound/Return separately — never equal-split | ❌ | Current refund math is on `paidAmount` from the Payment, not itemised per passenger/sector |
| F10.B | Ticket-issued cancellation: mandatory sequence before refund is raised (see F5.A) | ❌ | |
| F10.C | Ticket-not-issued: refund goes direct, no airline-cancel step needed | ⚠️ | Already true for pre-ticket Special Fare refunds per P16 — verify it matches exactly |
| F10.D | Bank transfer refund: confirmation states Airline vs TripNexio origin + bank-details link w/ warning; collect Bank Name/Holder/Account/IFSC/Branch (staff can enter manually too); ack message; show in Refund Management; staff enters Txn ID; confirm with Refund ID, "12 hours" wording | ⚠️ | `bankTransactionRef`/`bankTransactionDate` exist; bank-details-submission-link flow, the two ack messages and "12 hours" wording need checking |
| F11.A/B | Vendor Cost/Selling Price/Profit/Vendor Liability stay consistent across booking, P&L, Dashboard; additional payment must NOT reduce Vendor Cost (reference bug: booking 11226FL010, Vendor Cost showing 4 instead of 5) | ✅ | Fixed and deployed 31 Dec: an accepted alternative flight was updating vendorCost/margin but never the quotation's own sellingPrice, so P&L (sellingPrice − margin) went stale. Also affects F11.C's scenario rules only partly — see below. |
| F11.C | Scenario-wise profit rules (airline full-refund reverses profit + gateway loss separately; airline reschedule keeps profit; customer reschedule/cancellation charges count as profit) | ❌ | No such profit-scenario logic yet |
| F12 | Cancelled booking GST/P&L: zero GST+vendor-liability on full pre-issue cancellation; refund ≠ expense; gateway-charge-as-loss only if absorbed; retained charges = revenue; partial cancellation recalculates only affected passengers; GST stays Admin-configured | ❌ | |
| F13 | Round Trip/connecting: capture Outbound then Return separately with own vendor cost/fares incl. Adult/Child/Infant; segment-level records; affected-segment-only refund/P&L | ❌ | `leg: RETURN` exists (A9, just fixed 9 Dec) but per-leg vendor cost/fare split doesn't |
| F14 | 45-day flight-booking window configurable in Admin; quotation validity default 30 min, staff can raise it when a custom date/time validity is chosen | ⚠️ | 30-min cap exists (P15); the 45-day window and "staff can raise beyond 30 if custom validity chosen" need checking |
| F15 | Final end-to-end testing of all of the above | ❌ | Depends on everything above being built first |

## RETURN TICKET — Automation & Workflow Corrections

| # | Item | Status | Note |
|---|---|---|---|
| RT1 | >24h before travel → task + On Hold automatically, with the exact customer message; notify on every On Hold; staff must enter new date + reason (both mandatory) on manual On Hold, with a follow-up created | ✅/⚠️ | The 24h-before-travel On Hold job exists (`src/lib/return-ticket/early-hold.ts`); mandatory reason+date+follow-up on *manual* On Hold needs checking |
| RT2.1 | 20-day before/after price shown on website in the same font | 🔍 | Rate window logic exists (`rate-window.ts`), UI font consistency needs a look |
| RT2.2 | Remove duplicate submission notification | ❌ | |
| RT2.3 | Document-rejected notification also via WhatsApp | 🔍 | |
| RT2.4 | Refund notification includes passenger name | ❌ | |
| RT2.5 | Fix broken WhatsApp booking-status link; refund notification gets a View Refund Status button | ❌ | |
| RT2.6 | Abandoned Return Ticket notification shows country name | ❌ | |
| RT3 | Remove Approve/Reject/Cancel + ticket-upload options before Sent to Airlines; cancelled-passenger docs don't block active ones; remove manual "Documents Pending" (must be automatic only); "Unable to process" asks for a reason and auto-raises a refund | ❌ | Several of these are status/UI restrictions not yet built |
| RT4 | Additional-documents workflow: name passenger+document in notification, auto-move to "Additional Documents Required", fix upload button, stay in that status until all uploaded, then auto "Received" | ❌ | |
| RT5 | OCR-approved document → auto "Validated"; never re-validate an approved document | 🔍 | |
| RT6 | Block direct refund after Sent to Airlines; partial cancellation auto-updates passenger status everywhere; no doc/ticket actions for cancelled passengers | ⚠️ | Outcome-based passenger status exists; the specific refund-block-after-Sent-to-Airlines rule needs checking |
| RT7 | Fix button/link redirection — Track Booking/View Details/Pay Now currently all go to the payment page, on website + portal + WhatsApp + notifications | ❌ | This was reported fixed in the 16 Nov unit (M3) for the status-template links; client says it's still happening for these specific buttons — needs re-checking end to end |
| RT8 | Manual lead → auto payment-method notification; staff can switch method for fixed-rate services only | 🔍 | Same as F1.6 — one shared fix |

## OTB — Payment, Booking Status & Workflow Controls

| # | Item | Status | Note |
|---|---|---|---|
| OTB1 | Restore missing payment-receipt upload option on Bank Transfer switch | ✅ | Fixed and deployed 31 Dec: OTB was never in the shared `OFFLINE_PAYMENT_SERVICES` list that VC/VE/Special Fare already use, so the "Or pay by bank transfer" + receipt-upload card never rendered for OTB. |
| OTB2 | Hide "Additional Docs Sent to Airline" / "OTB Approved" / "OTB Rejected" / "Additional Documents Required" before Sent to Airlines | ❌ | |
| OTB3 | Return Ticket add-on to OTB: collect payment together; never say "issued after OTB approval" — only "issued 12 hours before departure" | 🔍 | Combined OTB+RT checkout exists (P18); exact customer wording needs checking |
| OTB4 | Cancelled booking blocks all further processing/doc requests, every action disabled | ❌ | |
| OTB5 | Partial cancellation: active passengers unaffected, cancelled ones excluded from doc-pending checks | ⚠️ | Same underlying fix as RT6/F7 — one shared piece of work |
| OTB6 | Once OTB Approved, disable direct refund (must go through cancellation/refund workflow) | ❌ | |
| OTB7 | Manual lead payment-method rules (same as F1.6/RT8) | 🔍 | Shared fix |
| OTB8 | Processing-time UI: Normal/Express pulled from airline's Admin TAT, working-hours calc (10am–6pm IST, Sun+holidays excluded), dynamic completion date/time shown on country+date selection; replace the fixed "5:00 PM" message with a clear dynamic one | ⚠️ | Working-calendar TAT calc exists (`src/lib/calendar/working-calendar.ts`, P18 airline TAT); the specific UI message replacement is pending |
| OTB9 | Disable all actions once Approved/Rejected/Cancelled | ❌ | |

## VISA CHANGE — Developer Corrections

| # | Item | Status | Note |
|---|---|---|---|
| VC1 | Capture abandoned Visa Change applications from the website | ❌ | `DRAFT_SERVICE_TYPES` already includes `VISA_CHANGE` (abandoned-draft system) — 🔍 needs a production check on why it's reportedly not capturing |
| VC2 | Remove the separate Reference ID; use Booking ID everywhere | 🔍 | Per CLAUDE.md, Booking ID = lead reference already (P07) — need to find where a second VC-specific reference still shows |
| VC3 | After quotation sent, stop re-asking for the passport/"team will validate" message; request only Admin-configured documents, nationality-specific, no repeats; staff can reject the initial Visa Copy | ❌ | |
| VC4 | WhatsApp bot: ask only for Visa Copy at the initial stage, not passport too | ❌ | |
| VC5 | Offline/manual VC leads: configured documents not showing in CRM; send lead details + upload-docs link | ❌ | |
| VC6 | Nationality filter in Document Configuration (Admin); per-nationality document requirements | ❌ | No `nationalityId` on `DocumentRequirement` yet — needs a schema change |
| VC7 | Show each passenger's visa expiry date separately, staff-editable | 🔍 | |
| VC8 | Package generation: hide Exit Completed/Add'l Docs/Applied to Embassy/Visa Decision before package; correct stage sequencing; passenger-wise Exit Completed / Partially Package Generated; block package without a PNR per passenger | ❌ | |
| VC9 | Don't show Visa Delivered/Rejected/Add'l Docs before "Applied" status | ❌ | Part of status-model redesign |
| VC10 | Cancelled booking blocks all further actions (On Hold, package, payment status, ticket, visa, RT delivery) | ❌ | |
| VC11 | Fix Visa Change serial-number generation (duplicates/incorrect resets) | 🔍 | Checked production: no duplicate `Lead.reference` anywhere in the table, no blank reference on a completed (non-draft) Visa Change lead, and the counter (`ReferenceCounter`/`nextLeadReference()`) is atomic/race-safe by design (P07). The one thing that could look "wrong": the monthly sequence is shared across all 6 services on purpose, so Visa Change numbers aren't contiguous (e.g. VC027, VC028, VC029 then next VC lead jumps ahead) — that's existing locked behaviour, not a bug. Need a concrete example booking/reference from the client to find an actual defect, same as C-X1. |
| VC12 | Additional documents: pick from Document Master List, show names in CRM, email with upload link, staff validates, then resubmit → Visa Decision; enforce the full sequence | ❌ | |
| VC13 | Confirmed quotation also visible inside Booking section (not just Quotation module) | ❌ | |
| VC14 | Passenger-wise partial Visa Upload in CRM | ❌ | |
| VC15 | Partial passenger cancellation/refund: auto-mark Cancelled, exclude from processing, revised quotation for remaining, passenger-wise refund | ⚠️ | Same shared passenger-outcome work as F7/RT6/OTB5 |
| VC16 | Cancelled/Refund-Pending booking blocks further actions; partial refund rejection lets processing resume only for unrefunded passengers | ❌ | |

## VISA EXTENSION — Developer Corrections

| # | Item | Status | Note |
|---|---|---|---|
| VE1 | After validating visas, notify customer with passenger-wise accepted/rejected + reason + expiry date, before quotation; block docs/processing for rejected passengers | ❌ | |
| VE2 | Remove the "pay within 24 hours" deadline message from VE quotation links; quotation email must show full passenger-wise details, not just name+link; "Quotation Approved" → "Quotation Selected" in WhatsApp; show per-passenger amount + combined total; pay for multiple together | ❌ | |
| VE3 | Don't block past dates on the staff/ops calendar for VC/VE | 🔍 | |
| VE4 | Mixed TripNexio-issued + externally-issued visas in one multi-passenger extension currently errors — fix to validate each passenger independently | ❌ | Real reported bug |
| VE5 | Per-passenger vendor selection + quotation amount, one consolidated email, combined payment | ❌ | |
| VE6 | Don't re-request documents already collected before the quotation | 🔍 | |
| VE7 | CRM Travel Date auto-filled from Applied Date for VE bookings (never blank) | ❌ | |
| VE8 | Partial cancellation: auto passenger-count update, no doc/processing for cancelled ones | ⚠️ | Shared passenger-outcome work |
| VE9 | Block "Applied to Embassy" before all docs validated; don't re-validate once-validated docs; download links for uploaded Visa/Passport; reject-before-expiry-entry; "Not accept" button dedup | ❌ | |
| VE10 | Block "Approved" without the Visa PDF uploaded; enforce Documents Validated → Expiry Date → Quotation → Payment → Applied → Approved/Rejected sequence; no "approved" notice before PDF; block cancel/refund post-approval | ❌ | |
| VE11 | Rejected/non-proceeding passenger → trigger refund + Track Refund link/button; bank-transfer secure-details option + status in portal; refund uses actual quoted/collected amount | ⚠️ | Shared passenger-outcome + bank-refund work |
| VE12 | Admin status-override to an earlier stage sends no auto customer notification; later-stage actions/status hidden until re-progressed; audit trail retained | ❌ | Generic override (P15) exists but this specific "no auto notification on override" rule isn't built |
| VE13 | Manual Lead: ask each passenger's passport number + visa expiry separately, shown per-passenger | 🔍 | CLAUDE.md says manual lead already asks passport numbers per passenger (E6); visa expiry per passenger on manual lead needs checking |

## NEW VISA — Developer Corrections

| # | Item | Status | Note |
|---|---|---|---|
| NV1 | Fix Visa Validity config (currently not working); clarify it's validity days not stay duration; enable/disable per product; field cleanup (Name/Days/Status only, drop Description) | ✅ | Fixed and deployed 1 Jan: Admin → Visa Validity Types had a free-text Description field that nothing ever displayed, instead of a numeric Days field (Visa Stay Type already had Days). Added `days`, backfilled every existing row (10/30/60/90/180) from its own name, dropped `description`. Enable/disable per product already worked (the product dropdown already filters to active types). |
| NV2 | Nationality-wise document config for all visa services; make WhatsApp bot + Manual Lead respect the same nationality/pricing rules the website already does | ⚠️ | Same underlying need as VC6 — one shared schema change |
| NV3 | Manual Lead payment links not delivering; fix delivery + Reshare Payment Link | ✅ | Root cause: `/api/leads/manual/route.ts` sent the lead's "request received" message *before* its Booking (and payment page link) existed, unlike every other intake route — the booking-aware resend that followed, once staff actually created the payment, was then silently dropped by the 2-minute duplicate-message guard, so the customer never got a working link. Fixed by deferring that notice the same way the website/WhatsApp intake routes already do (`deferLeadReceivedNotice`) for New Visa/OTB/Return Ticket manual leads. Reshare Payment Link ("Resend to customer" on the Lead/Booking page, `/api/payments/[id]/resend-link`) already existed from an earlier unit (16 Nov) and works correctly. |
| NV4 | Show document names + descriptions everywhere (Website/Bot/CRM) consistently | 🔍 | |
| NV5 | Notifications show actual Visa Category (not generic "New Visa"); show chosen processing category + expected completion from Admin TAT, consistently across confirmation/payment/later notifications | ❌ | |
| NV6 | Add Super Express as a third processing tier (alongside Normal/Express), Admin-configurable (enable/disable, TAT, extra price), shown only when enabled, own icon | ❌ | No `SUPER_EXPRESS` anywhere in code — net-new feature |
| NV7 | Country-wise extra fields (entry/exit airport, hotel address, entry/exit flight no./dates) — Admin enable/disable per country, shown only if enabled, saved to CRM/Booking | ❌ | |
| NV8 | Admin TAT supports days AND hours; Super Express needs hourly TAT like OTB; all TAT in IST + working hours/holiday calendar, not raw elapsed hours | ⚠️ | Working-calendar exists and OTB already does hourly TAT (P18); New Visa needs the same treatment + Super Express tier |
| NV9 | Calendar only allows picking a date if at least one processing category is available that date, consistently on Website/Bot/Manual Lead | ❌ | |
| NV10 | Abandoned-application capture from the basic-details step; fix duplicated service-details UI on Payment section | ⚠️ | NEW_VISA draft capture exists; the specific "captures even before contact step completes" + duplicate-UI bug need checking |
| NV11 | Country-wise setting: is parent/guardian info mandatory for under-18 applicants | ❌ | |
| NV12 | Lead POC must stay the original Sales POC after conversion to Booking; Booking gets its own separate Booking POC | 🔍 | CLAUDE.md doesn't document a separate Booking-POC concept — likely pending |
| NV13 | Fix parent/guardian passport validation (accepted an incorrect passport number in testing) | ❌ | Real reported bug |
| NV14 | Passenger-wise refund (Adult/Child fare-aware, never equal split, never exceed collected amount) | ⚠️ | Same passenger-wise-refund theme as F10/VC15/VE11 — one underlying fix across all services |
| NV15 | CRM status/action sequencing: hide Add'l Docs/Approved/Rejected before "Applied to Embassy"; no visa-PDF-less approval; no reject before applied; visa-vs-passport auto cross-check; backend enforcement, not just UI | ❌ | |
| NV16 | Partial cancellation: stop docs for cancelled passengers, hide Apply Visa for them, restrict further actions, don't affect active passengers' doc status | ⚠️ | Shared passenger-outcome work |

## CONSOLIDATED — Website, Leads, Status, Payment, Refund, Pricing, Admin, Notifications, Sales, Date/Time

### Website & URL structure
| # | Item | Status |
|---|---|---|
| C-W1 | Home Dashboard: remove right-side icons + "N" symbol, keep clean | ❌ |
| C-W2 | Service URLs → direct paths (`/visa`, `/flight`, no `/services/` prefix) | ❌ |
| C-W3 | Legal URLs → direct paths (`/privacy` not `/legal/privacy`) | ❌ |

### Leads & lead management
| # | Item | Status |
|---|---|---|
| C-L1 | "Other" service manual leads: amount entry, online/bank-transfer link, blank service-details column + country, no travel date, invoice from Lead, auto-convert to Booking on payment, Booking Completed w/ vendor+cost, invoice from Booking too | ❌ |
| C-L2 | Other Services: exactly 5 notifications (Request Received, Payment Request, Docs Required, Processing Started, Booking Completed) — no reminders | ❌ |
| C-L3 | Separate Return Date column on Lead/Booking Overview | ❌ |
| C-L4 | Fix test leads 11226VI033/034 wrongly showing as bookings in Customer Portal/Payments — unpaid leads must never show as bookings until real conversion | 🔍 | Checked both leads: a real (not seeded-test) customer, so `cleanup-test-data.ts` wouldn't catch them. Both have a real `Booking` row with `status=PENDING`, one with a ₹5 test `Payment` (also PENDING), one with none at all. Customer Portal already excludes `status=PENDING` bookings from My Bookings and the booking-detail page (`src/app/account/page.tsx`, `src/app/account/bookings/[id]/page.tsx`), and no customer-facing notification fires at booking-creation (`notifyNewBooking` is staff-only). CRM Bookings list shows them with a clear Pending/payment-status badge, by design, so staff can follow up unpaid attempts. Need to ask the client exactly where they saw this (which screen, logged in as whom) — the architecture creates a Booking row before payment on purpose (Quotation → Booking → Payment pipeline), so "never show as a booking until paid" may mean a bigger naming/visibility change, not a bug. |
| C-L5 | Remove Sub-Service feature entirely (Service Config, Assignment Rules, Dashboard, etc.) | ❌ | `SubService` model exists (P23) — this is a feature removal, not a bug |
| C-L6 | Remove "Cancelled" + manual "Payment Pending" from Lead statuses; Payment Pending auto-only | ❌ |
| C-L7 | Fix lead-source mapping (not everything shows as "Website"); keep only Admin-configured sources | 🔍 |
| C-L8 | Manual leads: allow editing existing lead/passenger details, remove separate "Add Passenger", show all details+payment options after creation | 🔍 |
| C-L9 | Preserve original Sales POC on conversion to Booking | 🔍 | Same as NV12 |
| C-L10 | Never auto-assign to Super Admin; per-staff on/off toggle for assignment; other modules keep their own rules | 🔍 | Auto-assign by workload exists (P22); "never Super Admin" + on/off toggle need checking |
| C-L11 | Capture abandoned leads for ALL services | ⚠️ | Exists for the 6 `DRAFT_SERVICE_TYPES`; "Other"/enquiry-type flows may not have it |
| C-L12 | Fix "User Not Responding" template (real service/country/reference/button, no random reference) | ❌ |
| C-L13 | Remove "Awaiting Quotation" filter, show all quotations in one list | ❌ |

### Serial number & reference management
| # | Item | Status |
|---|---|---|
| C-S1 | Verify historical serials before generating new ones (no resets/duplicates/random) | 🔍 | `ReferenceCounter` is race-safe by design (P07) — the VC-specific bug (VC11) suggests something broke this for one service |
| C-S2 | Every service's serial follows its configured format after the 2-digit service code | 🔍 |

### Status & action buttons
| # | Item | Status |
|---|---|---|
| C-A1 | Fix CRM Overview quick-action buttons (On Hold, Today's Tasks, Unqualified, Follow-up Due, Pending Docs, Pending Refunds) to open correct filtered records | ❌ |
| C-A2 | Service-based lead routing: complete SF/VC/VE forms → Operations directly; incomplete → Sales | ❌ |
| C-A3 | Status cleanup: remove outdated statuses/templates, no per-service duplicate status names for the same thing | ❌ | Core of the "Final Status List" redesign below |
| C-A4 | Admin status/template management redesign: show all active statuses + their templates, remove stale mappings, group by service/stage, full template↔status↔service mapping, no dev needed to add a status | ❌ | Big admin-UX project |
| C-A5 | "Booking Cancelled" for customer/booking cancellation pre-processing; separate "Flight Cancelled/Rescheduled by Airline" statuses | ❌ |
| C-A6 | Fix Visa/OTB decision status naming consistency; remove irrelevant New Visa statuses from unrelated filters | ❌ |
| C-A7 | Standardise "Take Action" dropdown alignment across Leads/Bookings | ❌ |
| C-A8 | Click Lead/Booking ID opens record (remove separate Open/View); add User Not Responding/On Hold/Applied/Sent-to-Airlines actions on Booking where valid | 🔍 |
| C-A9 | Remove manual Approved/Rejected/Cancel buttons on Booking — cancellation only via Initiate Refund | ❌ |
| C-A10 | Add "Extra Payment Requested"/"Extra Payment Collected" statuses, all services | ❌ |
| C-A11 | No "On Hold" once external processing started/delivered | ❌ |
| C-A12 | Per-tab search must stay on that tab, not redirect to Bookings | ❌ |
| C-A13 | Customer list: "Signed Up" / "Not Signed Up" column with icon | ❌ |

### Overview, tasks & follow-ups
| # | Item | Status |
|---|---|---|
| C-O1 | Fix Overview quick links (dup of C-A1) | ❌ |
| C-O2 | Sync document/task status between Booking/Documents/Overview; no pending-docs shown for delivered bookings | 🔍 |
| C-O3 | Documents Pending until ALL required docs uploaded, then auto "Uploaded"; validated-in-Booking syncs to Documents/Overview | 🔍 |
| C-O4 | Partial-cancellation document sync: exclude cancelled passengers from all doc-pending calcs | ⚠️ | Same shared passenger-outcome work as above |
| C-O5 | Auto-assign tasks/follow-ups to the right POC (Sales vs Ops); manual tasks too | 🔍 |
| C-O6 | Follow-up date as a table column + filter; new tasks show in Today's Tasks + email | 🔍 |
| C-O7 | On Hold creates/updates the task with the new expected date | 🔍 |
| C-O8 | Auto-assign complaints/escalations to authorised staff only | 🔍 |

### Booking & passenger management
| # | Item | Status |
|---|---|---|
| C-B1 | Cancellation/reschedule requests surface in the newest Bookings view | ❌ |
| C-B2 | Authorised staff can edit Travel Date from CRM | 🔍 |
| C-B3 | All passenger-level actions (docs/visa/ticket) work per-passenger; nothing further for cancelled ones | ⚠️ | Shared passenger-outcome work |
| C-B4 | Refund-approved passenger auto-updates everywhere, blocks further actions for them, others unaffected | ⚠️ | Same |
| C-B5 | After partial cancellation, active passengers keep their real stage (not reset) | ⚠️ | Same |
| C-B6 | Operations Booking shows passenger name/DOB/nationality/type/occupation/status/visa-expiry in its own PAX column | ❌ |
| C-B7 | Remove "reuse previous documents" entirely — always fresh upload (history stays in DB, just not offered) | ❌ | This reverses an existing feature (document/passenger reuse, P18) — needs explicit confirmation before removing |
| C-B8 | Fix Documents table column alignment (Passenger/Document/Replace/Download, no autofit) | ❌ |

### Documents & external processing
| # | Item | Status |
|---|---|---|
| C-D1 | Before external processing: Validated/Rejected(reason mandatory)/Pending + On Hold/User Not Responding only; cancellation via Initiate Refund only | ❌ |
| C-D2 | Overview shows only "Applied to Embassy"/"Sent to Airlines" as external-stage | ❌ |
| C-D3 | After embassy submission: remove On Hold/Not Responding/manual cancel/Initiate Refund from normal actions | ❌ |
| C-D4 | Post-submission additional docs → auto "Under Review" on upload, Validate/Reject available | ❌ |
| C-D5 | Multi-doc + multi-passenger selection → one consolidated notification; add missing VC/VE master-doc options | ❌ |
| C-D6 | Embassy Decision (NV/VC/VE: Approved/Rejected-reason-mandatory/Pending) vs Airline Decision (OTB: passenger-wise) kept separate | ❌ |
| C-D7 | Passenger-wise decisions recorded independently | ⚠️ | Shared passenger-outcome work |
| C-D8 | Visa PDF required before delivery-complete (not for OTB) | ❌ |
| C-D9 | Block "Partially Approved" unless ≥1 passenger actually approved | ❌ |
| C-D10 | Fix "Applied to Embassy" date/timestamp auto-capture, all services incl. VE | ❌ |

### Payment & bank transfer
| # | Item | Status |
|---|---|---|
| C-P1 | Manual lead payment = same customer-comms workflow as website | 🔍 | Same theme as F1.6/RT8/OTB7 — the delivery gap is fixed (NV3/C-P3) |
| C-P2 | Online + Bank Transfer switch, including post-quotation | 🔍 |
| C-P3 | Fix manual-lead payment-link delivery (WhatsApp+email) + CRM visibility; Offline Payment shouldn't vanish after link generation | ✅ | Same delivery root cause as NV3 (fixed there). Separately found and fixed: a Bank Transfer payment created on a Manual Lead (`createPendingBankTransferPayment`) never notified the customer at all (email+WhatsApp) — only the gateway path did; now both send the same payment-page link. CRM visibility (Lead/Booking page always shows the current pending payment, with Copy/Resend) and the Bank Transfer option itself already don't vanish after a gateway link is created — `PaymentLinkAction.tsx`'s "Switch to bank transfer"/"Switch to online link" button stays available on any unpaid payment. |
| C-P4 | Customer can switch payment method pre-completion + bank-transfer-savings banner | 🔍 |
| C-P5 | Bank Transfer in CRM sidebar w/ Approve/Reject + a tracking table (submissions/approvals/rejections/txn/reasons) | 🔍 | Bank-transfer approval exists (P03); dedicated sidebar/tracking table needs checking |
| C-P6 | Notify on slip requested/uploaded/approved/rejected | 🔍 |
| C-P7 | Auto payment-status update on approval — no manual "Check Status" needed | ❌ |
| C-P8 | Blue "Apply Coupon" button + fix external checkout UI | ❌ |

### Refund, cancellation & revenue
| # | Item | Status |
|---|---|---|
| C-R1 | Consistent full/partial cancellation rules (partial = specific passengers only) | ❌ |
| C-R2 | Disable refund actions post-delivery, all services | 🔍 |
| C-R3 | Approved refund auto-updates status everywhere, no extra Check Status click | ❌ |
| C-R4 | Rejected refund restores the pre-request status | ❌ |
| C-R5 | Partial refund keeps remaining passengers' real workflow status | ⚠️ | Shared passenger-outcome work |
| C-R6 | Refund calc never equal-split; never exceeds the passenger's actual collected amount | ⚠️ | Core theme across F10/VC15/VE11/NV14 — **this is one underlying engine fix, not six separate ones** |
| C-R7 | Manual bank-transfer refund: Txn Number + Date + Amount entry, confirm transfer | ⚠️ | Fields exist (`bankTransactionRef/Date`); flow/UI needs checking |
| C-R8 | Refund history keeps manual-refund txn details for audit | 🔍 |
| C-R9 | Partial-cancellation invoice auto-updates (remove cancelled pax, recalc count/amount/GST) | ❌ |
| C-R10 | Cancellation template names the cancelled passenger(s) | ❌ |
| C-R11 | Correct revenue/GST on full+partial cancellation (deduct refunded + its GST) | ❌ |
| C-R12 | Include additional collected amounts in Sales Price in P&L | ❌ |

### Quotation & pricing
| # | Item | Status |
|---|---|---|
| C-Q1 | Manual-lead coupon: one Create + one Apply flow (remove duplicates) | 🔍 |
| C-Q2 | Coupon usage tracking: which POC created/used, when; align date-filter+Export in one row | ❌ | No `createdByUserId`/`usedByUserId` found on Coupon — schema gap |
| C-Q3 | Trim pricing-edit fields (remove unused Visa Fees/Add'l Charge/Govt Fee/Airline Cost/Price-Valid-Until where N/A); consolidated Adult/Child × Normal/Express/Super Express table | ❌ |
| C-Q4 | One visa-pricing form holds multiple prices per product (Adult/Child × tiers); separate form per product/nationality | ❌ |
| C-Q5 | Service Config: Country + Product Type filters; fix incomplete product names in pricing | 🔍 |
| C-Q6 | Remove "price validity" fields everywhere | ❌ |
| C-Q7 | Pricing Dashboard: one consolidated Visa+OTB+RT view (cost/sell/margin/active + filters) | ⚠️ | Pricing Dashboard exists (P23/P18) but not consolidated across all 3 this way |
| C-Q8 | One-form OTB vendor rates across all airlines per vendor | 🔍 |
| C-Q9 | One-form Return Ticket vendor rates incl. 20-day before/after per vendor | 🔍 |
| C-Q10 | Same consolidated overview format for OTB/RT as Visa | ❌ |
| C-Q11 | Show additional charges under Vendor/Airline Fee, not Service Fee | 🔍 |

### Admin & system configuration
| # | Item | Status |
|---|---|---|
| C-AD1 | Standardise master-list controls to Enable/Disable + Edit + small Delete everywhere | 🔍 |
| C-AD2 | Remove placeholder/dev text from Admin/CRM; "Admin" → "System Administrator" where shown | ❌ |
| C-AD3 | Expense section: Created-By + date filters, Edit/Delete icons, Party Name + GST Number fields, role-based add/edit/delete permission, full audit history (old/new values) | ❌ | Expense model exists (P25) — these specific additions are new |
| C-AD4 | Template filters by Service/Country/Status in both Service Config + Template sections | 🔍 | Template filters exist (M4, 16 Nov) — Country filter specifically needs checking |
| C-AD5 | Keep internal notification groups (New Staff/Reports/Complaints) separate; remove stale group mappings | 🔍 |
| C-AD6 | Admin can edit all customer/internal Email+WhatsApp templates incl. pre/post-payment terms | ✅/🔍 | Notification Templates Admin page already does most of this — verify "pre/post-payment terms" specifically |
| C-AD7 | All external+internal templates visible/editable in Admin | 🔍 |
| C-AD8 | Admin can configure reminder scheduling | 🔍 | Reminder on/off + schedule panel exists (M4) — exact scheduling granularity needs checking against the new automation spec below |

### Notifications & communication / Sales tracker / Refund-audit-search / Date-time
| # | Item | Status |
|---|---|---|
| C-N1 | Sidebar alert highlights on new Quotations/Bookings/Refunds/Tasks/Follow-ups/Complaints/Enquiries/WhatsApp Chats/SLA/Support | 🔍 | Staff notifications exist (P22); per-module sidebar highlight dots need checking |
| C-N2 | Templates always show correct service/country/reference/button | 🔍 |
| C-T1 | Sales Tracker: Admin sets per-POC targets by **service quantity** (visas, tickets), not revenue | ⚠️ | `SalesTracker` page/API/component already exist — but target is currently `targetConverted`+`targetRevenue`, not per-service-quantity. Needs rework, not a from-scratch build |
| C-T2 | Monthly targets persist until Admin changes them (no monthly re-entry) | 🔍 |
| C-T3 | Show target + actual-processed + cancelled-passenger-count + performance in both Admin and Sales POC CRM; cancelled passengers excluded from "processed" | 🔍 |
| C-RA1 | Refund table: Status and Action Button in separate columns, no duplicate Gateway ID/remarks; fix auto refund-status processing | ❌ |
| C-RA2 | Quick Booking Search inside Live Activity/OCR Monitor/Audit/Tasks/Follow-ups/Documents/Refunds/Invoices/Payments | ❌ |
| C-RA3 | OCR cross-check before delivery (flight: name/date/flight no.; visa: name/passport/gender/DOB/POB) | ⚠️ | `src/lib/ocr/cross-check.ts` exists — need to confirm it's wired in as a hard pre-delivery gate, not just a side display |
| C-DT1 | All dates/timestamps standardised to IST; fix MIS date mismatches | 🔍 |
| C-DT2 | Remove "spinning"/animated number displays on scroll — stable static values | 🔍 | Likely a `framer-motion` counter animation somewhere in Admin/CRM stat tiles |

### Trailing un-numbered items (booking/refund/invoice calc corrections, automation rewrite, "other services" templates, email responsive design, status-mapping final pass, admin template management)

| # | Item | Status |
|---|---|---|
| C-X1 | Show actual PAX count on invoice (not an off-by-one quantity bug) | ✅ | Root cause found from the client's 1 Jan invoice screenshot (booking 11226VI024, 2 pax, invoice showed Qty 1): whenever a service has an Admin-configured invoice service fee, `configuredFeeLines()` (`src/lib/invoices/invoice-document.ts`) combined the whole service fee into one line hard-coded to Qty 1, discarding the real per-passenger breakdown. Fixed to use the booking's/lead's actual passenger count as Qty (an extra/fare-diff payment stays Qty 1, it's a one-off charge); a partial cancellation now also drops that Qty to the remaining travellers (`src/lib/invoices/revise-for-cancellation.ts`). Invoices render on demand from stored data (not cached), so this is correct immediately on deploy for every past and future invoice — no data correction needed. |
| C-X2 | Passenger-wise refund using actual Adult/Child fare (same engine fix as C-R6) | ⚠️ | |
| C-X3 | Staff can manually edit a calculated refund amount; no remarks forced on edited/partial invoices | ❌ |
| C-X4 | Manual invoice button for Other Services (name/mobile/email/vendor/description/vendor fee/service fee/GST) | ❌ |
| C-X5 | Gateway fee in P&L: uncollected fee = our expense; fee not returned on a refund = our loss; refund never an expense; coupons ARE an expense | ❌ |
| C-X6 | Partial cancellation auto-revises invoice/GST/vendor-liability/P&L for remaining passengers; "Partially Cancelled" only when passengers (not just money) are cancelled; active passengers restored to correct status after | ⚠️ | Shared passenger-outcome/refund-engine work |
| C-X7 | Customer-initiated change = new invoice; everything else = revise existing invoice | ❌ |
| C-X8 | **Automation rewrite** — payment reminders per service (VC/VE: every 2h same-day till 6pm; NV/OTB/RT: max 1/day for 5 days or till travel date), Flight quote reminders (30-min expiry, 10-min then 20-min then every 10 min), document reminders (once daily 12pm, no dupes), abandoned-lead reminders (own template, 5 days/travel-date cap, Complete Booking button), stop-all-on-payment/cancel/lost/close, remove duplicate/obsolete automations, Admin can edit schedules live | ❌ | This replaces the current automation cadence (P26 jobs) with a materially different schedule — a project of its own |
| C-X9 | Daily/weekly MIS reports: Sales/Service-wise-Sales/Operations/Financial-Summary by POC, no "Item" wording (use "Booking") | ⚠️ | MIS reports exist (P25) — this wants a simplified, POC-oriented redesign |
| C-X10 | Upsell-link click creates an Abandoned/Unpaid Lead (no Task/Follow-up) | 🔍 | Cross-sell/upsell exists (P15) — the "creates its own lead" behaviour needs checking |
| C-X11 | Other Services: exactly 5 notifications (dup of C-L2) | ❌ |
| C-X12 | Highlighted, Admin-editable "important info/disclaimer" block per service (distinct background/font) | ✅/🔍 | `delivery-blocks.ts` (F1.4) already does Important/Disclaimer styling for delivery emails — check it covers every service page, not just delivery emails |
| C-X13 | Responsive email templates — separate desktop/mobile layout (currently mobile layout shows on desktop too) | ❌ | Real reported rendering bug |
| C-X14 | Email footer "Need Support?" — Phone/WhatsApp/Email/Website as 4 aligned clickable icons (not text links) | 🔍 |
| C-X15 | Full status/notification mapping pass — correct names (e.g. "Booking Cancelled" not "Cancelled"), common statuses without per-service duplicates, one WhatsApp+Email template per customer-facing status, internal-only statuses never notify customers, one shared "User Not Responding"/"Booking On Hold" per correct stage, Admin manages name/label/sequence/auto-manual/template/links without a developer | ❌ | This is the single biggest item in the whole doc — effectively supersedes/absorbs C-A3/C-A4/C-D6 and the 6 "Final Status List" tables below |
| C-X16 | Full Admin template-management redesign (group by service/category/status, filters, remove dupes) | ❌ | Same project as C-AD6/C-AD7/C-A4 |

## Final Status Lists (per-service redefinition)

The doc gives a complete target status list for **Visa (New Visa), Visa Change, Visa Extension,
Flight Ticket, Return Ticket, and OTB** — each with CRM status, Customer label, Auto/Manual, and
Reuse/New, plus notification rules. This is not a list of individual bugs; it's the target shape
every service's status engine should end up matching. Practically, this *is* item C-X15/C-A3/C-A4
done — once the common status/notification model is rebuilt, these six tables are what it should
produce. **Status: ❌ not started** — this is the architectural piece almost everything else in this
tracker (refunds, cancellations, notifications, Admin status management) ultimately depends on.

## UI Consistency, Icons & Alignment (9 reference screenshots in the doc)

Confirmed **do-not-touch**: Tasks, Documents, Live Activity, OCR Monitor (client says these are
already correct). Everything else: standardise Search/Refresh icons, align Reports calendar
filters, follow the 9 attached screenshots for spacing/button sizing. **Status: ❌ not started** —
I haven't extracted/reviewed the 9 screenshots yet; will do that when this item comes up.

---

## What this means practically

- A handful of items above are genuinely close to done (RT1, F10.C, VC2, F1.4, OTB8-partial,
  C-X12-partial) — quick to verify and tick off.
- A large cluster of "passenger-wise, never equal-split" refund/cancellation items (F10, F7, VC15,
  VE11, VE8, NV14, NV16, C-R5, C-R6, C-B3-5, C-D7, C-O4) are really **one underlying engine change**
  (a real per-passenger refund/cancellation model), not ten separate fixes. Same for the
  "manual-lead payment method" item, which repeats verbatim in 4 places (F1.6, RT8, OTB7, C-P1).
- The status/notification redesign (C-X15, C-A3, C-A4, the 6 Final Status Lists) is the largest
  single piece and almost everything else touches it.
- Several items are genuine, narrow, reported **bugs** (F11.B vendor-cost-after-payment on booking
  11226FL010, VC11 serial numbers, NV1 Visa Validity, NV3/C-P3 manual-lead payment links, C-L4 test
  leads showing as bookings, RT1's "payment receipt upload missing" sibling OTB1, C-X1 invoice PAX
  count, C-X13 email responsiveness) that are worth fixing fast regardless of the bigger redesign.
- C-B7 (remove document/passenger reuse) **reverses an existing, deliberately-built feature** — flag
  this to the client before removing it, in case it was requested without realising it undoes P18.
