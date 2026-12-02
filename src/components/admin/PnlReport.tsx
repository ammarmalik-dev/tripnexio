"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/forms/TextField";
import { getJson, ApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";

interface ExpenseCategoryTotal {
  categoryId: string;
  categoryName: string;
  total: string;
}

interface PnlReportData {
  from: string;
  to: string;
  paymentCount: number;
  grossSale: string;
  couponDiscount: string;
  netSale: string;
  vendorCost: string;
  margin: string;
  collected: string;
  gatewayCharged: string;
  gatewayFees: string;
  netReceived: string;
  gatewayCost: string;
  gstCollected: string;
  refunds: string;
  expensesByCategory: ExpenseCategoryTotal[];
  totalExpenses: string;
  netPnl: string;
  assumptions: string[];
}

type FetchState = "loading" | "success" | "error";

function money(value: string): string {
  const number = Number(value);
  return `${number < 0 ? "-" : ""}₹${Math.abs(number).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function firstOfMonth(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
}
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function LineItem({ label, value, muted, emphasis }: { label: string; value: string; muted?: boolean; emphasis?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={cn("text-sm", muted ? "text-ink-tertiary" : "text-ink-secondary")}>{label}</span>
      <span className={cn("text-sm font-medium", emphasis ? "text-lg font-semibold text-ink-heading" : "text-ink-primary")}>{money(value)}</span>
    </div>
  );
}

/** Step 28 (audit §4.8) — ADMIN.md §29's P&L report. Reporting-only, no write path here. */
export function PnlReport() {
  const [from, setFrom] = useState(firstOfMonth);
  const [to, setTo] = useState(today);
  const [state, setState] = useState<FetchState>("loading");
  const [report, setReport] = useState<PnlReportData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState("loading");
      try {
        const result = await getJson<PnlReportData>(`/api/admin/pnl-report?from=${from}&to=${to}`);
        if (cancelled) return;
        setReport(result);
        setState("success");
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof ApiError ? error.message : "Couldn't load the P&L report. Please try again.");
        setState("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [from, to, reloadNonce]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-hairline bg-surface-1 p-5">
        <TextField label="From" name="from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        <TextField label="To" name="to" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        {/* Client 2026-10-28 — Refresh at the right of the filter line, the same height as the date fields. */}
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" size="md" variant="ghost" onClick={() => setReloadNonce((current) => current + 1)}>
            Refresh
          </Button>
        </div>
      </div>

      {state === "loading" ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-64 w-full" />
        </div>
      ) : state === "error" ? (
        <ErrorState
          title="Couldn't load the P&L report"
          description={errorMessage}
          action={
            <Button type="button" size="sm" onClick={() => setReloadNonce((current) => current + 1)}>
              Try again
            </Button>
          }
        />
      ) : report ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-xl border border-hairline bg-surface-1 p-5">
            <h2 className="mb-2 text-sm font-semibold text-ink-heading">Sales &amp; Margin</h2>
            <LineItem label="Gross Sale" value={report.grossSale} />
            <LineItem label="Coupon Discount" value={`-${report.couponDiscount}`} muted />
            <div className="border-t border-hairline pt-1.5">
              <LineItem label="Net Sale" value={report.netSale} />
            </div>
            <LineItem label="Vendor Cost" value={`-${report.vendorCost}`} muted />
            <div className="border-t border-hairline pt-1.5">
              <LineItem label="Margin (cross-check)" value={report.margin} />
            </div>
            <p className="mt-2 text-xs text-ink-tertiary">{report.paymentCount} successful payment(s) in this range.</p>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-hairline bg-surface-1 p-5">
            <h2 className="mb-2 text-sm font-semibold text-ink-heading">Collection &amp; Gateway</h2>
            <LineItem label="Amount Collected" value={report.collected} />
            <LineItem label="Gateway Fee (kept by the gateway)" value={`-${report.gatewayFees}`} muted />
            <div className="border-t border-hairline pt-1.5">
              <LineItem label="Net Received" value={report.netReceived} />
            </div>
            <LineItem label="Gateway Charge Paid by Customers" value={report.gatewayCharged} muted />
            <LineItem label="Gateway Cost to Us" value={report.gatewayCost} muted />
            <LineItem label="GST Collected" value={report.gstCollected} muted />
            <LineItem label="Refunds" value={`-${report.refunds}`} muted />
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-hairline bg-surface-1 p-5 lg:col-span-2">
            <h2 className="mb-2 text-sm font-semibold text-ink-heading">Expenses by Category</h2>
            {report.expensesByCategory.length === 0 ? (
              <p className="text-sm text-ink-tertiary">No expenses recorded in this range.</p>
            ) : (
              report.expensesByCategory.map((entry) => <LineItem key={entry.categoryId} label={entry.categoryName} value={`-${entry.total}`} muted />)
            )}
            <div className="border-t border-hairline pt-1.5">
              <LineItem label="Total Expenses" value={`-${report.totalExpenses}`} />
            </div>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-ink-accent/30 bg-ink-accent/5 p-5 lg:col-span-2">
            <LineItem label="Net P&L" value={report.netPnl} emphasis />
            <p className="mt-1 text-xs text-ink-tertiary">Net Sale − Vendor Cost − Gateway Cost to Us − Refunds − Total Expenses</p>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-hairline bg-surface-1 p-5 lg:col-span-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-ink-tertiary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink-heading">Assumptions</h2>
            </div>
            <ul className="list-disc pl-5 text-xs text-ink-tertiary">
              {report.assumptions.map((assumption) => (
                <li key={assumption}>{assumption}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
