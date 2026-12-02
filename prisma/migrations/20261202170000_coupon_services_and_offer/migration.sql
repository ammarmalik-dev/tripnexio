-- Client decision 2 Dec (I11): coupons only for New Visa, OTB and Return Ticket. A coupon limited to other services can't
-- be used any more - switched off (kept, with its history).
UPDATE "Coupon" SET "active" = false, "updatedAt" = NOW()
WHERE cardinality("serviceTypes") > 0 AND NOT ("serviceTypes" && ARRAY['NEW_VISA', 'OTB', 'RETURN_TICKET']::"ServiceType"[]);

-- N9: the unpaid-quotation offer is now the direct offer for New Visa / OTB / Return Ticket; Admin's on/off carries over.
INSERT INTO "AutomationSetting" ("key", "enabled", "updatedAt")
SELECT 'COUPON_OFFER', "enabled", NOW() FROM "AutomationSetting" WHERE "key" = 'COUPON_UNPAID_QUOTATION'
ON CONFLICT ("key") DO NOTHING;

-- The offer text (only where the Admin hasn't edited it).
UPDATE "NotificationTemplate" SET "subject" = 'A coupon for your {{serviceName}} request {{leadReference}}', "updatedAt" = NOW()
WHERE "event" = 'ABANDONED_QUOTE_COUPON' AND "channel" = 'EMAIL' AND "subject" = 'A single-use coupon for your request {{leadReference}}';
UPDATE "NotificationTemplate" SET "body" = 'Hi {{customerName}},

Your {{serviceName}} request {{leadReference}} is waiting for payment. Here is a coupon for it:

Coupon code: {{couponCode}}
Discount: {{couponValue}}
Valid until: {{validUntil}}

Open your payment page, enter the code and the discount is applied before you pay: {{paymentLink}}

The coupon works once, on this request only.', "updatedAt" = NOW()
WHERE "event" = 'ABANDONED_QUOTE_COUPON' AND "channel" = 'EMAIL' AND "body" = 'Hi {{customerName}},

Your request {{leadReference}} hasn''t been completed yet. If you''d still like to go ahead, you can use this single-use coupon on it:

Coupon code: {{couponCode}}
Discount: {{couponValue}}
Valid until: {{validUntil}}

The coupon applies only to this request. Contact us if you''d like an updated quote.

— TripNexio';
UPDATE "NotificationTemplate" SET "body" = 'Hi {{customerName}}, your {{serviceName}} request {{leadReference}} is waiting for payment. Coupon {{couponCode}} gives you {{couponValue}} off, valid until {{validUntil}}. Enter it on your payment page before you pay: {{paymentLink}}', "updatedAt" = NOW()
WHERE "event" = 'ABANDONED_QUOTE_COUPON' AND "channel" = 'WHATSAPP' AND "metaTemplateName" IS NULL AND "body" = 'Hi {{customerName}}, your request {{leadReference}} isn''t completed yet. If you''d still like to go ahead, coupon {{couponCode}} gives {{couponValue}} off this request, valid until {{validUntil}}. Single use, for this request only.';
