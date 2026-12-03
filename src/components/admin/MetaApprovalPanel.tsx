"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toaster";
import { ApiError, getJson, postJson } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import type { MetaApproval } from "@/lib/whatsapp/meta-template";

interface ApprovalRow {
  id: string;
  event: string;
  approval: MetaApproval;
  metaName: string | null;
  reason: string | null;
}
interface ApprovalData {
  configured: boolean;
  syncError: string | null;
  templates: ApprovalRow[];
}
interface SubmitResult {
  id: string;
  event: string;
  ok: boolean;
  message: string;
}

const APPROVAL_LABELS: Record<MetaApproval, { label: string; className: string }> = {
  APPROVED: { label: "Approved", className: "bg-success/10 text-success" },
  PENDING: { label: "Waiting for Meta", className: "bg-warning/15 text-warning" },
  REJECTED: { label: "Rejected", className: "bg-error/10 text-error" },
  CHANGED: { label: "Text changed, not sent yet", className: "bg-warning/15 text-warning" },
  NOT_SUBMITTED: { label: "Not sent yet", className: "bg-ink-primary/[0.06] text-ink-secondary" },
};
const APPROVAL_ORDER: MetaApproval[] = ["REJECTED", "CHANGED", "NOT_SUBMITTED", "PENDING", "APPROVED"];
const BATCH = 5;

/**
 * Client 3 Dec — all WhatsApp templates go to Meta's review from here in one click, and the approved names come back by
 * themselves. `refreshKey` reloads the list after a template was saved.
 */
export function MetaApprovalPanel({ refreshKey, onFind }: { refreshKey: unknown; onFind: (event: string) => void }) {
  const [data, setData] = useState<ApprovalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [problems, setProblems] = useState<SubmitResult[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await getJson<ApprovalData>("/api/admin/notification-templates/meta");
        if (cancelled) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Couldn't load the WhatsApp approval status.");
      } finally {
        if (!cancelled) setChecking(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [nonce, refreshKey]);

  if (error) {
    return (
      <ErrorState
        title="Couldn't load the WhatsApp approval status"
        description={error}
        action={
          <Button type="button" size="sm" onClick={() => setNonce((current) => current + 1)}>
            Try again
          </Button>
        }
      />
    );
  }
  if (!data) return <Skeleton className="h-28 w-full" />;

  const count = (approval: MetaApproval) => data.templates.filter((row) => row.approval === approval).length;
  // A rejected text needs new wording first; saving it makes the template "not sent" / "changed" again.
  const toSend = data.templates.filter((row) => row.approval === "NOT_SUBMITTED" || row.approval === "CHANGED");

  const handleSubmit = async () => {
    setProblems([]);
    setProgress({ done: 0, total: toSend.length });
    const failed: SubmitResult[] = [];
    let sent = 0;
    try {
      for (let index = 0; index < toSend.length; index += BATCH) {
        const results = await postJson<SubmitResult[]>("/api/admin/notification-templates/meta", { ids: toSend.slice(index, index + BATCH).map((row) => row.id) });
        failed.push(...results.filter((row) => !row.ok));
        sent += results.filter((row) => row.ok).length;
        setProgress({ done: Math.min(index + BATCH, toSend.length), total: toSend.length });
      }
      if (sent > 0) toast.success(`${sent} WhatsApp template${sent === 1 ? "" : "s"} sent to Meta.`);
      if (failed.length > 0) toast.error(`${failed.length} could not be sent. The reasons are listed below.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't send the templates to Meta. Please try again.");
    } finally {
      setProblems(failed);
      setProgress(null);
      setNonce((current) => current + 1);
    }
  };

  const rows = [...data.templates].sort((a, b) => APPROVAL_ORDER.indexOf(a.approval) - APPROVAL_ORDER.indexOf(b.approval) || a.event.localeCompare(b.event, "en", { numeric: true }));

  return (
    <section className="rounded-xl border border-hairline bg-surface-1 px-5 py-4" aria-label="WhatsApp approval by Meta">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink-heading">WhatsApp approval by Meta</h2>
          <p className="mt-1 text-xs text-ink-tertiary">
            WhatsApp delivers a message to a customer who hasn&apos;t written in the last 24 hours only with a text Meta approved. Emails need no approval.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            isLoading={checking}
            disabled={!data.configured || progress !== null}
            onClick={() => {
              setChecking(true);
              setNonce((current) => current + 1);
            }}
          >
            Check status
          </Button>
          <Button type="button" size="sm" isLoading={progress !== null} disabled={!data.configured || toSend.length === 0} onClick={() => void handleSubmit()}>
            {progress ? `Sending ${progress.done} of ${progress.total}` : `Send to Meta (${toSend.length})`}
          </Button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {APPROVAL_ORDER.filter((approval) => count(approval) > 0).map((approval) => (
          <span key={approval} className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", APPROVAL_LABELS[approval].className)}>
            {APPROVAL_LABELS[approval].label}: {count(approval)}
          </span>
        ))}
      </div>
      {!data.configured ? <p className="mt-3 text-xs text-warning">WhatsApp isn&apos;t connected on this server, so nothing can be sent to Meta.</p> : null}
      {data.syncError ? <p className="mt-3 text-xs text-error">{data.syncError}</p> : null}
      {problems.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1 rounded-lg border border-hairline p-3 text-xs text-ink-secondary" aria-label="Templates that could not be sent">
          {problems.map((row) => (
            <li key={row.id}>
              <button type="button" className="font-mono text-ink-accent hover:underline" onClick={() => onFind(row.event)}>
                {row.event}
              </button>
              : {row.message}
            </li>
          ))}
        </ul>
      ) : null}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-ink-secondary">Status of every template</summary>
        <div className="mt-2 max-h-96 overflow-auto">
          <table className="w-full min-w-[560px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline text-left font-semibold text-ink-secondary">
                <th className="px-2 py-2">Template</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Name at Meta</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-hairline last:border-b-0">
                  <td className="px-2 py-1.5">
                    <button type="button" className="font-mono text-ink-heading hover:text-ink-accent hover:underline" onClick={() => onFind(row.event)}>
                      {row.event}
                    </button>
                  </td>
                  <td className="px-2 py-1.5">
                    <span className={cn("rounded-full px-2 py-0.5 font-medium", APPROVAL_LABELS[row.approval].className)}>{APPROVAL_LABELS[row.approval].label}</span>
                    {row.reason ? <span className="ml-2 text-error">{row.reason}</span> : null}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-ink-tertiary">{row.metaName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
