"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ListIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PenjelasanPanel } from "@/components/siswa/PenjelasanPanel";
import { LoadError } from "@/components/ui/LoadError";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { MateriDetailSiswa, MateriRingkas } from "@/lib/materi/konten";

interface TopikListProps {
  topik: MateriRingkas["topik"];
  index: number;
  onPilih: (index: number) => void;
}

function TopikList({ topik, index, onPilih }: TopikListProps) {
  return (
    <ol className="space-y-1">
      {topik.map((item, i) => {
        const current = i === index;
        return (
          <li key={item.judul}>
            <button
              type="button"
              onClick={() => onPilih(i)}
              aria-current={current ? "step" : undefined}
              className={`focus-ring flex min-h-12 w-full cursor-pointer items-start gap-3 rounded-md px-3 py-3 text-left text-base transition-colors ${
                current ? "bg-primary-tint font-semibold text-primary-strong" : "text-foreground hover:bg-soft active:bg-soft"
              }`}
            >
              <span className="w-6 shrink-0 tabular-nums">{i + 1}.</span>
              <span className="min-w-0 break-words">{item.judul}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function MateriSiswaPage() {
  const { id } = useParams<{ id: string }>();
  const { state, retry } = useResource<MateriDetailSiswa>(`/api/siswa/materi/${id}`, "Materi belum bisa dimuat");
  const [aktif, setAktif] = useState(0);
  const [daftarOpen, setDaftarOpen] = useState(false);

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4">
        <span className="sr-only" role="status">
          Memuat materi
        </span>
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-4">
        <LoadError title="Materi belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        <Link href="/siswa/kelas" className="btn-outline w-full sm:w-auto">
          Kembali ke daftar kelas
        </Link>
      </div>
    );
  }

  const { materi, kelas } = state.data;
  const index = Math.min(aktif, materi.topik.length - 1);
  const topik = materi.topik[index];

  const pilih = (next: number) => {
    setAktif(next);
    setDaftarOpen(false);
    document.getElementById("penjelasan")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      <Link
        href={`/siswa/kelas/${kelas.id}`}
        className="focus-ring inline-flex min-h-11 items-center rounded text-base font-semibold text-primary-strong hover:underline"
      >
        {kelas.nama}
      </Link>
      <h1 className="mt-1 break-words text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{materi.judul}</h1>
      <p className="mt-2 text-base text-muted">Penjelasan setiap topik disesuaikan dengan profil belajar Anda.</p>

      {topik && (
        <div className="sticky top-[4.5rem] z-20 mt-6 flex items-center gap-3 rounded-xl border border-border bg-card py-2 pl-4 pr-2 lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-primary-strong">
              Topik {index + 1} dari {materi.topik.length}
            </p>
            <p className="truncate text-base font-semibold text-foreground">{topik.judul}</p>
          </div>
          <button
            type="button"
            onClick={() => setDaftarOpen(true)}
            aria-haspopup="dialog"
            className="focus-ring inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-field-line px-3 text-base font-semibold text-foreground transition-colors hover:bg-soft active:bg-soft"
          >
            <ListIcon className="h-5 w-5" aria-hidden="true" />
            Topik
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Topik materi" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <TopikList topik={materi.topik} index={index} onPilih={pilih} />
        </nav>

        <div id="penjelasan" className="scroll-mt-40 lg:scroll-mt-24">
          {topik ? (
            <PenjelasanPanel key={index} materiId={materi.id} index={index} topik={topik} />
          ) : (
            <p className="text-base text-muted">Materi ini belum punya topik.</p>
          )}
          {materi.topik.length > 1 && (
            <div className="mt-10 grid grid-cols-2 gap-3 sm:flex sm:justify-between">
              {index > 0 ? (
                <button type="button" onClick={() => pilih(index - 1)} className="btn-outline w-full gap-2 sm:w-auto">
                  <ChevronLeftIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Sebelumnya
                </button>
              ) : (
                <span />
              )}
              {index < materi.topik.length - 1 && (
                <button type="button" onClick={() => pilih(index + 1)} className="btn-primary w-full gap-2 sm:w-auto">
                  Lanjut
                  <ChevronRightIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <Sheet open={daftarOpen} title="Topik materi" onClose={() => setDaftarOpen(false)}>
        <nav aria-label="Topik materi" className="p-3">
          <TopikList topik={materi.topik} index={index} onPilih={pilih} />
        </nav>
      </Sheet>
    </div>
  );
}
