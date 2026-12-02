# WhatsApp templates to submit to Meta (2 Dec 2026)

123 templates: 30 new, 33 changed, 60 same as the October list. This replaces the 20 October list. Spreadsheet: `META_WHATSAPP_TEMPLATES_02DEC.csv`.

Submit each in Meta Business Manager → WhatsApp Manager → Message templates with the exact name, body and button below. After approval open Admin → Notification Templates → that event (WhatsApp) and enter the name in "Meta template name", language `en`.

**How to fill the Meta form**
1. Category as written on each template (Utility or Marketing) → Default. Language English. Type of variable: **Number**. No header.
2. Body: the text below exactly. Each variable is used once.
3. Variable samples: the "Sample values" below, in the same order.
4. Button (when listed): Visit website → button text → URL type **Dynamic** → `https://tripnexio.com/` (Meta adds {{1}}) → sample `https://tripnexio.com/track`.

**If you change a text in Meta:** keep the same variables in the same order and number, and keep the button as listed, otherwise the message fails. Any other wording can be changed freely.

**Do not submit** (no longer used; delete them in Meta if already submitted): `ext_02_wa`, `ext_08_wa`, `ext_12_wa`, `ext_13_wa`, `ext_21_wa`, `ext_22_wa`, `nv_additional_documents_submitted_wa`, `nv_documents_required_wa`, `nv_refund_completed_wa`, `nv_user_not_responding_wa`, `otb_04_documents_received_wa`, `otb_07_additional_documents_received_wa`, `otb_08_additional_documents_validated_wa`, `otb_09_additional_documents_submitted_wa`, `otb_17_refund_pending_wa`, `otb_18_refund_completed_wa`, `otb_19_cancelled_and_refunded_wa`, `rvt_documents_uploaded_wa`, `rvt_refund_completed_wa`, `rvt_refund_pending_wa`, `sf_21_wa`, `sf_23_wa`, `sf_24_wa`, `sf_25_wa`, `sf_29_wa`, `vc_additional_documents_submitted_wa`, `vc_documents_required_wa`, `vc_refund_completed_wa`


## New Visa

### `nv_additional_documents_required_wa`
- Event: `NV_ADDITIONAL_DOCUMENTS_REQUIRED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = passenger_name, {{5}} = required_documents, {{6}} = additional_document_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = Passport copy, {{6}} = Passport copy
- Button: URL button "Submit Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

The embassy/immigration authority has requested the following additional documents for your New Visa application:
Booking ID: {{2}}
Country: {{3}}
Passenger: {{4}}
Required: {{5}}
Reason: {{6}}

Team TripNexio
```

