"use client";

import { useState } from "react";
import { GabungKelasButton } from "@/components/siswa/GabungKelasButton";
import { KelasSiswaList } from "@/components/siswa/KelasSiswaList";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, requestJson } from "@/lib/api/client";
import { useAutoRefresh } from "@/lib/api/use-auto-refresh";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { KelasTerbaruSiswa, PermintaanSiswa } from "@/lib/kelas/types";

interface KelasSiswaResponse {
  kelas: KelasTerbaruSiswa[];
  permintaan: PermintaanSiswa[];
}

function PermintaanList({ items, onChanged }: { items: PermintaanSiswa[]; onChanged: () => void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const batalkan = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await requestJson(`/api/siswa/kelas/${id}/permintaan`, { method: "DELETE" }, "Permintaan belum bisa dibatalkan");
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Permintaan belum bisa dibatalkan"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="permintaan-heading" className="mt-10">
      <h2 id="permintaan-heading" className="text-lg font-semibold text-foreground">
        Permintaan bergabung
      </h2>
      <p className="mt-1 text-base text-muted">Kelas terbuka untuk Anda setelah guru menyetujui permintaan.</p>
      {error && (
        <p role="alert" className="mt-3 text-base text-danger-text">
          {error}
        </p>
      )}
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {items.map((kelas) => (
          <li key={kelas.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">{kelas.nama}</p>
              <p className="mt-0.5 text-base text-muted">
                {kelas.status === "menunggu"
                  ? `Menunggu persetujuan ${kelas.namaGuru}`
                  : `Ditolak oleh ${kelas.namaGuru}. Hubungi guru jika ini keliru.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => batalkan(kelas.id)}
              disabled={busyId !== null}
              className="btn-outline-danger w-full shrink-0 sm:w-auto"
            >
              {busyId === kelas.id ? "Memproses..." : kelas.status === "menunggu" ? "Batalkan" : "Hapus dari daftar"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function KelasSiswaListPage() {
  const { state, retry, refresh } = useResource<KelasSiswaResponse>("/api/siswa/kelas", "Daftar kelas belum bisa dimuat");
  useAutoRefresh(refresh, state.status === "ready" && state.data.permintaan.some((item) => item.status === "menunggu"));
  const kelas = state.status === "ready" ? state.data.kelas : [];
  const permintaan = state.status === "ready" ? state.data.permintaan : [];
  const kosong = state.status === "ready" && kelas.length === 0 && permintaan.length === 0;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Kelas</h1>
          <p className="mt-2 text-base text-muted">Materi, kuis, dan nilai dari guru Anda ada di setiap kelas.</p>
        </div>
        <div className="flex items-center gap-3">
          {!kosong && <GabungKelasButton onRequested={refresh} className="flex-1 sm:flex-none" />}
        </div>
      </div>

      {state.status === "loading" && (
        <div aria-busy="true" className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <span className="sr-only" role="status">
            Memuat daftar kelas
          </span>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-64 w-full" />
          ))}
        </div>
      )}

      {state.status === "error" && (
        <div className="mt-8">
          <LoadError title="Daftar kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        </div>
      )}

      {state.status === "ready" && kelas.length === 0 && (
        <>
          {permintaan.length > 0 ? (
            <PermintaanList items={permintaan} onChanged={refresh} />
          ) : (
            <div className="mt-8">
              <MessagePanel
                title="Belum ada kelas"
                description="Minta kode kelas dari guru, lalu kirim permintaan lewat tombol Gabung kelas."
                action={<GabungKelasButton onRequested={refresh} />}
              />
            </div>
          )}
        </>
      )}

      {kelas.length > 0 && (
        <>
          <div className="mt-8">
            <KelasSiswaList label="Kelas yang Anda ikuti" items={kelas} />
          </div>
          {permintaan.length > 0 && <PermintaanList items={permintaan} onChanged={refresh} />}
        </>
      )}
    </div>
  );
}
