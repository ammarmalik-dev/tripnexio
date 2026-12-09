-- Client 9 Dec — a lead completed from an abandoned draft (website, WhatsApp or a staff manual lead) kept the draft's
-- creation time, so it sat far down the newest-first Leads / Quotations lists. It now counts from its completion
-- (the DRAFT_COMPLETED audit row); the draft's own time is kept in details.draftStartedAt.
UPDATE "Lead" AS l
SET "details" = l."details" || jsonb_build_object('draftStartedAt', to_char(l."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
    "createdAt" = c."completedAt"
FROM (
  SELECT "entityId", MAX("timestamp") AS "completedAt"
  FROM "AuditTrail"
  WHERE "entityType" = 'Lead' AND "action" = 'DRAFT_COMPLETED'
  GROUP BY "entityId"
) AS c
WHERE c."entityId" = l."id"
  AND l."createdAt" < c."completedAt"
  AND jsonb_typeof(l."details") = 'object'
  AND NOT (l."details" ? 'draftStartedAt');
