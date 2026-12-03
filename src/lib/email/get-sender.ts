import type { EmailSender, SendEmailInput, SendEmailResult } from "./sender";
import { ResendEmailSender } from "./resend-sender";
import { ConsoleEmailSender } from "./console-sender";
import { SUPPORT_EMAIL } from "./footer";
import { renderEmailLayout, type EmailSocials } from "./layout";
import { siteConfig } from "@/lib/site-config";
import { isPlaceholder } from "@/lib/env-placeholder";
import { getSiteContact, getSystemConfig } from "@/lib/settings/system-config";

const DEFAULT_FROM_ADDRESS = "TripNexio <no-reply@tripnexio.com>";

let cached: EmailSender | null = null;

/**
 * Adds the "automatically generated, do not reply" disclaimer to every email,
 * whichever provider sends it and wherever it comes from (notifications,
 * OTP, password reset, staff messages, system alerts). Text is read per send
 * so an Admin change applies at once; if it can't be read, the default is used.
 */
class BrandedEmailSender implements EmailSender {
  readonly providerName: string;

  constructor(private readonly inner: EmailSender) {
    this.providerName = inner.providerName;
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    // Client testing 2026-10-09 (H) — the layout carries the support details and the
    // automated-email strip; the Admin footer text is only an extra note now.
    let footer = "";
    let contact: { name: string; tagline: string; phone: string; whatsappHref: string; socials: EmailSocials } = {
      name: siteConfig.name,
      tagline: "Travel Made Easy with TripNexio.",
      phone: siteConfig.contact.phone,
      whatsappHref: siteConfig.contact.whatsappHref,
      socials: siteConfig.socials,
    };
    try {
      const config = await getSystemConfig();
      const siteContact = await getSiteContact();
      contact = { name: siteContact.name, tagline: siteContact.tagline, phone: siteContact.phone, whatsappHref: siteContact.whatsappHref, socials: siteContact.socials };
      footer = config.emailFooterText?.trim() ?? "";
    } catch {
      // defaults above
    }
    const html = renderEmailLayout({
      bodyHtml: input.html,
      hero: input.hero,
      stopRemindersUrl: input.stopRemindersUrl,
      footerText: footer,
      siteUrl: siteConfig.url,
      companyName: contact.name,
      tagline: contact.tagline,
      phone: contact.phone,
      supportEmail: SUPPORT_EMAIL,
      whatsappHref: contact.whatsappHref,
      socials: contact.socials,
    });
    return this.inner.send({ ...input, html });
  }
}

/**
 * Selects the real Resend integration once RESEND_API_KEY is filled in (see
 * .env.example), and falls back to ConsoleEmailSender until then — this is
 * the ONLY place that decides which provider is active, mirroring
 * getPaymentGateway()'s pattern for the exact same reason (swappable
 * service layer, keys the client hasn't provided yet).
 */
export function getEmailSender(): EmailSender {
  if (cached) return cached;

  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = isPlaceholder(process.env.RESEND_FROM_EMAIL) ? DEFAULT_FROM_ADDRESS : process.env.RESEND_FROM_EMAIL!;

  cached = new BrandedEmailSender(isPlaceholder(apiKey) ? new ConsoleEmailSender() : new ResendEmailSender(apiKey!, fromAddress));
  return cached;
}
