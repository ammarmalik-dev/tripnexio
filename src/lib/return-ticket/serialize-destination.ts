export function serializeDestination(d: {
  id: string;
  countryId: string;
  ratePerApplicant: { toString(): string };
  rateAfter20Days: { toString(): string } | null;
  cancellationFee: { toString(): string } | null;
  airlineFeePerApplicant: { toString(): string };
  active: boolean;
  displayOrder: number;
  country: { name: string; code: string };
}) {
  return {
    id: d.id,
    countryId: d.countryId,
    countryName: d.country.name,
    countryCode: d.country.code,
    ratePerApplicant: Number(d.ratePerApplicant),
    rateAfter20Days: d.rateAfter20Days === null ? null : Number(d.rateAfter20Days),
    cancellationFee: d.cancellationFee === null ? null : Number(d.cancellationFee),
    airlineFeePerApplicant: Number(d.airlineFeePerApplicant),
    active: d.active,
    displayOrder: d.displayOrder,
  };
}
