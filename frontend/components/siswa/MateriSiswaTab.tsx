"use client";

import Link from "next/link";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { formatTanggal, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { MateriSiswaResponse } from "@/lib/materi/konten";

export function MateriSiswaTab({ kelasId }: { kelasId: string }) {
  const { state, retry } = useResource<MateriSiswaResponse>(`/api/siswa/kelas/${kelasId}/materi`, "Materi belum bisa dimuat");

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Memuat materi
        </span>
        {[0, 1].map((index) => (
          <Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return <LoadError title="Materi belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />;
  }

  if (state.data.materi.length === 0) {
    return (
      <MessagePanel
        title="Belum ada materi"
        description="Materi dari guru muncul di sini, lengkap dengan penjelasan yang disesuaikan untuk Anda."
      />
    );
  }

  return (
    <ul aria-label="Materi di kelas ini" className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {state.data.materi.map((item) => (
        <li key={item.id}>
          <Link
            href={`/siswa/materi/${item.id}`}
            className="focus-ring flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-soft active:bg-soft sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <span className="min-w-0">
              <span className="block break-words text-base font-semibold text-foreground">{item.judul}</span>
              <span className="block text-base text-muted">
                {item.topik.length} topik, dibagikan {formatTanggal(item.dibuatPada)}
              </span>
            </span>
            <span className="shrink-0 text-base font-semibold text-primary-strong">Pelajari</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
