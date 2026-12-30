/**
 * Client doc 16 Nov (I2) — the services the customer may pay by bank transfer, online payment's direct alternative
 * (bank details from Admin → Invoice Settings, receipt uploaded on the payment page, approved by an authorised
 * approver before the booking becomes active). VISA_CHANGE/VISA_EXTENSION/FLIGHT_SPECIAL_FARE pay this way after
 * quotation acceptance; OTB has no quotation and goes straight to the payment page, same as online — client 30 Dec
 * reported the receipt-upload option missing there, which was this set never having included it.
 */
export const OFFLINE_PAYMENT_SERVICES = new Set<string>(["VISA_CHANGE", "VISA_EXTENSION", "FLIGHT_SPECIAL_FARE", "OTB"]);
