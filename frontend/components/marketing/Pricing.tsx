"use client";

import { useState } from "react";
import { formatPlanPrice } from "@/lib/subscription/plan-features";
import {
  ENTERPRISE_CONTACT_URL,
  PLANS,
  PLAN_BY_CODE,
  PLAN_IDS,
  planCodeFor,
  type PlanCadence,
  type PlanDefinition,
  type PlanId,
} from "@/lib/subscription/plans";
import { REGISTER } from "./content/site";
import { CheckList } from "./lists";
import { ButtonLink } from "./ui";

const CADENCES: { value: PlanCadence; label: string }[] = [
  { value: "monthly", label: "30 hari" },
  { value: "weekly", label: "7 hari" },
];

interface TierCopy {
  fit: string;
  includes?: string;
  points: (plan: PlanDefinition) => string[];
}

const TIERS: Record<PlanId, TierCopy> = {
  starter: {
    fit: "Untuk ulangan harian",
    points: (plan) => [
      `Kuota pembuatan soal ${plan.generatePerPeriod} kali dalam ${plan.durationDays} hari`,
      `Sampai ${plan.maxQuestionsPerGenerate} soal setiap kali dibuat`,
      "Materi dari PDF atau foto buku",
      "Pilihan ganda atau isian singkat",
      "Kunci dan penjelasan di setiap soal",
      "Nilai otomatis dan analisis per topik",
      "Unduh nilai kuis ke Excel dan rekap kelas ke CSV",
    ],
  },
  pro: {
    fit: "Untuk guru yang rutin mengadakan remedial",
    includes: "Semua isi Starter, ditambah:",
    points: (plan) => [
      `Kuota pembuatan soal ${plan.generatePerPeriod} kali dalam ${plan.durationDays} hari`,
      `Sampai ${plan.maxQuestionsPerGenerate} soal setiap kali dibuat`,
      "Soal remedial dari semua topik kuis asal",
      "Kisi-kisi untuk administrasi",
      "Tingkat kesulitan Sulit",
      "Pilihan ganda dan isian dalam satu kuis",
    ],
  },
  enterprise: {
    fit: "Untuk sekolah dengan banyak guru",
    includes: "Semua isi Pro, ditambah:",
    points: () => [
      "Dipakai beberapa guru di satu sekolah",
      "Kuota pembuatan soal sesuai kebutuhan",
      "Jumlah soal per pembuatan bisa disesuaikan",
      "Harga dibicarakan langsung dengan tim",
    ],
  },
};

export function Pricing() {
  const [cadence, setCadence] = useState<PlanCadence>("monthly");

  return (
    <div>
      <fieldset className="mx-auto mb-10 flex w-fit rounded-(--r) bg-primary-tint p-1.5">
        <legend className="sr-only">Masa pakai paket</legend>
        {CADENCES.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center rounded-(--r-in) px-6 text-base font-semibold text-slate-700 transition-colors has-checked:bg-white has-checked:text-primary-strong has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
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
      <ul className="mx-auto grid max-w-lg gap-5 lg:max-w-none lg:grid-cols-3">
        {PLAN_IDS.map((id) => {
          const plan = id === "enterprise" ? PLAN_BY_CODE.enterprise : PLAN_BY_CODE[planCodeFor(id, cadence)];
          const { fit, includes, points } = TIERS[id];
          const featured = id === "pro";
          const custom = plan.priceIdr === null;
          return (
            <li key={id} className={`site-plan ${featured ? "on-dark" : ""}`}>
              <h3 className="text-2xl">{PLANS[id].name}</h3>
              <p className="mt-1 lg:min-h-14 xl:min-h-0">{fit}</p>
              <p className="mt-7" aria-live={custom ? undefined : "polite"}>
                <span
                  className={`font-display flex min-h-11 items-center font-extrabold leading-none tracking-tight tabular-nums ${featured ? "text-white" : ""} ${custom ? "text-[1.75rem]" : "text-[2.625rem]"}`}
                >
                  {custom ? "Sesuai kebutuhan" : formatPlanPrice(plan)}
                </span>
                <span className="mt-2 block">{custom ? "menyesuaikan jumlah guru" : `untuk ${plan.durationDays} hari`}</span>
              </p>
              <ButtonLink
                href={custom ? ENTERPRISE_CONTACT_URL : REGISTER.href}
                variant={featured ? "white" : "ghost"}
                className="mt-7 w-full"
              >
                {custom ? "Hubungi kami" : `Pilih ${PLANS[id].name}`}
              </ButtonLink>
              <div className={`mt-8 ${featured ? "text-white" : "text-foreground"}`}>
                {includes && <p className="mb-4 font-semibold">{includes}</p>}
                <CheckList items={points(plan)} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
