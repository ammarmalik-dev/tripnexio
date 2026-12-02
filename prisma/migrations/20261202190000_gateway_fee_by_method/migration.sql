-- Client doc 16 Nov (I9) + client decision 2 Dec - gateway fee per payment method, calculated after payment from the
-- method the customer really used. All nullable: no rate set = the general gateway fee rate, as before.
ALTER TABLE "TaxFeeConfig" ADD COLUMN "upiFeePercent" DECIMAL(5,2), ADD COLUMN "cardFeePercent" DECIMAL(5,2), ADD COLUMN "netBankingFeePercent" DECIMAL(5,2);
ALTER TABLE "Payment" ADD COLUMN "gatewayMethod" TEXT, ADD COLUMN "gatewayFeeByMethod" DECIMAL(10,2);
