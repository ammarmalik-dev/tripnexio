import { db } from "../db";
import { writeAudit } from "../audit/log";
import type { WhatsAppConversation } from "../../generated/prisma/client";

const STOP_RE = /^(stop|unsubscribe|opt[\s-]?out|stop\s+(reminders?|messages?|follow[\s-]?ups?))[\s.!]*$/i;
const START_RE = /^(start|subscribe|start\s+(reminders?|messages?))[\s.!]*$/i;

export function reminderCommand(text: string): "STOP" | "START" | null {
  const trimmed = text.trim();
  return STOP_RE.test(trimmed) ? "STOP" : START_RE.test(trimmed) ? "START" : null;
}

/**
 * Client 3 Dec — a customer who writes STOP gets no more reminders, follow-ups or offers on WhatsApp (booking updates
 * still come); START turns them on again. Works in any step of the chat and leaves that step as it was. Returns the
 * reply, or null when the message is something else.
 */
export async function handleReminderCommand(conversation: Pick<WhatsAppConversation, "id" | "waId" | "remindersStoppedAt">, text: string): Promise<string | null> {
  const command = reminderCommand(text);
  if (!command || (command === "START" && !conversation.remindersStoppedAt)) return null;
  const stop = command === "STOP";
  if (stop !== Boolean(conversation.remindersStoppedAt)) {
    await db.$transaction(async (tx) => {
      await tx.whatsAppConversation.update({ where: { id: conversation.id }, data: { remindersStoppedAt: stop ? new Date() : null } });
      await writeAudit(tx, {
        entityType: "WhatsAppConversation",
        entityId: conversation.id,
        action: stop ? "FOLLOW_UP_OPT_OUT" : "FOLLOW_UP_OPT_IN",
        note: `${conversation.waId} wrote ${command} on WhatsApp: reminders ${stop ? "stopped" : "on again"}`,
      });
    });
  }
  return stop
    ? "Done. You won't get reminders or offers from TripNexio on WhatsApp any more. Important updates about your bookings will still reach you.\n\nWrite START to get reminders again."
    : "Reminders are on again. Write STOP any time to stop them.";
}
