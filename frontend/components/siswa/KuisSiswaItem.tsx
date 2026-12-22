import Link from "next/link";
import { formatNilai } from "@/lib/kelas/format";
import type { KuisSiswa } from "@/lib/kelas/types";

function KuisStatus({ kuis }: { kuis: KuisSiswa }) {
  if (kuis.status === "selesai") {
    if (kuis.nilai === null) return <p className="text-base text-muted">Selesai. Anda tidak mengerjakan kuis ini.</p>;
    return (
      <p className="text-base text-foreground">
        Nilai <span className="font-semibold tabular-nums">{formatNilai(kuis.nilai)}</span>
        <span className="text-muted"> dari KKM {kuis.kkm}. </span>
        <span className={kuis.lulus ? "font-semibold text-success-text" : "font-semibold text-danger-text"}>
          {kuis.lulus ? "Lulus" : "Perlu remedial"}
        </span>
      </p>
    );
  }
  if (kuis.status === "waiting") return <p className="text-base text-muted">Ruang tunggu sudah dibuka.</p>;
  if (kuis.status === "ongoing") {
    if (kuis.dikerjakan) return <p className="text-base text-muted">Jawaban Anda sudah terkirim. Nilai keluar setelah guru menutup kuis.</p>;
    if (!kuis.ikut) return <p className="text-base text-muted">Kuis sudah dimulai. Peserta hanya bisa masuk saat ruang tunggu dibuka.</p>;
    return <p className="text-base text-muted">Kuis sedang berlangsung.</p>;
  }
  return <p className="text-base text-muted">Menunggu guru membuka kuis.</p>;
}

interface KuisSiswaItemProps {
  kuis: KuisSiswa;
  kelasNama?: string;
  kelasHref?: string;
}

export function KuisSiswaItem({ kuis, kelasNama, kelasHref }: KuisSiswaItemProps) {
  const detail = `${kuis.totalSoal} soal, ${kuis.durasiMenit} menit`;

  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="break-words text-base font-semibold text-foreground">{kuis.judul}</p>
        <p className="text-base text-muted">{kelasNama ? `${kelasNama}, ${detail}` : detail}</p>
        <div className="mt-1">
          <KuisStatus kuis={kuis} />
        </div>
      </div>
      {kuis.joinToken ? (
        <Link href={`/join/${kuis.joinToken}`} className="btn-primary w-full shrink-0 sm:w-auto">
          {kuis.status === "ongoing" ? "Lanjutkan kuis" : "Masuk ruang tunggu"}
        </Link>
      ) : (
        kelasHref && (
          <Link href={kelasHref} className="btn-outline w-full shrink-0 sm:w-auto">
            Buka kelas
          </Link>
        )
      )}
    </div>
  );
}
