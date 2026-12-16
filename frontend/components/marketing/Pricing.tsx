"use client";

import { useState } from "react";
import { formatPlanPrice, formatRupiah } from "@/lib/subscription/plan-features";
import {
  ENTERPRISE_CONTACT_URL,
  PLAN_BY_CODE,
  SERVICE_FEE_RATE,
  planCodeFor,
  quoteFor,
  type PlanCadence,
  type PlanDefinition,
} from "@/lib/subscription/plans";
import { REGISTER } from "./content/site";
import { CheckList } from "./lists";
import { ButtonLink } from "./ui";

const CADENCES: { value: PlanCadence; label: string }[] = [
  { value: "monthly", label: "30 hari" },
  { value: "weekly", label: "7 hari" },
];

interface TierCopy {
  name: string;
  fit: string;
  points: (plan: PlanDefinition) => string[];
  action: { href: string; label: string };
}

const TIERS: Record<PlanDefinition["id"], TierCopy> = {
  starter: {
    name: "Starter",
    fit: "Cocok untuk mulai",
    points: (plan) => [
      `Buat soal ${plan.generatePerPeriod} kali`,
      `Sampai ${plan.maxQuestionsPerGenerate} soal sekali buat`,
      "Pilihan ganda atau isian singkat",
      "Nilai dan analisis otomatis",
    ],
    action: { href: REGISTER.href, label: "Mulai dengan Starter" },
  },
  pro: {
    name: "Pro",
    fit: "Untuk yang rutin memberi remedial",
    points: (plan) => [
      `Buat soal ${plan.generatePerPeriod} kali`,
      `Sampai ${plan.maxQuestionsPerGenerate} soal sekali buat`,
      "Soal campuran dan tingkat Sulit",
      "Soal remedial dan kisi-kisi",
      "Semua yang ada di Starter",
    ],
    action: { href: REGISTER.href, label: "Mulai dengan Pro" },
  },
  enterprise: {
    name: "Enterprise",
    fit: "Untuk sekolah dengan banyak guru",
    points: () => ["Jumlah soal sesuai kesepakatan", "Semua fitur Pro", "Harga dibicarakan bersama sekolah"],
    action: { href: ENTERPRISE_CONTACT_URL, label: "Bicarakan kebutuhan sekolah" },
  },
};

export function Pricing() {
  const [cadence, setCadence] = useState<PlanCadence>("monthly");
  const starterCode = planCodeFor("starter", cadence);
  const plans = [
    PLAN_BY_CODE[starterCode],
    PLAN_BY_CODE[planCodeFor("pro", cadence)],
    PLAN_BY_CODE.enterprise,
  ];

  return (
    <>
      <fieldset className="mx-auto mb-10 flex w-fit rounded-full bg-primary-tint p-1">
        <legend className="sr-only">Masa berlaku paket</legend>
        {CADENCES.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center rounded-full px-6 text-base font-semibold text-foreground has-checked:bg-white has-checked:text-primary-strong has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="masa-paket"
              value={value}
              checked={cadence === value}
              onChange={() => setCadence(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <ul className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const tier = TIERS[plan.id];
          const dark = plan.id === "pro";
          return (
            <li
              key={plan.id}
              className={`flex flex-col rounded-[28px] border p-7 sm:p-8 ${
                dark ? "on-dark border-primary-deep bg-primary-deep text-blue-100" : "border-border bg-white"
              }`}
            >
              <h3 className="text-xl">{tier.name}</h3>
              <p className="mt-1 text-base">{tier.fit}</p>
              <p className="mt-6" aria-live="polite">
                {plan.priceIdr === null ? (
                  <span className="font-display text-3xl font-extrabold tracking-tight text-foreground">Sesuai kebutuhan</span>
                ) : (
                  <>
                    <span
                      className={`font-display text-4xl font-extrabold tracking-tight tabular-nums ${dark ? "text-white" : "text-foreground"}`}
                    >
                      {formatPlanPrice(plan)}
                    </span>{" "}
                    <span className="whitespace-nowrap text-base">untuk {plan.durationDays} hari</span>
                  </>
                )}
              </p>
              <CheckList
                items={tier.points(plan)}
                className={`mb-8 mt-6 text-base ${dark ? "[&_svg]:text-blue-200" : ""}`}
              />
              <ButtonLink
                href={tier.action.href}
                variant={dark ? "primary" : "ghost"}
                arrow={dark}
                className="mt-auto w-full"
              >
                {tier.action.label}
              </ButtonLink>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-6 max-w-2xl text-center text-base">
        Dibayar lewat QRIS, belum termasuk biaya layanan {SERVICE_FEE_RATE * 100}%. Contoh: Starter {PLAN_BY_CODE[starterCode].durationDays}{" "}
        hari menjadi {formatRupiah(quoteFor(starterCode).totalIdr)}. Tidak diperpanjang otomatis.
      </p>
    </>
  );
}
