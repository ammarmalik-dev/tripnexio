"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/forms/TextField";
import { toast } from "@/components/ui/Toaster";
import { ApiError, postJson } from "@/lib/api/client";
import type { CouponService } from "@/lib/coupons/service-restriction";

/**
 * Client doc 16 Nov (I11) — Manual Lead: enter an amount, the coupon code is generated (single use, this service, 7 days)
 * and applied to the lead at once. The same staff cap as CRM → Coupons applies; a ready code can be typed instead.
 */
export function ManualLeadCoupon({ serviceType, field, onCreated }: { serviceType: CouponService; field: ReactNode; onCreated: (code: string) => void }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const create = async () => {
    const value = Number(amount);
    if (!Number.isInteger(value) || value < 1) {
      setError("Enter a whole rupee amount");
      return;
    }
    setError("");
    setCreating(true);
    try {
      const coupon = await postJson<{ code: string }>("/api/crm/coupons", { amount: value, serviceTypes: [serviceType] });
      onCreated(coupon.code);
      setAmount("");
      toast.success(`Coupon ${coupon.code} created and applied.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? (caught.fieldErrors?.amount?.[0] ?? caught.message) : "Couldn't create the coupon.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {field}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label="Or create a coupon (₹ off)"
            name="newCouponAmount"
            type="number"
            min={1}
            step={1}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            error={error || undefined}
          />
        </div>
        <Button type="button" size="md" variant="ghost" className="mt-7" onClick={() => void create()} isLoading={creating} disabled={creating || amount.trim() === ""}>
          Create &amp; Apply
        </Button>
      </div>
    </div>
  );
}
