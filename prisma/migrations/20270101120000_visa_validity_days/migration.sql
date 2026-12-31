-- Client 30 Dec (NV1) — Visa Validity Type was a free-text Description nothing ever displayed; it needed to be
-- days, like Visa Stay Type already is. Every existing row's own name is "<n> Days", so the day count is read
-- from that name rather than invented, then the unused description column is dropped.
ALTER TABLE "VisaValidityType" ADD COLUMN "days" INTEGER;

UPDATE "VisaValidityType"
SET "days" = substring("name" FROM '^\s*(\d+)')::int
WHERE substring("name" FROM '^\s*(\d+)') IS NOT NULL;

UPDATE "VisaValidityType" SET "days" = 0 WHERE "days" IS NULL;

ALTER TABLE "VisaValidityType" ALTER COLUMN "days" SET NOT NULL;
ALTER TABLE "VisaValidityType" DROP COLUMN "description";
