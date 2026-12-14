"use client";

import Link from "next/link";
import { FEATURE_PITCH } from "@/components/pro/ProGate";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePlanSummary } from "@/lib/subscription/use-plan-summary";
import { planHasFeature } from "@/lib/subscription/plans";
import { AsistenChat } from "./AsistenChat";

interface AsistenPanelProps {
  kuisId: string | null;
  onNavigate: () => void;
}

export function AsistenPanel({ kuisId, onNavigate }: AsistenPanelProps) {
  const plan = usePlanSummary();

  if (plan.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4 p-5">
        <span className="sr-only" role="status">
          Memeriksa paket
        </span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (plan.status === "ready" && plan.summary.plan && planHasFeature(plan.summary.plan, "asisten")) {
    return <AsistenChat kuisId={kuisId} onNavigate={onNavigate} />;
  }

  return (
    <div className="p-5">
      <div className="rounded-xl border border-border bg-hero p-5">
        <p className="text-lg font-bold text-foreground">Asisten AI tersedia di paket Pro</p>
        <p className="mt-2 text-base leading-7 text-foreground">{FEATURE_PITCH.asisten}</p>
        {plan.status === "error" && (
          <p className="mt-2 text-base text-muted">
            Paket kamu belum bisa diperiksa. Muat ulang halaman jika kamu sudah berlangganan Pro.
          </p>
        )}
        <Link href="/payment/checkout?paket=pro" onClick={onNavigate} className="btn-primary mt-5 w-full">
          Lihat paket Pro
        </Link>
      </div>
    </div>
  );
}
