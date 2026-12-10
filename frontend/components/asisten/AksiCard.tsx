"use client";

import Link from "next/link";
import { useState } from "react";
import { errorMessage, postJson } from "@/lib/api/client";
import type { AsistenAksi } from "@/lib/asisten/types";

interface AksiCardProps {
  aksi: AsistenAksi;
  onChange: (aksi: AsistenAksi) => void;
  onNavigate: () => void;
}

type Keputusan = "lanjutkan" | "batal";

const STATUS_TEXT: Record<Exclude<AsistenAksi["status"], "menunggu">, string> = {
  diproses: "Sedang dijalankan. Muat ulang panel beberapa saat lagi untuk melihat hasilnya.",
  selesai: "Selesai dibuat.",
  dibatalkan: "Dibatalkan.",
  gagal: "Belum berhasil.",
};

export function AksiCard({ aksi, onChange, onNavigate }: AksiCardProps) {
  const [busy, setBusy] = useState<Keputusan | null>(null);
  const [error, setError] = useState("");

  const decide = async (keputusan: Keputusan) => {
    setBusy(keputusan);
    setError("");
    try {
      const result = await postJson<{ aksi: AsistenAksi }>(
        `/api/asisten/aksi/${aksi.id}`,
        { keputusan },
        "Tindakan belum bisa diproses",
      );
      onChange(result.aksi);
    } catch (err) {
      setError(errorMessage(err, "Tindakan belum bisa diproses"));
    } finally {
      setBusy(null);
    }
  };

  const title = aksi.jenis === "buat_kisi_kisi" ? "Buat kisi-kisi" : "Buat kuis remedial";

  return (
    <div className="mt-3 rounded-md border border-field-border bg-card p-4">
      <p className="text-base font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-base leading-6 text-foreground">{aksi.ringkasan}</p>

      {aksi.status === "menunggu" ? (
        <>
          {busy === "lanjutkan" && (
            <p role="status" className="mt-3 text-base text-muted">
              Sedang dibuat. Ini bisa sampai 1 menit, jangan tutup panel.
            </p>
          )}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="btn-primary"
              disabled={busy !== null}
              onClick={() => void decide("lanjutkan")}
            >
              {busy === "lanjutkan" ? "Membuat..." : "Lanjutkan"}
            </button>
            <button type="button" className="btn-outline" disabled={busy !== null} onClick={() => void decide("batal")}>
              {busy === "batal" ? "Membatalkan..." : "Batal"}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-3">
          <p className={`text-base font-semibold ${aksi.status === "gagal" ? "text-danger-text" : "text-muted"}`}>
            {STATUS_TEXT[aksi.status]}
          </p>
          {aksi.status === "gagal" && aksi.pesanGagal && (
            <p className="mt-1 text-base text-foreground">{aksi.pesanGagal}</p>
          )}
          {aksi.status === "selesai" && aksi.hasilHref && (
            <Link href={aksi.hasilHref} onClick={onNavigate} className="btn-outline mt-3 w-full sm:w-auto">
              Buka hasilnya
            </Link>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-base text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
