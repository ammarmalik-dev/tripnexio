import { sendNotificationEmail } from "./send-notification-email";
import { sendNotificationWhatsApp } from "./send-notification-whatsapp";
import { sendNotificationSms } from "./send-notification-sms";
import { withCommonVariables } from "./common-variables";
import type { EmailAttachment } from "../email/sender";

export interface NotifyCustomerInput {
  event: string;
  emailTo: string | null | undefined;
  /** Customer's WhatsApp id (see src/lib/whatsapp/phone.ts's toWhatsAppId) — null/undefined skips the WhatsApp send (audited, not an error). */
  whatsappTo: string | null | undefined;
  /**
   * Customer's phone number for SMS (Item 11) — same normalized value as
   * whatsappTo is fine to reuse (toWhatsAppId's E.164-ish digits are what
   * an SMS gateway wants too); null/undefined skips the SMS send (audited,
   * not an error).
   */
  smsTo?: string | null | undefined;
  variables: Record<string, string>;
  auditTarget: { entityType: string; entityId: string };
  emailAttachments?: EmailAttachment[];
  /**
   * Client 2026-10-14 — true when the customer is already getting this news in the
   * WhatsApp chat itself (the bot's reply), so they don't receive it twice.
   */
  skipWhatsApp?: boolean;
}

/**
 * Single entry point every trigger site calls instead of the three
 * channel-specific senders directly — fires all three, each independently
 * audited and independently fault-tolerant (a failure on one channel never
 * blocks or is blocked by another).
 */
export async function notifyCustomer(input: NotifyCustomerInput): Promise<void> {
  const variables = await withCommonVariables(input.event, input.auditTarget, input.variables);
  await Promise.all([
    sendNotificationEmail({
      event: input.event,
      to: input.emailTo,
      variables,
      auditTarget: input.auditTarget,
      attachments: input.emailAttachments,
    }),
    input.skipWhatsApp
      ? Promise.resolve()
      : sendNotificationWhatsApp({
          event: input.event,
          to: input.whatsappTo,
          variables,
          auditTarget: input.auditTarget,
        }),
    sendNotificationSms({
      event: input.event,
      to: input.smsTo,
      variables,
      auditTarget: input.auditTarget,
    }),
  ]);
}
