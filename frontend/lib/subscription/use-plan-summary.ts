"use client";

import { useEffect, useState } from "react";
import { PLANS, isPlanId, type PlanDefinition } from "@/lib/subscription/plans";

export interface PlanSummary {
  plan: PlanDefinition | null;
  expiredAt: string | null;
  generationUsed: number;
  generationRemaining: number | null;
}

type PlanSummaryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: PlanSummary };

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseSummary(data: unknown): PlanSummary {
  const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const generation =
    record.generation && typeof record.generation === "object" ? (record.generation as Record<string, unknown>) : {};
  return {
    plan: isPlanId(record.planId) ? PLANS[record.planId] : null,
    expiredAt: typeof record.expiredAt === "string" ? record.expiredAt : null,
    generationUsed: readNumber(generation.used) ?? 0,
    generationRemaining: readNumber(generation.remaining),
  };
}

export function usePlanSummary() {
  const [state, setState] = useState<PlanSummaryState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/user/quota");
        if (!res.ok) throw new Error(`Quota request failed: ${res.status}`);
        const summary = parseSummary(await res.json());
        if (!cancelled) setState({ status: "ready", summary });
      } catch (err) {
        console.error("Load plan summary error:", err);
        if (!cancelled) setState({ status: "error" });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
