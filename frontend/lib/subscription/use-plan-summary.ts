"use client";

import { useEffect, useState } from "react";
import { resolvePlan, type PlanDefinition } from "@/lib/subscription/plans";
import { readJson } from "@/lib/api/client";

export interface QuotaLine {
  used: number;
  limit: number | null;
  remaining: number | null;
}

export interface NextPeriod {
  plan: PlanDefinition;
  startsAt: string;
}

export interface PlanSummary {
  plan: PlanDefinition | null;
  expiredAt: string | null;
  generation: QuotaLine;
  chatbot: QuotaLine;
  paper: QuotaLine;
  next: NextPeriod | null;
}

type PlanSummaryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: PlanSummary };

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function parseQuota(value: unknown): QuotaLine {
  const record = readRecord(value);
  return {
    used: readNumber(record.used) ?? 0,
    limit: readNumber(record.limit),
    remaining: readNumber(record.remaining),
  };
}

export function parseNext(value: unknown): NextPeriod | null {
  const record = readRecord(value);
  const plan = resolvePlan(record.planCode);
  if (!plan || typeof record.startsAt !== "string") return null;
  return { plan, startsAt: record.startsAt };
}

export function parseSummary(data: unknown): PlanSummary {
  const record = readRecord(data);
  return {
    plan: resolvePlan(record.planCode ?? record.planId),
    expiredAt: typeof record.expiredAt === "string" ? record.expiredAt : null,
    generation: parseQuota(record.generation),
    chatbot: parseQuota(record.chatbot),
    paper: parseQuota(record.paper),
    next: parseNext(record.next),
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
        const summary = parseSummary(await readJson(res));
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
