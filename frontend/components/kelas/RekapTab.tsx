"use client";

import { DownloadIcon } from "lucide-react";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { formatNilai, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { RekapResponse } from "@/lib/kelas/types";

export function RekapTab({ kelasId }: { kelasId: string }) {
  const { state, retry } = useResource<RekapResponse>(`/api/kelas/${kelasId}/rekap`, "Rekap nilai belum bisa dimuat");

  if (state.status === "loading") {
    return (
      <div aria-busy="true">
        <span className="sr-only" role="status">
          Memuat rekap nilai
        </span>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return <LoadError title="Rekap nilai belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />;
  }

  const { kuis, siswa } = state.data;

  if (kuis.length === 0 || siswa.length === 0) {
    return (
      <MessagePanel
        title="Rekap masih kosong"
        description={
          siswa.length === 0
            ? "Rekap muncul setelah siswa bergabung dan mengerjakan kuis kelas."
            : "Nilai muncul di sini setelah Anda mengakhiri kuis yang dipasang di kelas ini."
        }
      />
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-base text-muted">
          Nilai dari {kuis.length} kuis yang sudah selesai. Tanda strip berarti siswa tidak mengerjakan.
        </p>
        <a href={`/api/kelas/${kelasId}/rekap?format=csv`} download className="btn-outline w-full sm:w-auto">
          <DownloadIcon className="h-5 w-5" aria-hidden="true" />
          Unduh CSV
        </a>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Tabel rekap nilai, geser untuk melihat semua kolom">
        <table className="w-full min-w-[36rem] border-collapse text-left text-base">
          <caption className="sr-only">Rekap nilai siswa per kuis</caption>
          <thead className="bg-soft text-muted">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-soft px-4 py-3 font-semibold">
                Nama
              </th>
              {kuis.map((item) => (
                <th key={item.id} scope="col" className="max-w-[10rem] px-4 py-3 font-semibold">
                  <span className="line-clamp-2">{item.judul}</span>
                  <span className="block text-sm font-normal">KKM {item.kkm}</span>
                </th>
              ))}
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Rata-rata
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Remedial
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {siswa.map((row) => (
              <tr key={row.siswaId}>
                <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 font-semibold text-foreground">
                  {row.nama}
                  {row.status !== "aktif" && <span className="block text-sm font-normal text-muted">Tidak aktif</span>}
                </th>
                {kuis.map((item) => {
                  const nilai = row.nilai[item.id] ?? null;
                  const below = nilai !== null && nilai < item.kkm;
                  return (
                    <td key={item.id} className={`px-4 py-3 tabular-nums ${below ? "font-semibold text-danger-text" : "text-foreground"}`}>
                      {formatNilai(nilai)}
                      {below && <span className="sr-only"> di bawah KKM</span>}
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatNilai(row.rataRata)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-foreground">{row.jumlahRemedial}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
