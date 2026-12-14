"use client";

import { useState } from "react";
import { PlanPickerModal } from "@/components/billing/PlanPickerModal";
import { usePlanSummary } from "@/lib/subscription/use-plan-summary";

export function PlanButton() {
  const state = usePlanSummary();
  const [open, setOpen] = useState(false);
  const plan = state.status === "ready" ? state.summary.plan : null;

  if (state.status !== "ready") return null;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary min-h-10 px-4 py-2">
        {plan ? `Paket ${plan.name}` : "Pilih paket"}
      </button>
      <PlanPickerModal isOpen={open} onClose={() => setOpen(false)} currentPlanId={plan?.id ?? null} />
    </>
  );
}
