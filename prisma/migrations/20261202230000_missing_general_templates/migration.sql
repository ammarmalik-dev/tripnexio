-- Client doc 16 Nov (L2) - an enquiry / complaint is acknowledged on WhatsApp too, but its WhatsApp templates were never
-- created, so only the email went out. Also the missing email of the generic "document ready" message.
-- An existing template is left alone.
INSERT INTO "NotificationTemplate" ("id", "event", "channel", "subject", "body", "active", "ctaLabel", "ctaLink", "createdAt", "updatedAt")
VALUES
  ('nt_' || md5('ENQUIRY_RECEIVED/WHATSAPP'), 'ENQUIRY_RECEIVED', 'WHATSAPP', NULL,
   E'Hi {{customerName}}, thank you for contacting TripNexio. We have received your message "{{subject}}". Your reference is {{enquiryReference}}. Our team will get back to you shortly.', true, NULL, NULL, now(), now()),
  ('nt_' || md5('COMPLAINT_RECEIVED/WHATSAPP'), 'COMPLAINT_RECEIVED', 'WHATSAPP', NULL,
   E'Hi {{customerName}}, we are sorry for the trouble. Your complaint "{{subject}}" has been registered with reference {{enquiryReference}} and passed to our escalation team, who will contact you as soon as possible.', true, NULL, NULL, now(), now()),
  ('nt_' || md5('OUTPUT_DELIVERED/EMAIL'), 'OUTPUT_DELIVERED', 'EMAIL', 'Your {{documentName}} is ready — {{leadReference}}',
   E'Hi {{customerName}},\n\nYour {{documentName}} for booking {{leadReference}} is ready. Use the button below to download it.', true, NULL, NULL, now(), now())
ON CONFLICT ("event", "channel") DO NOTHING;
