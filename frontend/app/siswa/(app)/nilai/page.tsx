"use client";

import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { formatNilai, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { KuisSiswaDiKelas, NilaiSiswaResponse } from "@/lib/kelas/types";

function HasilKuis({ kuis }: { kuis: KuisSiswaDiKelas }) {
  if (kuis.nilai === null) {
    return <p className="text-base text-muted">{kuis.dikerjakan ? "Belum dinilai" : "Tidak ikut"}</p>;
  }
  return (
    <>
      <p className="text-2xl font-bold tabular-nums text-foreground">{formatNilai(kuis.nilai)}</p>
      <p className="text-sm">
        <span className="text-muted">KKM {kuis.kkm}, </span>
        <span className={kuis.lulus ? "font-semibold text-success-text" : "font-semibold text-danger-text"}>
          {kuis.lulus ? "Lulus" : "Perlu remedial"}
        </span>
      </p>
    </>
  );
}

export default function NilaiPage() {
  const { state, retry } = useResource<NilaiSiswaResponse>("/api/siswa/nilai", "Nilai belum bisa dimuat");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Nilai</h1>
        <p className="mt-2 text-base text-muted">Nilai kuis yang sudah ditutup guru, dikelompokkan per pelajaran.</p>
      </div>

      {state.status === "loading" && (
        <div aria-busy="true" className="space-y-4">
          <span className="sr-only" role="status">
            Memuat nilai
          </span>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {state.status === "error" && <LoadError title="Nilai belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />}

      {state.status === "ready" && state.data.mapel.length === 0 && (
        <MessagePanel title="Belum ada nilai" description="Nilai muncul di sini setelah guru menutup kuis yang Anda kerjakan." />
      )}

      {state.status === "ready" &&
        state.data.mapel.map((group, index) => {
          const headingId = `mapel-${index}`;
          return (
            <section key={group.mapel} aria-labelledby={headingId}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id={headingId} className="text-xl font-bold text-foreground">
                  {group.mapel}
                </h2>
                {group.rataRata !== null && (
                  <p className="text-base text-muted">
                    Rata-rata <span className="font-semibold tabular-nums text-foreground">{formatNilai(group.rataRata)}</span>
                  </p>
                )}
              </div>
              <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {group.kuis.map((kuis) => (
                  <li key={kuis.id} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-foreground">{kuis.judul}</p>
                      <p className="text-base text-muted">{kuis.kelas.nama}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <HasilKuis kuis={kuis} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
    </div>
  );
}
