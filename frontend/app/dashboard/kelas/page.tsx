"use client";

import Link from "next/link";
import { useState } from "react";
import { BuatKelasDialog } from "@/components/kelas/BuatKelasDialog";
import { KelasGuruList } from "@/components/kelas/KelasGuruList";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { KelasListResponse } from "@/lib/kelas/types";

function LoadingList() {
  return (
    <div aria-busy="true" className="mt-8 space-y-3">
      <span className="sr-only" role="status">
        Memuat daftar kelas
      </span>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-64 w-full" />
        ))}
      </div>
    </div>
  );
}

function limitNote(data: KelasListResponse, aktif: number) {
  if (!data.punyaPaket) return "Membuat kelas membutuhkan paket aktif.";
  if (data.batasKelas === null) return `${aktif} kelas aktif.`;
  return `${aktif} dari ${data.batasKelas} kelas aktif sesuai paket Anda.`;
}

export default function KelasPage() {
  const { state, retry } = useResource<KelasListResponse>("/api/kelas", "Daftar kelas belum bisa dimuat");
  const [creating, setCreating] = useState(false);

  const data = state.status === "ready" ? state.data : null;
  const aktif = data?.kelas.filter((kelas) => !kelas.isArchived) ?? [];
  const arsip = data?.kelas.filter((kelas) => kelas.isArchived) ?? [];
  const canCreate = Boolean(data && data.punyaPaket && (data.batasKelas === null || aktif.length < data.batasKelas));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Kelas</h1>
          <p className="mt-2 text-base text-muted">
            {data ? limitNote(data, aktif.length) : "Siswa bergabung dengan kode kelas, lalu nilainya masuk ke rekap."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {data && canCreate && (
            <button type="button" onClick={() => setCreating(true)} className="btn-primary flex-1 sm:flex-none">
              Buat kelas
            </button>
          )}
          {data && !canCreate && (
            <Link href="/dashboard/billing" className="btn-outline flex-1 sm:flex-none">
              {data.punyaPaket ? "Lihat paket" : "Pilih paket"}
            </Link>
          )}
        </div>
      </div>

      {state.status === "loading" && <LoadingList />}

      {state.status === "error" && (
        <div className="mt-6">
          <LoadError title="Daftar kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        </div>
      )}

      {data && data.kelas.length === 0 && (
        <div className="mt-8">
          <MessagePanel
            title="Belum ada kelas"
            description="Buat kelas, lalu bagikan kodenya. Siswa yang bergabung bisa mengerjakan kuis dengan akun mereka."
            action={
              canCreate ? (
                <button type="button" onClick={() => setCreating(true)} className="btn-primary">
                  Buat kelas pertama
                </button>
              ) : (
                <Link href="/dashboard/billing" className="btn-primary">
                  Pilih paket
                </Link>
              )
            }
          />
        </div>
      )}

      {aktif.length > 0 && (
        <div className="mt-8">
          <KelasGuruList label="Kelas aktif" items={aktif} />
        </div>
      )}

      {arsip.length > 0 && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-foreground">Diarsipkan</h2>
          <p className="mt-1 text-base text-muted">Bisa dibaca, tetapi tidak menerima anggota atau kuis baru.</p>
          <div className="mt-4">
            <KelasGuruList label="Kelas yang diarsipkan" items={arsip} />
          </div>
        </div>
      )}

      <BuatKelasDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