### `nv_applied_to_embassy_wa`
- Event: `NV_APPLIED_TO_EMBASSY` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = country_name, {{3}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = United Arab Emirates, {{3}} = 11226VI001
- Button: URL button "Track Application" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your visa application for {{2}} has been submitted to the relevant embassy/authority.
Booking ID: {{3}}
We'll update you when more information is available.
```

### `nv_cancellation_requested_wa`
- Event: `NV_CANCELLATION_REQUESTED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = cancellation_passenger_names
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We've received your cancellation request for booking {{2}}.
Country: {{3}}
Passenger(s): {{4}}
Cancellation is under review. If approved, any eligible refund will follow the applicable refund policy and approval.
```

### `nv_cancelled_wa`
- Event: `NV_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = cancelled_passenger_names, {{5}} = refund_id, {{6}} = currency, {{7}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = RFD-1001, {{6}} = INR, {{7}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your New Visa booking {{2}} has been cancelled.
Country: {{3}}
Cancelled passenger(s): {{4}}
Any eligible refund will be processed according to the applicable refund policy and approval.
Refund ID: {{5}} · Amount: {{6}} {{7}}

Team TripNexio
```

### `nv_country_request_payment_pending_wa`
- Event: `NV_COUNTRY_REQUEST_PAYMENT_PENDING` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = country_name, {{3}} = application_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = United Arab Emirates, {{3}} = 11226VI001
- Button: URL button "Complete Payment" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Thanks for choosing TripNexio!

Your New Visa {{2}} request has been received. Please complete your payment to proceed.

Application ID: {{3}}

If you have already paid, please disregard this message.
```

### `nv_documents_pending_wa`
- Event: `NV_DOCUMENTS_PENDING` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = passenger_name, {{5}} = required_documents
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = Passport copy
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Please upload the following required documents for your New Visa booking:
Booking ID: {{2}}
Country: {{3}}
Passenger: {{4}}
Please upload: {{5}}

Team TripNexio
```

### `nv_documents_validated_wa`
- Event: `NV_DOCUMENTS_VALIDATED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your documents have been validated for booking {{2}} ({{3}}). This is not visa approval. We'll update you on the next stage.
```

### `nv_on_hold_wa`
- Event: `NV_ON_HOLD` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = hold_reason, {{5}} = hold_next_action
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Photo is not clear, {{5}} = Hold next action
- Button: URL button "View Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your New Visa application is on hold.
Booking ID: {{2}}
Country: {{3}}
Reason: {{4}}
Next step: {{5}}

Team TripNexio
```

### `nv_partial_approval_wa`
- Event: `NV_PARTIAL_APPROVAL` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = approved_passenger_names, {{5}} = other_passenger_outcomes
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = Rahul Sharma
- Button: URL button "Download Visa" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa approval update for booking {{2}} ({{3}}).
Approved passenger(s): {{4}}
Other outcomes: {{5}}

You can also download available visa files from your TripNexio account.
```

### `nv_partial_cancellation_wa`
- Event: `NV_PARTIAL_CANCELLATION` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = cancelled_passenger_names, {{5}} = other_passenger_outcomes, {{6}} = refund_id, {{7}} = currency, {{8}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = Rahul Sharma, {{6}} = RFD-1001, {{7}} = INR, {{8}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Partial cancellation confirmed for booking {{2}}.
Country: {{3}}
Cancelled passenger(s): {{4}}
Other outcomes: {{5}}
Any eligible refund is subject to refund policy and approval.
Refund ID: {{6}} · Amount: {{7}} {{8}}

Team TripNexio
```

### `nv_payment_received_wa`
- Event: `NV_PAYMENT_RECEIVED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = passenger_count
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = 2
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Thanks for choosing TripNexio! Your New Visa Payment has been received.
Booking ID: {{2}}
Country: {{3}}
Passengers: {{4}}
We'll update you when there is a next step.
```

### `nv_visa_approved_wa`
- Event: `NV_VISA_APPROVED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = approved_passenger_names
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma
- Button: URL button "Download Visa" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Good news! Your visa is approved.
Booking ID: {{2}}
Country: {{3}}
Passenger(s): {{4}}

You can also download it from your TripNexio account.
Please verify it against the passport and report any spelling, visa type or other discrepancy within 24 hours. Full travel instructions and disclaimer are in your email.
```

### `nv_visa_rejected_wa`
- Event: `NV_VISA_REJECTED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = rejected_passenger_names, {{5}} = rejection_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma, {{5}} = Photo is not clear
- Button: URL button "View Details" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa application decision for booking {{2}} ({{3}}).
Rejected passenger(s): {{4}}
Reason: {{5}}
Please contact TripNexio support if you need assistance.
```


## Visa Extension

### `ext_01_wa`
- Event: `EXT_01` · Category: Utility · Changed
- Variables: {{1}} = lead_id
- Sample values: {{1}} = 11226VE001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
We've received your Visa Extension request. Reference: {{1}}.

Team TripNexio
```

### `ext_03_wa`
- Event: `EXT_03` · Category: Utility · Changed
- Variables: {{1}} = verified_customer_safe_reason
- Sample values: {{1}} = Photo is not clear
- Button: URL button "Contact Support" → https://tripnexio.com/{{1}}

```
We're unable to proceed with your Visa Extension request. Reason: {{1}}.

Team TripNexio
```

### `ext_04_wa`
- Event: `EXT_04` · Category: Utility · Changed
- Variables: {{1}} = total_amount
- Sample values: {{1}} = 2,500
- Button: URL button "Review Quotation" → https://tripnexio.com/{{1}}

```
Your Visa Extension quotation is ready. Total: {{1}}.

Team TripNexio
```

### `ext_05_wa`
- Event: `EXT_05` · Category: Utility · Same as October
- Variables: none
- Sample values: none
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Your Visa Extension quotation is approved.
```

### `ext_06_wa`
- Event: `EXT_06` · Category: Utility · Changed
- Variables: {{1}} = total_amount
- Sample values: {{1}} = 2,500
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Payment is pending for your Visa Extension. Total: {{1}}.

Team TripNexio
```

### `ext_07_wa`
- Event: `EXT_07` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Payment received for your Visa Extension. Booking ID: {{1}}. We'll update you as processing progresses.
```

### `ext_09_wa`
- Event: `EXT_09` · Category: Utility · Same as October
- Variables: none
- Sample values: none
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Your Visa Extension application has been submitted. Approval and timing depend on the authority.
```

### `ext_10_wa`
- Event: `EXT_10` · Category: Utility · Same as October
- Variables: {{1}} = verified_customer_safe_reason
- Sample values: {{1}} = Photo is not clear
- Button: URL button "Contact Support" → https://tripnexio.com/{{1}}

```
Immigration has not accepted your Visa Extension request. Reason: {{1}}. Refund eligibility is reviewed separately.
```

### `ext_11_wa`
- Event: `EXT_11` · Category: Utility · Changed
- Variables: {{1}} = passenger_name, {{2}} = requested_items
- Sample values: {{1}} = Rahul Sharma, {{2}} = Passport copy
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Additional documents required for {{1}}: {{2}}.

Team TripNexio
```

### `ext_14_wa`
- Event: `EXT_14` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = approved_passengers, {{3}} = pending_or_not_approved_passengers
- Sample values: {{1}} = 11226VI001, {{2}} = Rahul Sharma, {{3}} = Rahul Sharma
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Partial approval for {{1}}. Approved: {{2}}. Other applicants: {{3}}.

Team TripNexio
```

### `ext_15_wa`
- Event: `EXT_15` · Category: Utility · Same as October
- Variables: none
- Sample values: none
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Your Visa Extension has been approved. We'll share the copy once received and verified.
```

### `ext_16_wa`
- Event: `EXT_16` · Category: Utility · Changed
- Variables: {{1}} = verified_customer_safe_reason_or_authority_provided_no_reason
- Sample values: {{1}} = Photo is not clear
- Button: URL button "Contact Support" → https://tripnexio.com/{{1}}

```
Your Visa Extension request was rejected. {{1}}

Team TripNexio
```

### `ext_17_wa`
- Event: `EXT_17` · Category: Utility · Changed
- Variables: {{1}} = verified_customer_safe_reason
- Sample values: {{1}} = Photo is not clear
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Your Visa Extension request is on hold. Update: {{1}}.

Team TripNexio
```

### `ext_18_wa`
- Event: `EXT_18` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
We received your cancellation request for {{1}}. Cancellation is not final until confirmed.
```

### `ext_19_wa`
- Event: `EXT_19` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = cancelled_passengers_or_items, {{3}} = remaining_passengers_or_items, {{4}} = refund_id, {{5}} = currency, {{6}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = Rahul Sharma, {{3}} = Rahul Sharma, {{4}} = RFD-1001, {{5}} = INR, {{6}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Booking {{1}} is partially cancelled. Cancelled: {{2}}. Remaining: {{3}}.
Refund ID: {{4}} · Amount: {{5}} {{6}}

Team TripNexio
```

### `ext_20_wa`
- Event: `EXT_20` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = refund_id, {{3}} = currency, {{4}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = RFD-1001, {{3}} = INR, {{4}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Your Visa Extension booking {{1}} has been cancelled. Any refund is reviewed separately.
Refund ID: {{2}} · Amount: {{3}} {{4}}

Team TripNexio
```

### `ext_documents_pending_wa`
- Event: `EXT_DOCUMENTS_PENDING` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = passenger_name, {{4}} = required_documents
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Passport copy
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Please upload the following required documents for your Visa Extension:
Booking ID: {{2}}
Passenger: {{3}}
Please upload: {{4}}

Team TripNexio
```


## Visa Change

### `vc_additional_documents_required_wa`
- Event: `VC_ADDITIONAL_DOCUMENTS_REQUIRED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = affected_passenger_names, {{4}} = additional_document_list, {{5}} = customer_safe_request_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Passport copy, {{5}} = Photo is not clear
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Additional documents are required for Visa Change booking {{2}}. Passenger(s): {{3}}. Documents: {{4}}. Details: {{5}}. Please submit securely using the button below.
```

### `vc_applied_to_embassy_wa`
- Event: `VC_APPLIED_TO_EMBASSY` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your Visa Change application has been submitted. Booking ID: {{2}}. We'll notify you when there is a verified update. Decisions remain subject to the relevant authorities.
```

### `vc_cancellation_requested_wa`
- Event: `VC_CANCELLATION_REQUESTED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We've received your cancellation request for Visa Change booking {{2}}. It is under review and is not final until confirmed. Any eligible refund is subject to policy and approval.
```

### `vc_cancelled_wa`
- Event: `VC_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = refund_id, {{4}} = currency, {{5}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = RFD-1001, {{4}} = INR, {{5}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa Change booking {{2}} has been cancelled. Any eligible refund is subject to the applicable refund policy and approval.
Refund ID: {{3}} · Amount: {{4}} {{5}}

Team TripNexio
```

### `vc_documents_pending_wa`
- Event: `VC_DOCUMENTS_PENDING` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = affected_passenger_names, {{4}} = required_document_list
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Passport copy
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Following documents are required for Visa Change booking {{2}}. Passenger(s): {{3}}. Documents: {{4}}. Please upload them securely using the button below.
```

### `vc_documents_validated_wa`
- Event: `VC_DOCUMENTS_VALIDATED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your Visa Change documents have been validated. Booking ID: {{2}}. We'll update you when the next confirmed stage is reached. This is not visa approval.
```

### `vc_exit_completed_wa`
- Event: `VC_EXIT_COMPLETED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = passenger_names
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

The exit step for Visa Change booking {{2}} is completed. Passenger(s): {{3}}. The next step is preparing your application for submission.
```

### `vc_new_wa`
- Event: `VC_NEW` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = application_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Thanks for choosing TripNexio! We've received your Visa Change request. Application ID: {{2}}. Our team will review it and update you when your quotation is ready.
```

### `vc_on_hold_wa`
- Event: `VC_ON_HOLD` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = affected_passenger_names, {{4}} = customer_safe_hold_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Photo is not clear
- Button: URL button "View Details" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa Change booking {{2}} is temporarily on hold. Passenger(s): {{3}}. Reason/next step: {{4}}. We'll update you when the status changes.
```

### `vc_package_generated_wa`
- Event: `VC_PACKAGE_GENERATED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = passenger_names
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma
- Button: URL button "Download Package" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your Visa Change package is ready. Booking ID: {{2}}. Passenger(s): {{3}}.

Team TripNexio
```

### `vc_paid_wa`
- Event: `VC_PAID` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}}, Thanks for choosing TripNexio! Your Visa Change booking is received and payment is confirmed. Booking ID: {{2}}. Please check your email for the invoice and next steps.
```

### `vc_partially_cancelled_wa`
- Event: `VC_PARTIALLY_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = cancelled_passenger_names, {{4}} = active_passenger_names, {{5}} = refund_id, {{6}} = currency, {{7}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Rahul Sharma, {{5}} = RFD-1001, {{6}} = INR, {{7}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa Change booking {{2}} has been partially cancelled. Cancelled: {{3}}. Still active: {{4}}. Any eligible refund is subject to policy and approval.
Refund ID: {{5}} · Amount: {{6}} {{7}}

Team TripNexio
```

### `vc_payment_pending_wa`
- Event: `VC_PAYMENT_PENDING` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = application_id, {{3}} = currency, {{4}} = total_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = INR, {{4}} = 2,500
- Button: URL button "Complete Payment" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Reminder: payment for your Visa Change request is pending. Application ID: {{2}}. Amount due: {{3}} {{4}}. Please complete payment using the secure button below. If already paid, please disregard this reminder.
```

### `vc_quotation_approved_wa`
- Event: `VC_QUOTATION_APPROVED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = application_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Proceed to Payment" → https://tripnexio.com/{{1}}

```
Hi {{1}}, Your Visa Change quotation is approved. Application ID: {{2}}. Please complete payment using the secure button below. Booking confirmation follows successful payment.
```

### `vc_quotation_sent_wa`
- Event: `VC_QUOTATION_SENT` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = application_id, {{3}} = quotation_id, {{4}} = currency, {{5}} = total_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = 11226VC001, {{4}} = INR, {{5}} = 2,500
- Button: URL button "Review Quotation" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your Visa Change quotation is ready. Application ID: {{2}}. Reference: {{3}}. Total: {{4}} {{5}}. Please review the package, charges, validity and refund terms.
```

### `vc_visa_approved_wa`
- Event: `VC_VISA_APPROVED` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = country_name, {{4}} = approved_passenger_names
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = United Arab Emirates, {{4}} = Rahul Sharma
- Button: URL button "Download Visa" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Good news! Your visa is approved.
Booking ID: {{2}}
Country: {{3}}
Passenger(s): {{4}}

You can also download it from your TripNexio account.
Please verify it against the passport and report any spelling, visa type or other discrepancy within 24 hours. Full travel instructions and disclaimer are in your email.
```

### `vc_visa_approved_partial_applicants_wa`
- Event: `VC_VISA_APPROVED_PARTIAL_APPLICANTS` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = approved_passenger_names, {{4}} = other_passenger_outcomes
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Rahul Sharma
- Button: URL button "Download Approved Visa(s)" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa approval update for Visa Change booking {{2}}. Approved passenger(s): {{3}}. Other passenger outcome(s): {{4}}. Please check each visa against the matching passport and report discrepancies within 24 hours. Full disclaimer is in your email.
```

### `vc_visa_rejected_wa`
- Event: `VC_VISA_REJECTED` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = rejected_passenger_names, {{4}} = customer_safe_rejection_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Photo is not clear
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Visa application update for booking {{2}}: the application for {{3}} was rejected. Reason, if available: {{4}}.

Team TripNexio
```


## Flight Special Fare

### `sf_01_wa`
- Event: `SF_01` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = origin, {{4}} = destination, {{5}} = passenger_count, {{6}} = travel_date
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = DEL, {{4}} = DXB, {{5}} = 2, {{6}} = 15 Dec 2026, 6:00 PM
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We've received your TripNexio special fare request {{2}} for {{3}} → {{4}} ({{5}} PAX) on {{6}}. Our team will review it and update you if a suitable fare is available.
```

### `sf_02_wa`
- Event: `SF_02` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = origin, {{3}} = destination, {{4}} = passenger_count, {{5}} = travel_date, {{6}} = itinerary_summary, {{7}} = currency, {{8}} = quoted_amount, {{9}} = quote_expiry_time
- Sample values: {{1}} = Rahul Sharma, {{2}} = DEL, {{3}} = DXB, {{4}} = 2, {{5}} = 15 Dec 2026, 6:00 PM, {{6}} = IndiGo 6E1461, DEL to DXB, {{7}} = INR, {{8}} = 2,500, {{9}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Review Quotation" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your special fare quotation is ready.
Route: {{2}} → {{3}} ({{4}} PAX) | Date: {{5}}
Itinerary: {{6}}
Total: {{7}} {{8}}
Valid until: {{9}}
Fare is subject to final availability. Payment must be completed before expiry; payment does not confirm ticket issuance.
```

### `sf_03_wa`
- Event: `SF_03` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = itinerary_summary, {{3}} = airline_flight_number, {{4}} = passenger_count, {{5}} = currency, {{6}} = quoted_amount, {{7}} = quote_expiry_time
- Sample values: {{1}} = Rahul Sharma, {{2}} = IndiGo 6E1461, DEL to DXB, {{3}} = 6E1461, {{4}} = 2, {{5}} = INR, {{6}} = 2,500, {{7}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Continue to Payment" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Flight option selected successfully — thank you. Our team will review your selection and proceed with the booking.

Selected flight: {{2}}
Airline / flight no.: {{3}}
Passengers: {{4}} PAX
Total: {{5}} {{6}}
Please complete payment before {{7}}.

Team TripNexio
```

### `sf_04_wa`
- Event: `SF_04` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = quote_expiry_time, {{4}} = currency, {{5}} = quoted_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = 15 Dec 2026, 6:00 PM, {{4}} = INR, {{5}} = 2,500
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Reminder: quotation {{2}} expires at {{3}}. Amount: {{4}} {{5}}. Please pay before expiry if you wish to proceed.
```

### `sf_05_wa`
- Event: `SF_05` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "New Quotation" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your quotation {{2}} has expired and the fare is no longer guaranteed. Request a fresh quotation if you'd like us to check again.
```

### `sf_06_wa`
- Event: `SF_06` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We've received your request for an updated quotation for {{2}}. Our team will review current options and update you.
```

### `sf_07_wa`
- Event: `SF_07` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = currency, {{4}} = amount_due, {{5}} = quote_expiry_time
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = INR, {{4}} = 2,500, {{5}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Complete Payment" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Quotation {{2}} is awaiting payment. Amount: {{3}} {{4}}. Payment must be completed before {{5}}.

Team TripNexio
```

### `sf_08_wa`
- Event: `SF_08` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = currency, {{4}} = paid_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = INR, {{4}} = 2,500
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Payment received for {{2}}: {{3}} {{4}}. We'll check final availability now. Your ticket has not yet been issued.
```

### `sf_09_wa`
- Event: `SF_09` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = origin, {{3}} = destination, {{4}} = passenger_count, {{5}} = travel_date
- Sample values: {{1}} = Rahul Sharma, {{2}} = DEL, {{3}} = DXB, {{4}} = 2, {{5}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We're checking final availability for {{2}} → {{3}} ({{4}} PAX) on {{5}}. Your ticket is not yet issued.
```

### `sf_10_wa`
- Event: `SF_10` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = missing_documents_list, {{4}} = passengers_requiring_documents
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Passport copy, {{4}} = Rahul Sharma
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Documents required for {{2}}:
{{3}}
Passengers: {{4}}
Please upload clear, valid copies.
```

### `sf_11_wa`
- Event: `SF_11` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Documents for booking {{2}} have been validated. We'll continue processing and update you.
```

### `sf_12_wa`
- Event: `SF_12` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Booking {{2}} has been sent to the airline for processing. The ticket has not yet been issued.
```

### `sf_13_wa`
- Event: `SF_13` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = requested_origin, {{3}} = requested_destination, {{4}} = passenger_count, {{5}} = alternative_origin, {{6}} = alternative_destination, {{7}} = alternative_itinerary, {{8}} = currency, {{9}} = alternative_amount, {{10}} = fare_difference
- Sample values: {{1}} = Rahul Sharma, {{2}} = DEL, {{3}} = DXB, {{4}} = 2, {{5}} = DEL, {{6}} = SHJ, {{7}} = IndiGo 6E1461, DEL to DXB, {{8}} = INR, {{9}} = 2,500, {{10}} = 2,500
- Button: URL button "Review Alternative" → https://tripnexio.com/{{1}}

```
Hi {{1}},

The requested flight is unavailable.
Requested: {{2}} → {{3}} ({{4}} PAX)
Alternative: {{5}} → {{6}}
Itinerary: {{7}}
Fare: {{8}} {{9}} | Difference: {{10}}
Please review route and itinerary. Not confirmed until accepted and any required payment is complete.
```

### `sf_14_wa`
- Event: `SF_14` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = currency, {{3}} = additional_amount, {{4}} = payment_deadline
- Sample values: {{1}} = Rahul Sharma, {{2}} = INR, {{3}} = 2,500, {{4}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Pay Difference" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your approved alternative requires an additional payment of {{2}} {{3}} by {{4}}. Availability is not guaranteed until confirmed.
```

### `sf_15_wa`
- Event: `SF_15` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = origin, {{4}} = destination, {{5}} = passenger_count, {{6}} = travel_date, {{7}} = airline_flight_number, {{8}} = pnr, {{9}} = baggage
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = DEL, {{4}} = DXB, {{5}} = 2, {{6}} = 15 Dec 2026, 6:00 PM, {{7}} = 6E1461, {{8}} = Pnr, {{9}} = Baggage
- Button: URL button "Download Ticket" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your ticket for {{2}} has been issued. Route: {{3}} → {{4}} ({{5}} PAX) | Date: {{6}} | Flight: {{7}} | PNR: {{8}} | Baggage: {{9}}. Download and check all details immediately; report errors within 12 hours. Arrive at least 2 hours before domestic flights and 4 hours before international flights. Carry required ID/passport, visas and transit documents; confirm terminal, flight status, check-in and baggage rules with the airline. Passengers are responsible for visa, transit, immigration and OTB requirements where applicable. Have a safe and pleasant journey with TripNexio!
```

### `sf_16_wa`
- Event: `SF_16` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = customer_safe_hold_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Photo is not clear
- Button: URL button "View Status" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Booking {{2}} is temporarily on hold.
Reason: {{3}}
We'll update you when there is progress.
```

### `sf_17_wa`
- Event: `SF_17` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = cancellation_scope
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Cancellation scope
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}},

We've received your ticket cancellation request for {{2}}. Passengers/segments: {{3}}. The ticket is not yet cancelled.
```

### `sf_18_wa`
- Event: `SF_18` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Cancellation" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your cancellation request for {{2}} has been submitted to the airline. Cancellation is not confirmed until airline processing is complete.
```

### `sf_19_wa`
- Event: `SF_19` · Category: Utility · Changed
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = currency, {{4}} = cancellation_charges, {{5}} = estimated_refund, {{6}} = cancellation_quote_expiry
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = INR, {{4}} = 2,500, {{5}} = 2,500, {{6}} = 15 Dec 2026, 6:00 PM
- Button: URL button "Review Cancellation Quote" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Cancellation quotation for {{2}}:
Cancellation charges: {{3}} {{4}}
Estimated refund: {{5}}
Valid until: {{6}}
Please review. Cancellation proceeds only after your approval and remains subject to airline rules.
```

### `sf_20_wa`
- Event: `SF_20` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Cancellation" → https://tripnexio.com/{{1}}

```
Hi {{1}},

Your approval of the cancellation quotation for {{2}} has been received. We'll submit the approved cancellation to the airline. The ticket is not yet confirmed cancelled.
```

### `sf_22_wa`
- Event: `SF_22` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = cancellation_scope, {{4}} = currency, {{5}} = estimated_refund
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Cancellation scope, {{4}} = INR, {{5}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}},

The airline has confirmed cancellation of booking {{2}}.
Passengers/segments: {{3}}
Estimated refund: {{4}} {{5}}
We'll update you as the refund progresses.
```

### `sf_27_wa`
- Event: `SF_27` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = alternative_summary
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Alternative summary
- Button: URL button "Review Options" → https://tripnexio.com/{{1}}

```
Hi {{1}}, the requested flight for booking {{2}} is unavailable at final confirmation. Sorry for the inconvenience. Alternative: {{3}}. Please review the options and choose an alternative or request cancellation. No ticket has been issued.
```

### `sf_28_wa`
- Event: `SF_28` · Category: Utility · Same as October
- Variables: {{1}} = customer_name, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "View Request" → https://tripnexio.com/{{1}}

```
Hi {{1}}, we've received your normal cancellation request for booking {{2}}. The ticket is not yet cancelled. We'll share airline cancellation charges and the estimated refund for approval before final cancellation.
```

### `sf_cancelled_wa`
- Event: `SF_CANCELLED` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = refund_id, {{4}} = currency, {{5}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = RFD-1001, {{4}} = INR, {{5}} = 2,500
- Button: URL button "Track Refund" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your flight booking {{2}} is cancelled and the refund is approved.
Refund ID: {{3}} · Amount: {{4}} {{5}}
Banks usually take 5–7 working days to show it.
```

### `sf_cancelled_by_airline_wa`
- Event: `SF_CANCELLED_BY_AIRLINE` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = airline_flight_number
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = 6E1461
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}}, the airline has cancelled the flight on your booking {{2}} ({{3}}). This was the airline's decision, not yours. Our team will share the alternatives and refund options shortly.
```

### `sf_partially_cancelled_wa`
- Event: `SF_PARTIALLY_CANCELLED` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = cancelled_passenger_names, {{4}} = active_passenger_names, {{5}} = refund_id, {{6}} = currency, {{7}} = refund_amount
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Rahul Sharma, {{4}} = Rahul Sharma, {{5}} = RFD-1001, {{6}} = INR, {{7}} = 2,500
- Button: URL button "Track Refund" → https://tripnexio.com/{{1}}

```
Hi {{1}}, a partial cancellation is confirmed for booking {{2}}.
Cancelled: {{3}}
Still active: {{4}}
Refund ID: {{5}} · Amount: {{6}} {{7}}

Team TripNexio
```

### `sf_rescheduled_by_airline_wa`
- Event: `SF_RESCHEDULED_BY_AIRLINE` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = booking_id, {{3}} = airline_flight_number, {{4}} = alternative_itinerary
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = 6E1461, {{4}} = IndiGo 6E1461, DEL to DXB
- Button: URL button "Review Options" → https://tripnexio.com/{{1}}

```
Hi {{1}}, the airline has rescheduled the flight on your booking {{2}}.
Original: {{3}}
Revised: {{4}}
Please review and tell us whether you accept the new schedule or want a refund.
```


## Return Verified Ticket

### `rvt_cancellation_requested_wa`
- Event: `RVT_CANCELLATION_REQUESTED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
We've received the cancellation request for {{1}}. It is under review and is not confirmed yet. We'll update you once reviewed.
```

### `rvt_cancelled_wa`
- Event: `RVT_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = cancelled_scope, {{3}} = refund_status, {{4}} = refund_id, {{5}} = currency, {{6}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = Cancelled scope, {{3}} = In progress, {{4}} = RFD-1001, {{5}} = INR, {{6}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Cancellation for {{1}} is confirmed. Cancelled scope: {{2}}. Refund status, if applicable: {{3}}.
Refund ID: {{4}} · Amount: {{5}} {{6}}

Team TripNexio
```

### `rvt_documents_validated_wa`
- Event: `RVT_DOCUMENTS_VALIDATED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Documents for {{1}} have been validated. We'll move to the next processing step and keep you updated.
```

### `rvt_document_pending_wa`
- Event: `RVT_DOCUMENT_PENDING` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Your request {{1}} is awaiting document review/validation.
```

### `rvt_document_required_wa`
- Event: `RVT_DOCUMENT_REQUIRED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id, {{2}} = missing_or_incorrect_documents
- Sample values: {{1}} = 11226VI001, {{2}} = Passport copy
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Action required for {{1}}: {{2}}. Processing continues after review.
```

### `rvt_new_wa`
- Event: `RVT_NEW` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Your Return Verified Ticket request {{1}} has been received. We'll review the details and update you on the next step.
```

### `rvt_paid_wa`
- Event: `RVT_PAID` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Payment for request {{1}} is completed. We'll proceed with the next step and notify you if any document or information is required.
```

### `rvt_partially_cancelled_wa`
- Event: `RVT_PARTIALLY_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = cancelled_scope, {{3}} = remaining_scope, {{4}} = refund_id, {{5}} = currency, {{6}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = Cancelled scope, {{3}} = Remaining scope, {{4}} = RFD-1001, {{5}} = INR, {{6}} = 2,500
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Partial cancellation confirmed for {{1}}. Cancelled passenger(s)/segment(s): {{2}}. Remaining active passenger(s)/segment(s): {{3}}.
Refund ID: {{4}} · Amount: {{5}} {{6}}

Team TripNexio
```

### `rvt_sent_to_airlines_wa`
- Event: `RVT_SENT_TO_AIRLINES` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Update for {{1}}: your request has been sent to the airlines for processing. We'll notify you when there is a further update.
```

### `rvt_ticket_issued_wa`
- Event: `RVT_TICKET_ISSUED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Download Ticket" → https://tripnexio.com/{{1}}

```
Your ticket/reservation for {{1}} has been issued. Please check passenger and travel details.
```

### `rvt_unable_to_process_wa`
- Event: `RVT_UNABLE_TO_PROCESS` · Category: Utility · Same as October
- Variables: {{1}} = booking_id, {{2}} = customer_safe_reason, {{3}} = next_step, {{4}} = support_email
- Sample values: {{1}} = 11226VI001, {{2}} = Photo is not clear, {{3}} = Next step, {{4}} = Support email
- Button: URL button "Contact Support" → https://tripnexio.com/{{1}}

```
We're unable to proceed with request {{1}} at this time. Reason: {{2}}. Next step, if available: {{3}}. Contact {{4}} for help.
```


## OTB

### `otb_01_new_wa`
- Event: `OTB_01_NEW` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
We've received your OK to Board (OTB) request. Booking reference: {{1}}. We'll update you as your request progresses.
```

### `otb_02_payment_successful_wa`
- Event: `OTB_02_PAYMENT_SUCCESSFUL` · Category: Utility · Same as October
- Variables: {{1}} = booking_id, {{2}} = payment_amount
- Sample values: {{1}} = 11226VI001, {{2}} = 2,500
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Your payment for OTB booking {{1}} is confirmed. Amount: {{2}}. Payment confirmation does not mean OTB approval.
```

### `otb_03_document_required_wa`
- Event: `OTB_03_DOCUMENT_REQUIRED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = required_documents
- Sample values: {{1}} = 11226VI001, {{2}} = Passport copy
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
We need the following document(s) for OTB booking {{1}}: {{2}}.

Team TripNexio
```

### `otb_05_documents_validated_wa`
- Event: `OTB_05_DOCUMENTS_VALIDATED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
The submitted documents for OTB booking {{1}} have been validated. This does not guarantee airline approval.
```

### `otb_06_sent_to_airlines_wa`
- Event: `OTB_06_SENT_TO_AIRLINES` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Your OTB request for booking {{1}} has been sent to the airline. The airline controls the decision and response time.
```

### `otb_10_otb_approved_wa`
- Event: `OTB_10_OTB_APPROVED` · Category: Utility · Same as October
- Variables: {{1}} = passenger_names, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
The airline has approved the OTB request for {{1}} under booking {{2}}. This is a status notification; TripNexio does not issue a separate OTB approval PDF.
```

### `otb_11_partially_approved_wa`
- Event: `OTB_11_PARTIALLY_APPROVED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = approved_passengers, {{3}} = pending_or_rejected_passengers
- Sample values: {{1}} = 11226VI001, {{2}} = Rahul Sharma, {{3}} = Rahul Sharma
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
There is a partial outcome for OTB booking {{1}}. Approved passenger(s): {{2}}. Other passenger(s)/outcome: {{3}}.

Team TripNexio
```

### `otb_12_rejected_wa`
- Event: `OTB_12_REJECTED` · Category: Utility · Same as October
- Variables: {{1}} = passenger_names, {{2}} = booking_id, {{3}} = verified_reason
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001, {{3}} = Photo is not clear
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
The OTB request for {{1}} under booking {{2}} was not approved by the airline. Reason: {{3}}. For assistance, contact support@tripnexio.com.
```

### `otb_13_partially_cancellation_requested_wa`
- Event: `OTB_13_PARTIALLY_CANCELLATION_REQUESTED` · Category: Utility · Same as October
- Variables: {{1}} = cancelled_passengers, {{2}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
We've received the partial cancellation request for {{1}} under booking {{2}}. It is under review; cancellation is not final yet.
```

### `otb_14_partially_cancelled_wa`
- Event: `OTB_14_PARTIALLY_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = cancelled_passengers, {{3}} = refund_id, {{4}} = currency, {{5}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = Rahul Sharma, {{3}} = RFD-1001, {{4}} = INR, {{5}} = 2,500
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
Booking {{1}} has been partially cancelled for: {{2}}. Other passengers, if any, are not included. Any refund update will be sent when confirmed.
Refund ID: {{3}} · Amount: {{4}} {{5}}

Team TripNexio
```

### `otb_15_cancellation_requested_wa`
- Event: `OTB_15_CANCELLATION_REQUESTED` · Category: Utility · Same as October
- Variables: {{1}} = booking_id
- Sample values: {{1}} = 11226VI001
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
We've received the cancellation request for OTB booking {{1}}. It is under review and is not yet confirmed as cancelled.
```

### `otb_16_cancelled_wa`
- Event: `OTB_16_CANCELLED` · Category: Utility · Changed
- Variables: {{1}} = booking_id, {{2}} = refund_id, {{3}} = currency, {{4}} = refund_amount
- Sample values: {{1}} = 11226VI001, {{2}} = RFD-1001, {{3}} = INR, {{4}} = 2,500
- Button: URL button "Track Status" → https://tripnexio.com/{{1}}

```
OTB booking {{1}} is now marked as cancelled. Any applicable refund will be updated separately once confirmed.
Refund ID: {{2}} · Amount: {{3}} {{4}}

Team TripNexio
```


## General / system

### `abandoned_quote_coupon_wa`
- Event: `ABANDONED_QUOTE_COUPON` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = serviceName, {{3}} = leadReference, {{4}} = couponCode, {{5}} = couponValue, {{6}} = validUntil, {{7}} = paymentLink
- Sample values: {{1}} = Sample Customer, {{2}} = New Visa, {{3}} = 10626VI001, {{4}} = SAMPLEAQ7K2P, {{5}} = 10% (up to Rs. 500.00), {{6}} = 7 Oct 2026, {{7}} = https://tripnexio.com/pay/sample
- Button: No button

```
Hi {{1}}, your {{2}} request {{3}} is waiting for payment. Coupon {{4}} gives you {{5}} off, valid until {{6}}. Enter it on your payment page before you pay: {{7}}

Team TripNexio
```

### `complaint_received_wa`
- Event: `COMPLAINT_RECEIVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = subject, {{3}} = enquiryReference
- Sample values: {{1}} = Sample Customer, {{2}} = Delay in my application, {{3}} = CMP-SAMPLE
- Button: No button

```
Hi {{1}}, we are sorry for the trouble. Your complaint "{{2}}" has been registered with reference {{3}} and passed to our escalation team, who will contact you as soon as possible.
```

### `documents_required_wa`
- Event: `DOCUMENTS_REQUIRED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = documentName, {{3}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = Bank statement, {{3}} = 10626VI001
- Button: URL button "Upload Documents" → https://tripnexio.com/{{1}}

```
Hi {{1}}, we need {{2}} to proceed with {{3}}. Please share it at your earliest convenience.
```

### `document_approved_wa`
- Event: `DOCUMENT_APPROVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = documentName, {{3}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = PASSPORT, {{3}} = 10626VI001
- Button: No button

```
Hi {{1}}, your {{2}} for {{3}} has been verified. 👍
```

### `document_reminder_wa`
- Event: `DOCUMENT_REMINDER` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = serviceName, {{3}} = bookingId, {{4}} = documentName, {{5}} = uploadLink
- Sample values: {{1}} = Sample Customer, {{2}} = New Visa, {{3}} = 10626VI001, {{4}} = Passport copy, Photograph, {{5}} = https://tripnexio.com/pay/sample-token#documents
- Button: No button

```
Hi {{1}}, a reminder: we are still waiting for these documents for your {{2}} booking {{3}}:
{{4}}
Please upload them here: {{5}}

Team TripNexio
```

### `enquiry_received_wa`
- Event: `ENQUIRY_RECEIVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = subject, {{3}} = enquiryReference
- Sample values: {{1}} = Sample Customer, {{2}} = Question about visa documents, {{3}} = ENQ-SAMPLE
- Button: No button

```
Hi {{1}}, thank you for contacting TripNexio. We have received your message "{{2}}". Your reference is {{3}}. Our team will get back to you shortly.
```

### `enquiry_resolved_wa`
- Event: `ENQUIRY_RESOLVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = enquiryReference, {{3}} = subject, {{4}} = statusWord, {{5}} = resolutionNote
- Sample values: {{1}} = Sample Customer, {{2}} = ENQ-TNA0001, {{3}} = Question about visa documents, {{4}} = resolved, {{5}} = We've shared the document checklist on WhatsApp.
- Button: No button

```
Hi {{1}}, your enquiry {{2}} ({{3}}) has been {{4}}.
Remark: {{5}}

Team TripNexio
```

### `flight_upsell_wa`
- Event: `FLIGHT_UPSELL` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = destination, {{3}} = travelDate, {{4}} = applyLink
- Sample values: {{1}} = Sample Customer, {{2}} = United Arab Emirates, {{3}} = 20 Dec 2026, {{4}} = https://tripnexio.com/services
- Button: No button

```
Hi {{1}}, you travel to {{2}} on {{3}}. Book your flight at a special fare with TripNexio: {{4}}

Team TripNexio
```

### `lead_followup_wa`
- Event: `LEAD_FOLLOWUP` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = serviceType, {{3}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = New Visa, {{3}} = 10626VI001
- Button: No button

```
Hi {{1}}, just checking in on your {{2}} request ({{3}}) — let us know if you'd like to proceed.
```

### `lead_received_wa`
- Event: `LEAD_RECEIVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = requestMessage, {{3}} = tripSummary, {{4}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = Your New Visa request has been received. Our team will review the details and get in touch shortly., {{3}} = Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026, {{4}} = 10626VI001
- Button: No button

```
Hi {{1}}, {{2}} {{3}}. Your reference: {{4}}.

Team TripNexio
```

### `new_visa_upsell_wa`
- Event: `NEW_VISA_UPSELL` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = destination, {{3}} = travelDate, {{4}} = applyLink
- Sample values: {{1}} = Sample Customer, {{2}} = United Arab Emirates, {{3}} = 20 Dec 2026, {{4}} = https://tripnexio.com/services
- Button: No button

```
Hi {{1}}, your flight to {{2}} departs on {{3}}. Still need a visa? Apply here: {{4}}

Team TripNexio
```

### `otb_upsell_wa`
- Event: `OTB_UPSELL` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = destination, {{3}} = travelDate, {{4}} = applyLink
- Sample values: {{1}} = Sample Customer, {{2}} = United Arab Emirates, {{3}} = 20 Dec 2026, {{4}} = https://tripnexio.com/services
- Button: No button

```
Hi {{1}}, travelling to {{2}} on {{3}}? Many airlines need an OK to Board (OTB) before boarding. Apply here: {{4}}

Team TripNexio
```

### `output_delivered_wa`
- Event: `OUTPUT_DELIVERED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = documentName, {{3}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = Visa, {{3}} = 10626VI001
- Button: URL button "Download" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your {{2}} for booking {{3}} is ready. Tap Download below to get it. — Team TripNexio
```

### `payment_link_ready_wa`
- Event: `PAYMENT_LINK_READY` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = serviceType, {{3}} = bookingId, {{4}} = tripSummary, {{5}} = amount
- Sample values: {{1}} = Sample Customer, {{2}} = Return Ticket, {{3}} = 11026RT043, {{4}} = Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026, {{5}} = Rs. 3,000.00
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your {{2}} booking is created. Booking ID: {{3}}. {{4}}. Amount: {{5}}. Tap Pay Now below to complete your payment, then upload your documents on the same page. — Team TripNexio
```

### `payment_received_wa`
- Event: `PAYMENT_RECEIVED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = amount, {{3}} = bookingId, {{4}} = tripSummary
- Sample values: {{1}} = Sample Customer, {{2}} = Rs. 1,605.00, {{3}} = 10626OT002, {{4}} = Passengers: 2 · Route: Delhi → Dubai · Travel date: 20 Oct 2026
- Button: No button

```
Hi {{1}}, we've received your payment of {{2}} for booking {{3}} ({{4}}). Thank you for choosing TripNexio!
```

### `payment_reminder_wa`
- Event: `PAYMENT_REMINDER` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = amount, {{3}} = bookingId
- Sample values: {{1}} = Sample Customer, {{2}} = Rs. 1,605.00, {{3}} = 10626OT002
- Button: URL button "Pay Now" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your payment of {{2}} for booking {{3}} is still pending. Let us know if you need help completing it.
```

### `quote_expired_wa`
- Event: `QUOTE_EXPIRED` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = 10626VI001
- Button: No button

```
Hi {{1}}, your quote for {{2}} has expired. Message us for an updated quote.
```

### `quote_ready_wa`
- Event: `QUOTE_READY` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = leadReference, {{3}} = sellingPrice, {{4}} = quoteValidUntil
- Sample values: {{1}} = Sample Customer, {{2}} = 10626VI001, {{3}} = Rs. 25,000.00, {{4}} = 7 Sept 2026, 6:30 pm
- Button: URL button "View & Pay" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your quote for {{2}} is ready: {{3}} (valid until {{4}}). Tap View & Pay below to review and pay. — Team TripNexio
```

### `quote_reminder_wa`
- Event: `QUOTE_REMINDER` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = leadReference
- Sample values: {{1}} = Sample Customer, {{2}} = 10626VI001
- Button: URL button "View & Pay" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your quote for {{2}} is expiring soon. Let us know if you'd like to proceed.
```

### `refund_update_wa`
- Event: `REFUND_UPDATE` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = refundAmount, {{3}} = serviceType, {{4}} = bookingId, {{5}} = refundStatus
- Sample values: {{1}} = Sample Customer, {{2}} = Rs. 3,000.00, {{3}} = Return Ticket, {{4}} = 11026RT043, {{5}} = has been approved and sent to the payment gateway
- Button: No button

```
Hi {{1}}, your refund of {{2}} for {{3}} booking {{4}} {{5}}. — Team TripNexio
```

### `return_ticket_on_hold_wa`
- Event: `RETURN_TICKET_ON_HOLD` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = bookingId, {{3}} = travelDate
- Sample values: {{1}} = Sample Customer, {{2}} = 10626RT001, {{3}} = 30 Oct 2026
- Button: No button

```
Hi {{1}}, your booking {{2}} is currently on hold due to your travel schedule. We will process and issue your return ticket within 24 hours before departure (travel date {{3}}).

Team TripNexio
```

### `return_ticket_upsell_wa`
- Event: `RETURN_TICKET_UPSELL` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = destination, {{3}} = travelDate, {{4}} = applyLink
- Sample values: {{1}} = Sample Customer, {{2}} = United Arab Emirates, {{3}} = 20 Dec 2026, {{4}} = https://tripnexio.com/services
- Button: No button

```
Hi {{1}}, travelling to {{2}} on {{3}}? You may be asked for proof of return travel. Get a verified return ticket here: {{4}}

Team TripNexio
```

### `user_not_responding_wa`
- Event: `USER_NOT_RESPONDING` · Category: Utility · New
- Variables: {{1}} = customer_name, {{2}} = service_name, {{3}} = booking_id
- Sample values: {{1}} = Rahul Sharma, {{2}} = New Visa, {{3}} = 11226VI001
- Button: URL button "View Booking" → https://tripnexio.com/{{1}}

```
Hi {{1}}, we're waiting for your response to continue your {{2}} request.
Reference: {{3}}
Please review your booking and respond when you can.
```

### `visa_extension_reminder_wa`
- Event: `VISA_EXTENSION_REMINDER` · Category: Utility · New
- Variables: {{1}} = customerName, {{2}} = bookingId, {{3}} = extensionExpiryDate
- Sample values: {{1}} = Sample Customer, {{2}} = 10626VE003, {{3}} = 30 Oct 2026
- Button: URL button "Apply for Visa Extension" → https://tripnexio.com/{{1}}

```
Hi {{1}}, your extended UAE visa (booking {{2}}) is valid until {{3}}. Need a further extension? Just let us know.
```

### `visa_extension_upsell_wa`
- Event: `VISA_EXTENSION_UPSELL` · Category: Marketing · New
- Variables: {{1}} = customerName, {{2}} = dayNumber, {{3}} = bookingId, {{4}} = applyLink
- Sample values: {{1}} = Sample Customer, {{2}} = 50, {{3}} = 10626VI001, {{4}} = https://tripnexio.com/services
- Button: No button

```
Hi {{1}}, it has been {{2}} days since your visa change ({{3}}). Staying longer in the UAE? Apply for your visa extension here: {{4}}

Team TripNexio
```
