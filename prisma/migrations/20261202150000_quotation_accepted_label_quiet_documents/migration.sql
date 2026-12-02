-- Client decision 2 Dec (R1): customers read "Quotation Accepted" in every quotation service.
UPDATE "ServiceStatus" SET "customerLabel" = 'Quotation Accepted', "updatedAt" = NOW()
WHERE "name" = 'Quotation Accepted' AND "customerLabel" IN ('Quotation Selected', 'Package Selected');

-- The matching e-mail wording; a template the Admin edited is left alone. (WhatsApp texts are with Meta for approval.)
UPDATE "NotificationTemplate" SET "subject" = 'Your Visa Change quotation is accepted', "updatedAt" = NOW() WHERE "event" = 'VC_QUOTATION_APPROVED' AND "channel" = 'EMAIL' AND "subject" = 'Your Visa Change quotation is approved';
UPDATE "NotificationTemplate" SET "heading" = 'Quotation accepted', "updatedAt" = NOW() WHERE "event" = 'VC_QUOTATION_APPROVED' AND "channel" = 'EMAIL' AND "heading" = 'Quotation approved';
UPDATE "NotificationTemplate" SET "body" = 'Hi {{customer_name}},

We''ve recorded your acceptance of the Visa Change quotation.

Application ID: {{application_id}}
Quotation reference: {{quotation_id}}
Accepted total: {{currency}} {{total_amount}}

Please complete payment using the secure link below. Your booking will be confirmed only after successful payment.', "updatedAt" = NOW() WHERE "event" = 'VC_QUOTATION_APPROVED' AND "channel" = 'EMAIL' AND "body" = 'Hi {{customer_name}},

We''ve recorded your approval of the Visa Change quotation.

Application ID: {{application_id}}
Quotation reference: {{quotation_id}}
Approved total: {{currency}} {{total_amount}}

Please complete payment using the secure link below. Your booking will be confirmed only after successful payment.';
UPDATE "NotificationTemplate" SET "subject" = 'Visa Extension quotation accepted — {{lead_id}}', "updatedAt" = NOW() WHERE "event" = 'EXT_05' AND "channel" = 'EMAIL' AND "subject" = 'Visa Extension quotation approved — {{lead_id}}';
UPDATE "NotificationTemplate" SET "body" = 'Hi {{customer_name}},

You accepted the quotation for your Visa Extension. Complete payment before {{payment_deadline}}.', "updatedAt" = NOW() WHERE "event" = 'EXT_05' AND "channel" = 'EMAIL' AND "body" = 'Hi {{customer_name}},

You approved the quotation for your Visa Extension. Complete payment before {{payment_deadline}}.';

-- Client decision 2 Dec (R3): additional documents reach the customer only when Required or Rejected - no message for
-- Received, Validated or Submitted, in any service (and none for a first upload, which was already internal).
UPDATE "ServiceStatus" SET "notificationEvent" = NULL, "updatedAt" = NOW()
WHERE "notificationEvent" IN ('EXT_12', 'EXT_13', 'OTB_04_DOCUMENTS_RECEIVED', 'OTB_07_ADDITIONAL_DOCUMENTS_RECEIVED', 'OTB_08_ADDITIONAL_DOCUMENTS_VALIDATED', 'OTB_09_ADDITIONAL_DOCUMENTS_SUBMITTED', 'RVT_DOCUMENTS_UPLOADED');

UPDATE "NotificationTemplate" SET "active" = false, "updatedAt" = NOW()
WHERE "event" IN ('EXT_12', 'EXT_13', 'OTB_04_DOCUMENTS_RECEIVED', 'OTB_07_ADDITIONAL_DOCUMENTS_RECEIVED', 'OTB_08_ADDITIONAL_DOCUMENTS_VALIDATED', 'OTB_09_ADDITIONAL_DOCUMENTS_SUBMITTED', 'RVT_DOCUMENTS_UPLOADED');
