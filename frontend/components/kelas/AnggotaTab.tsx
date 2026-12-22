"use client";

import { useEffect, useState } from "react";
import { PermintaanSection } from "@/components/kelas/PermintaanSection";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, requestJson } from "@/lib/api/client";
import { useAutoRefresh } from "@/lib/api/use-auto-refresh";
import { useResource } from "@/lib/api/use-resource";
import { formatTanggal, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { AnggotaKelas, PermintaanGabung, StatusAnggota } from "@/lib/kelas/types";

const STATUS_TEXT: Record<Exclude<StatusAnggota, "aktif">, string> = {
  keluar: "Keluar sendiri",
  dikeluarkan: "Dikeluarkan",
};

interface PendingAction {
  anggota: AnggotaKelas;
  aksi: "keluarkan" | "pulihkan";
}

interface AnggotaTabProps {
  kelasId: string;
  archived: boolean;
  maxSiswa: number;
  onCountsChange: (counts: Partial<{ jumlahSiswa: number; jumlahPermintaan: number }>) => void;
}

export function AnggotaTab({ kelasId, archived, maxSiswa, onCountsChange }: AnggotaTabProps) {
  const { state, retry, refresh, setData } = useResource<{ anggota: AnggotaKelas[] }>(
    `/api/kelas/${kelasId}/anggota`,
    "Daftar anggota belum bisa dimuat",
  );
  const permintaanState = useResource<{ permintaan: PermintaanGabung[] }>(
    `/api/kelas/${kelasId}/permintaan`,
    "Permintaan bergabung belum bisa dimuat",
  );
  useAutoRefresh(permintaanState.refresh, !archived, 30_000);
  const jumlahPermintaan = permintaanState.state.status === "ready" ? permintaanState.state.data.permintaan.length : null;

  useEffect(() => {
    if (jumlahPermintaan !== null) onCountsChange({ jumlahPermintaan });
  }, [jumlahPermintaan, onCountsChange]);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  if (state.status === "loading" || permintaanState.state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Memuat anggota kelas
        </span>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return <LoadError title="Anggota belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />;
  }

  if (permintaanState.state.status === "error") {
    return (
      <LoadError
        title="Permintaan bergabung belum bisa dimuat"
        message={withoutTrailingPeriod(permintaanState.state.message)}
        onRetry={permintaanState.retry}
      />
    );
  }

  const anggota = state.data.anggota;
  const permintaan = permintaanState.state.data.permintaan;
  const jumlahAktif = (list: AnggotaKelas[]) => list.filter((item) => item.status === "aktif").length;

  const handleDecided = (siswaId: string, diterima: boolean) => {
    const sisa = permintaan.filter((item) => item.siswaId !== siswaId);
    permintaanState.setData({ permintaan: sisa });
    onCountsChange({ jumlahSiswa: jumlahAktif(anggota) + (diterima ? 1 : 0), jumlahPermintaan: sisa.length });
    if (diterima) refresh();
  };
  const aktif = anggota.filter((item) => item.status === "aktif");
  const nonaktif = anggota.filter((item) => item.status !== "aktif");

  const runAction = async () => {
    if (!pending) return;
    setSaving(true);
    setActionError("");
    try {
      const result = await requestJson<{ status: StatusAnggota }>(
        `/api/kelas/${kelasId}/anggota/${pending.anggota.siswaId}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: pending.aksi }) },
        "Perubahan belum tersimpan",
      );
      const next = anggota.map((item) => (item.siswaId === pending.anggota.siswaId ? { ...item, status: result.status } : item));
      setData({ anggota: next });
      onCountsChange({ jumlahSiswa: jumlahAktif(next), jumlahPermintaan: permintaan.length });
      setPending(null);
    } catch (err) {
      setActionError(errorMessage(err, "Perubahan belum tersimpan"));
    } finally {
      setSaving(false);
    }
  };

  const permintaanSection =
    permintaan.length > 0 ? (
      <PermintaanSection kelasId={kelasId} archived={archived} items={permintaan} onDecided={handleDecided} />
    ) : null;

  if (anggota.length === 0) {
    return (
      <div className="space-y-8">
        {permintaanSection}
        <MessagePanel
          title="Belum ada siswa"
          description={
            archived ? "Kelas ini sudah diarsipkan tanpa anggota." : "Bagikan kode atau QR kelas. Permintaan siswa muncul di sini untuk Anda setujui."
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {permintaanSection}
      <section aria-labelledby="anggota-aktif-heading">
        <h3 id="anggota-aktif-heading" className="text-base font-semibold text-foreground">
          Anggota aktif <span className="font-normal text-muted">({aktif.length} dari {maxSiswa})</span>
        </h3>
        {aktif.length === 0 ? (
          <p className="mt-2 text-base text-muted">Tidak ada anggota aktif.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {aktif.map((item) => (
              <li key={item.siswaId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar nama={item.nama} foto={item.foto} tone="tint" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-foreground">{item.nama}</p>
                    <p className="text-base text-muted">Bergabung {formatTanggal(item.joinedAt)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPending({ anggota: item, aksi: "keluarkan" })}
                  className="btn-outline-danger w-full sm:w-auto"
                >
                  Keluarkan
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {nonaktif.length > 0 && (
        <section aria-labelledby="anggota-nonaktif-heading">
          <h3 id="anggota-nonaktif-heading" className="text-base font-semibold text-foreground">
            Tidak aktif
          </h3>
          <p className="mt-1 text-base text-muted">
            Siswa yang dikeluarkan hanya bisa kembali jika Anda memulihkannya. Siswa yang keluar sendiri bisa bergabung lagi dengan kode kelas.
          </p>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {nonaktif.map((item) => (
              <li key={item.siswaId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar nama={item.nama} tone="tint" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-foreground">{item.nama}</p>
                    <p className="text-base text-muted">{STATUS_TEXT[item.status as Exclude<StatusAnggota, "aktif">]}</p>
                  </div>
                </div>
                {!archived && item.status === "dikeluarkan" && (
                  <button
                    type="button"
                    onClick={() => setPending({ anggota: item, aksi: "pulihkan" })}
                    className="btn-outline w-full sm:w-auto"
                  >
                    Pulihkan
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.aksi === "keluarkan" ? `Keluarkan ${pending.anggota.nama}?` : `Pulihkan ${pending?.anggota.nama ?? ""}?`}
        description={
          pending?.aksi === "keluarkan"
            ? "Siswa tidak bisa mengikuti kuis kelas ini lagi. Nilai yang sudah ada tetap tercatat di rekap."
            : "Siswa kembali menjadi anggota aktif dan bisa mengikuti kuis kelas ini."
        }
        confirmLabel={pending?.aksi === "keluarkan" ? "Keluarkan" : "Pulihkan"}
        loadingLabel="Menyimpan..."
        tone={pending?.aksi === "keluarkan" ? "danger" : "primary"}
        loading={saving}
        error={actionError}
        onConfirm={runAction}
        onCancel={() => {
          setPending(null);
          setActionError("");
        }}
      />
    </div>
  );
}
