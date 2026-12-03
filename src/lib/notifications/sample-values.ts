import { NOTIFICATION_EVENT_CATALOG } from "./events";

/** Realistic sample values for "Send Test" and for Meta's template review. Pure (unit-tested). */
const FIXED: Record<string, string> = {
  customer_name: "Rahul Sharma",
  customerName: "Rahul Sharma",
  country_name: "United Arab Emirates",
  service_name: "New Visa",
  currency: "INR",
  airline: "IndiGo",
  refund_id: "rfnd_Q1a2b3c4",
  passenger_count: "2",
  origin: "Delhi",
  requested_origin: "Delhi",
  alternative_origin: "Delhi",
  destination: "Dubai",
  requested_destination: "Dubai",
  alternative_destination: "Sharjah",
  pnr: "ABC123",
  baggage: "25 kg + 7 kg cabin",
};

function catalogSamples(event: string): Record<string, string> {
  return (NOTIFICATION_EVENT_CATALOG.find((entry) => entry.event === event)?.sampleVariables ?? {}) as Record<string, string>;
}

export function sampleValue(event: string, variable: string): string {
  if (FIXED[variable]) return FIXED[variable];
  const own = catalogSamples(event)[variable];
  if (own) return own.replace(/\s+/g, " ");
  if (/(_link|_url|_links|Link)$/.test(variable)) return "https://tripnexio.com/track";
  if (/passenger|applicant|_names$|scope/.test(variable)) return "Rahul Sharma";
  if (/amount|total|charges|fee|difference|refund$|fine/.test(variable)) return "2,500";
  if (/date|expiry|deadline|until|time/.test(variable)) return "15 Dec 2026, 6:00 PM";
  if (/document|items/.test(variable)) return "Passport copy";
  if (/reason|details/.test(variable)) return "The photo is not clear";
  if (/reference|_id$/.test(variable)) return "11226VI001";
  if (/itinerary|alternative_summary/.test(variable)) return "IndiGo 6E1461, Delhi to Dubai";
  if (/flight/.test(variable)) return "6E1461";
  if (/status/.test(variable)) return "In progress";
  return variable.replace(/_/g, " ").replace(/^./, (letter) => letter.toUpperCase());
}

/** Sample values for every variable a text (and its button) uses. */
export function sampleVariablesFor(event: string, text: string, ctaLink?: string | null): Record<string, string> {
  const names = [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]);
  return { ...catalogSamples(event), ...Object.fromEntries([...names, ...(ctaLink ? [ctaLink] : [])].map((name) => [name, sampleValue(event, name)])) };
}
