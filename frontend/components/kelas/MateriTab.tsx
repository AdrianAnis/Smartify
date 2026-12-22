"use client";

import { useState } from "react";
import { UnggahMateriDialog } from "@/components/kelas/UnggahMateriDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, requestJson } from "@/lib/api/client";
import { useResource } from "@/lib/api/use-resource";
import { formatTanggal, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { MateriGuruResponse, MateriRingkas } from "@/lib/materi/konten";

function kuotaTeks(kuota: MateriGuruResponse["kuota"]) {
  if (!kuota) return "Paket belum aktif. Materi yang sudah ada tetap bisa dibaca siswa.";
  const generate =
    kuota.generate.batas === null
      ? "Setiap materi memakai 1 kuota generate."
      : `Setiap materi memakai 1 kuota generate. Terpakai ${kuota.generate.terpakai} dari ${kuota.generate.batas} di periode ini.`;
  const penjelasan =
    kuota.penjelasan.batas === null
      ? ""
      : ` Penjelasan siswa ${kuota.penjelasan.terpakai} dari ${kuota.penjelasan.batas}. Setelah habis, siswa mendapat penjelasan dari profil yang paling mirip.`;
  return generate + penjelasan;
}

export function MateriTab({ kelasId, archived }: { kelasId: string; archived: boolean }) {
  const { state, retry, setData } = useResource<MateriGuruResponse>(`/api/kelas/${kelasId}/materi`, "Materi kelas belum bisa dimuat");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [hapus, setHapus] = useState<MateriRingkas | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Memuat materi kelas
        </span>
        {[0, 1].map((index) => (
          <Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return <LoadError title="Materi kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />;
  }

  const { materi, kuota } = state.data;
  const kuotaHabis = !kuota || (kuota.generate.batas !== null && kuota.generate.terpakai >= kuota.generate.batas);
  const bisaUnggah = !archived && !kuotaHabis;

  const unggahButton = (
    <button type="button" onClick={() => setUploadOpen(true)} disabled={!bisaUnggah} className="btn-primary w-full sm:w-auto">
      Unggah materi
    </button>
  );

  const confirmDelete = async () => {
    if (!hapus) return;
    setDeleting(true);
    setDeleteError("");
    try {
      setData(await requestJson<MateriGuruResponse>(`/api/kelas/${kelasId}/materi/${hapus.id}`, { method: "DELETE" }, "Materi belum bisa dihapus"));
      setHapus(null);
    } catch (err) {
      setDeleteError(errorMessage(err, "Materi belum bisa dihapus"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {materi.length > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base text-muted">{kuotaTeks(kuota)}</p>
          {!archived && unggahButton}
        </div>
      )}

      {materi.length === 0 ? (
        <MessagePanel
          title="Belum ada materi di kelas ini"
          description={
            archived
              ? "Kelas yang diarsipkan tidak menerima materi baru."
              : `Unggah PDF materi. Setiap siswa mendapat penjelasan yang disesuaikan dengan hobi, pelajaran favorit, dan gaya bahasanya. ${kuotaTeks(kuota)}`
          }
          action={archived ? undefined : unggahButton}
        />
      ) : (
        <ul className="space-y-4" aria-label="Materi di kelas ini">
          {materi.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="break-words text-base font-semibold text-foreground">{item.judul}</h3>
                  <p className="mt-1 text-base text-muted">
                    Diunggah {formatTanggal(item.dibuatPada)}. Tersimpan sampai {formatTanggal(item.kedaluwarsaPada)}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError("");
                    setHapus(item);
                  }}
                  className="btn-outline-danger w-full shrink-0 sm:w-auto"
                >
                  Hapus
                </button>
              </div>
              <details className="mt-4">
                <summary className="focus-ring inline-flex min-h-11 cursor-pointer items-center rounded text-base font-semibold text-primary-strong hover:underline">
                  {item.topik.length} topik untuk siswa
                </summary>
                <ol className="mt-2 list-decimal space-y-2 pl-6 text-base text-foreground">
                  {item.topik.map((topik) => (
                    <li key={topik.judul}>
                      <span className="font-semibold">{topik.judul}.</span> <span className="text-muted">{topik.ringkasan}</span>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ul>
      )}

      <UnggahMateriDialog
        kelasId={kelasId}
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(data) => {
          setData(data);
          setUploadOpen(false);
        }}
      />

      <ConfirmDialog
        open={hapus !== null}
        title={hapus ? `Hapus ${hapus.judul}?` : "Hapus materi?"}
        description="Materi dan semua penjelasan siswa untuk materi ini ikut terhapus. Kuota periode ini tidak kembali."
        confirmLabel="Hapus materi"
        loadingLabel="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => {
          setHapus(null);
          setDeleteError("");
        }}
      />
    </div>
  );
}
