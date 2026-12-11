"use client";

import { useState } from "react";
import Link from "next/link";
import { IconCheck, IconExcluded } from "@/components/icons/SmartifyIcons";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import {
  ENTERPRISE_CONTACT_URL,
  PLAN_BY_CODE,
  planCodeFor,
  weeklyEquivalent,
  type CheckoutPlanId,
  type PlanCadence,
  type PlanDefinition,
  type PlanId,
} from "@/lib/subscription/plans";
import { describePlanFeatures, formatRupiah } from "@/lib/subscription/plan-features";

const CHECKOUT_TIERS: CheckoutPlanId[] = ["starter", "pro"];

function FeatureList({ plan }: { plan: PlanDefinition }) {
  return (
    <ul className="mt-6 flex-1 space-y-3">
      {describePlanFeatures(plan).map((feature) => (
        <li
          key={feature.label}
          className={`flex items-start gap-3 text-base leading-6 ${feature.included ? "text-foreground" : "text-muted-foreground"}`}
        >
          {feature.included ? (
            <IconCheck className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <IconExcluded className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
          <span>
            {!feature.included && <span className="sr-only">Tidak termasuk: </span>}
            {feature.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TierCard({
  tier,
  cadence,
  isCurrent,
  onNavigate,
}: {
  tier: CheckoutPlanId;
  cadence: PlanCadence;
  isCurrent: boolean;
  onNavigate?: () => void;
}) {
  const plan = PLAN_BY_CODE[planCodeFor(tier, cadence)];
  const monthly = PLAN_BY_CODE[planCodeFor(tier, "monthly")];
  const weekly = cadence === "weekly";

  return (
    <article className={`flex flex-col rounded-md border p-6 ${isCurrent ? "border-primary bg-primary-tint/40" : "border-border bg-card"}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-primary-strong">{monthly.name}</h3>
        {isCurrent && <span className="text-base font-semibold text-primary-strong">Paket saat ini</span>}
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
        {formatRupiah(plan.priceIdr ?? 0)}
        <span className="ml-1 text-base font-medium text-muted">/ {weekly ? "minggu" : "bulan"}</span>
      </p>
      <p className="mt-1 text-base text-muted">
        {weekly ? "Dibayar setiap 7 hari" : `setara ${formatRupiah(weeklyEquivalent(monthly.priceIdr ?? 0))} per minggu`}
      </p>

      <FeatureList plan={plan} />

      <Link href={`/payment/checkout?paket=${plan.code}`} onClick={onNavigate} className="btn-primary mt-8 w-full justify-center">
        Pilih paket ini
      </Link>
    </article>
  );
}

function EnterpriseCard({ isCurrent }: { isCurrent: boolean }) {
  const plan = PLAN_BY_CODE.enterprise;
  return (
    <article className={`flex flex-col rounded-md border p-6 ${isCurrent ? "border-primary bg-primary-tint/40" : "border-border bg-card"}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-primary-strong">{plan.name}</h3>
        {isCurrent && <span className="text-base font-semibold text-primary-strong">Paket saat ini</span>}
      </div>
      <p className="mt-4 text-base text-muted">Harga dan kuota disusun sesuai kebutuhan sekolah.</p>
      <FeatureList plan={plan} />
      <a href={ENTERPRISE_CONTACT_URL} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8 w-full justify-center">
        Hubungi kami
        <span className="sr-only"> (membuka tab baru)</span>
      </a>
    </article>
  );
}

const CADENCE_TABS: TabItem<PlanCadence>[] = [
  { id: "monthly", label: "Bulanan (lebih hemat)" },
  { id: "weekly", label: "Mingguan" },
];

export function PlanCatalog({ currentTier, onNavigate }: { currentTier: PlanId | null; onNavigate?: () => void }) {
  const [cadence, setCadence] = useState<PlanCadence>("monthly");
  return (
    <Tabs label="Masa berlaku paket" tabs={CADENCE_TABS} active={cadence} onChange={setCadence}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CHECKOUT_TIERS.map((tier) => (
          <TierCard key={tier} tier={tier} cadence={cadence} isCurrent={currentTier === tier} onNavigate={onNavigate} />
        ))}
        <EnterpriseCard isCurrent={currentTier === "enterprise"} />
      </div>
    </Tabs>
  );
}
