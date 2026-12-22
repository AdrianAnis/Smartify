import { KelasCard, KelasCardGrid } from "@/components/kelas/KelasCard";
import { formatTanggal } from "@/lib/kelas/format";
import type { KelasSummary } from "@/lib/kelas/types";

function KelasGuruKartu({ kelas }: { kelas: KelasSummary }) {
  return (
    <KelasCard
      href={`/dashboard/kelas/${kelas.id}`}
      kelas={kelas}
      subjudul={[kelas.jenjang, kelas.mataPelajaran].filter(Boolean).join(", ")}
      footer={
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          <span>
            <span className="font-semibold tabular-nums text-foreground">{kelas.jumlahSiswa}</span>/{kelas.maxSiswa} siswa
          </span>
          <span>
            <span className="font-semibold tabular-nums text-foreground">{kelas.jumlahKuis}</span> kuis
          </span>
        </span>
      }
    >
      <p className="text-base text-muted">Tahun ajaran {kelas.tahunAjaran}</p>
      <p className="mt-1 text-base text-muted">Aktivitas terakhir {formatTanggal(kelas.aktivitasTerakhir)}</p>
      {kelas.jumlahPermintaan > 0 && (
        <p className="mt-3 text-base font-semibold text-primary-strong">
          <span className="tabular-nums">{kelas.jumlahPermintaan}</span> permintaan bergabung menunggu
        </p>
      )}
    </KelasCard>
  );
}

export function KelasGuruList({ label, items }: { label: string; items: KelasSummary[] }) {
  return (
    <KelasCardGrid label={label}>
      {items.map((kelas) => (
        <li key={kelas.id}>
          <KelasGuruKartu kelas={kelas} />
        </li>
      ))}
    </KelasCardGrid>
  );
}
