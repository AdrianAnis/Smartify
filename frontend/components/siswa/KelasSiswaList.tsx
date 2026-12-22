import { KelasCard, KelasCardGrid } from "@/components/kelas/KelasCard";
import { formatTanggal } from "@/lib/kelas/format";
import type { KelasTerbaruSiswa } from "@/lib/kelas/types";

function KelasSiswaKartu({ kelas }: { kelas: KelasTerbaruSiswa }) {
  return (
    <KelasCard
      href={`/siswa/kelas/${kelas.id}`}
      kelas={kelas}
      subjudul={[kelas.jenjang, kelas.mataPelajaran].filter(Boolean).join(", ")}
      guru={{ nama: kelas.namaGuru, foto: kelas.fotoGuru }}
    >
      {kelas.isArchived ? (
        <p className="text-base text-muted">Kelas ini sudah diarsipkan oleh guru. Materi dan nilai tetap bisa dibuka.</p>
      ) : (
        <>
          <p className="text-base text-muted">Pembaruan {formatTanggal(kelas.aktivitasTerakhir)}</p>
          <p className="mt-1 line-clamp-2 break-words text-base text-foreground">{kelas.pembaruan}</p>
        </>
      )}
    </KelasCard>
  );
}

export function KelasSiswaList({ label, items }: { label: string; items: KelasTerbaruSiswa[] }) {
  return (
    <KelasCardGrid label={label}>
      {items.map((kelas) => (
        <li key={kelas.id}>
          <KelasSiswaKartu kelas={kelas} />
        </li>
      ))}
    </KelasCardGrid>
  );
}
