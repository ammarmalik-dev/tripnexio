-- Client 2 Dec ("remove the old templates from notifications") - these three are sent by no status and no automation.
-- Switched off like the other retired templates, never deleted; Admin no longer lists retired templates.
UPDATE "NotificationTemplate" SET "active" = false, "updatedAt" = NOW() WHERE "event" IN ('EXT_02', 'EXT_08', 'SF_29') AND "active";
