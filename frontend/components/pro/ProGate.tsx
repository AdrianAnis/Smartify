"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePlanSummary } from "@/lib/subscription/use-plan-summary";
import { PRO_FEATURE_NAMES, planHasFeature, type ProFeature } from "@/lib/subscription/plans";

export const FEATURE_PITCH: Record<ProFeature, string> = {
  kisiKisi: "Smartify menyusun indikator dan level kognitif untuk setiap soal, lalu kisi-kisinya bisa diunduh sebagai Word atau Excel.",
  remedial: "Smartify memilih siswa di bawah KKM dan membuat soal baru dari topik yang paling banyak salah.",
  paperCheck: "Foto lembar jawaban siswa, Smartify membaca jawabannya dan menilai setiap nomor untuk kamu tinjau.",
  asisten: "Tanya soal kuis, hasil siswa, dan topik yang sulit, lalu minta Smartify menyiapkan kisi-kisi atau remedial dengan konfirmasi kamu.",
};

export function ProGate({ feature, children }: { feature: ProFeature; children: ReactNode }) {
  const state = usePlanSummary();

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4">
        <span className="sr-only" role="status">
          Memeriksa paket
        </span>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (state.status === "ready" && state.summary.plan && planHasFeature(state.summary.plan, feature)) {
    return <>{children}</>;
  }

  const name = PRO_FEATURE_NAMES[feature];
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{name}</h1>
      <section aria-labelledby="pro-gate-title" className="mt-6 rounded-xl border border-secondary/20 bg-secondary-tint p-6 sm:p-8">
        <h2 id="pro-gate-title" className="text-xl font-bold text-foreground">
          {name} tersedia di paket Pro
        </h2>
        <p className="mt-2 max-w-2xl text-base text-foreground">{FEATURE_PITCH[feature]}</p>
        {state.status === "error" && (
          <p className="mt-2 text-base text-muted">Paket kamu belum bisa diperiksa. Muat ulang halaman jika kamu sudah berlangganan Pro.</p>
        )}
        <Link href="/payment/checkout?paket=pro" className="btn-secondary mt-6 w-full sm:w-auto">
          Lihat paket Pro
        </Link>
      </section>
    </div>
  );
}
