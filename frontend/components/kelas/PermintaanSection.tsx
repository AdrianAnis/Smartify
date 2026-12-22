"use client";

import { useState } from "react";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import { formatTanggal } from "@/lib/kelas/format";
import type { PermintaanGabung } from "@/lib/kelas/types";

interface PermintaanSectionProps {
  kelasId: string;
  archived: boolean;
  items: PermintaanGabung[];
  onDecided: (siswaId: string, diterima: boolean) => void;
}

type Aksi = "terima" | "tolak";

export function PermintaanSection({ kelasId, archived, items, onDecided }: PermintaanSectionProps) {
  const [reviewing, setReviewing] = useState<PermintaanGabung | null>(null);
  const [busy, setBusy] = useState<{ siswaId: string; aksi: Aksi } | null>(null);
  const [error, setError] = useState<{ siswaId: string; message: string } | null>(null);

  const decide = async (item: PermintaanGabung, aksi: Aksi) => {
    setBusy({ siswaId: item.siswaId, aksi });
    setError(null);
    try {
      await requestJson(
        `/api/kelas/${kelasId}/anggota/${item.siswaId}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi }) },
        "Permintaan belum bisa diproses",
      );
      if (reviewing?.siswaId === item.siswaId) setReviewing(null);
      onDecided(item.siswaId, aksi === "terima");
    } catch (err) {
      setError({ siswaId: item.siswaId, message: errorMessage(err, "Permintaan belum bisa diproses") });
    } finally {
      setBusy(null);
    }
  };

  const errorFor = (siswaId: string) => (error?.siswaId === siswaId ? error.message : "");
  const isBusy = (siswaId: string, aksi?: Aksi) => busy?.siswaId === siswaId && (!aksi || busy.aksi === aksi);

  return (
    <section aria-labelledby="permintaan-heading">
      <h3 id="permintaan-heading" className="text-base font-semibold text-foreground">
        Permintaan bergabung <span className="font-normal text-muted">({items.length})</span>
      </h3>
      <p className="mt-1 text-base text-muted">
        {archived
          ? "Kelas diarsipkan. Buka arsip untuk menerima permintaan."
          : "Periksa nama dan email sebelum menerima. Siswa baru masuk kelas setelah Anda setujui."}
      </p>
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-primary/40 bg-card">
        {items.map((item) => (
          <li key={item.siswaId} className="px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">{item.nama}</p>
                <p className="truncate text-base text-muted">{item.email}</p>
                <p className="text-base text-muted">Meminta {formatTanggal(item.dimintaPada)}</p>
              </div>
              <div className="flex flex-col gap-3 sm:shrink-0 sm:flex-row">
                <button type="button" onClick={() => setReviewing(item)} className="btn-outline w-full sm:w-auto">
                  Lihat profil
                </button>
                {!archived && (
                  <button
                    type="button"
                    onClick={() => decide(item, "terima")}
                    disabled={busy !== null}
                    className="btn-primary w-full sm:w-auto"
                  >
                    {isBusy(item.siswaId, "terima") ? "Menerima..." : "Terima"}
                  </button>
                )}
              </div>
            </div>
            {errorFor(item.siswaId) && !reviewing && (
              <p role="alert" className="mt-3 text-base text-danger-text">
                {errorFor(item.siswaId)}
              </p>
            )}
          </li>
        ))}
      </ul>

      <FormDialog
        open={reviewing !== null}
        title={reviewing?.nama ?? "Profil siswa"}
        description="Pastikan data ini cocok dengan siswa Anda."
        closeDisabled={busy !== null}
        onClose={() => {
          setReviewing(null);
          setError(null);
        }}
      >
        {reviewing && (
          <>
            <dl className="divide-y divide-border rounded-md border border-border">
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-base text-muted">Email</dt>
                <dd className="break-all text-base text-foreground">{reviewing.email}</dd>
              </div>
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-base text-muted">Akun dibuat</dt>
                <dd className="text-base text-foreground">{formatTanggal(reviewing.akunDibuat)}</dd>
              </div>
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-base text-muted">Meminta bergabung</dt>
                <dd className="text-base text-foreground">{formatTanggal(reviewing.dimintaPada)}</dd>
              </div>
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-base text-muted">Kelas Anda lainnya</dt>
                <dd className="text-base text-foreground">
                  {reviewing.kelasLain.length > 0 ? reviewing.kelasLain.join(", ") : "Belum ada"}
                </dd>
              </div>
            </dl>
            {errorFor(reviewing.siswaId) && (
              <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
                {errorFor(reviewing.siswaId)}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => decide(reviewing, "tolak")}
                disabled={busy !== null}
                className="btn-outline w-full sm:w-auto"
              >
                {isBusy(reviewing.siswaId, "tolak") ? "Menolak..." : "Tolak"}
              </button>
              {!archived && (
                <button
                  type="button"
                  onClick={() => decide(reviewing, "terima")}
                  disabled={busy !== null}
                  className="btn-primary w-full sm:w-auto"
                >
                  {isBusy(reviewing.siswaId, "terima") ? "Menerima..." : "Terima"}
                </button>
              )}
            </div>
          </>
        )}
      </FormDialog>
    </section>
  );
}
