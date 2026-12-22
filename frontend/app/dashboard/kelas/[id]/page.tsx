"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PaletteIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { AnggotaTab } from "@/components/kelas/AnggotaTab";
import { KelasBanner } from "@/components/kelas/KelasCard";
import { KodeKelasButton } from "@/components/kelas/KodeKelasButton";
import { KuisTab } from "@/components/kelas/KuisTab";
import { MateriTab } from "@/components/kelas/MateriTab";
import { RekapTab } from "@/components/kelas/RekapTab";
import { TemaKelasDialog } from "@/components/kelas/TemaKelasDialog";
import { UbahKelasDialog } from "@/components/kelas/UbahKelasDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { errorMessage, requestJson } from "@/lib/api/client";
import { useResource } from "@/lib/api/use-resource";
import { kelasMeta, withoutTrailingPeriod } from "@/lib/kelas/format";
import { temaKelas } from "@/lib/kelas/tema";
import type { KelasSummary } from "@/lib/kelas/types";

type TabId = "anggota" | "materi" | "kuis" | "rekap";


export default function KelasDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state, retry, setData } = useResource<{ kelas: KelasSummary }>(`/api/kelas/${id}`, "Kelas belum bisa dimuat");
  const [tab, setTab] = useState<TabId>("anggota");
  const [editOpen, setEditOpen] = useState(false);
  const [temaOpen, setTemaOpen] = useState(false);
  const updateCounts = useCallback(
    (counts: Partial<Pick<KelasSummary, "jumlahSiswa" | "jumlahPermintaan">>) => {
      if (state.status !== "ready") return;
      const current = state.data.kelas;
      if (Object.entries(counts).every(([key, value]) => current[key as keyof typeof counts] === value)) return;
      setData({ kelas: { ...current, ...counts } });
    },
    [state, setData],
  );
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-6">
        <span className="sr-only" role="status">
          Memuat kelas
        </span>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-4">
        <LoadError title="Kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        <Link href="/dashboard/kelas" className="btn-outline w-full sm:w-auto">
          Kembali ke daftar kelas
        </Link>
      </div>
    );
  }

  const kelas = state.data.kelas;
  const tabs: TabItem<TabId>[] = [
    { id: "anggota", label: "Anggota", badge: { count: kelas.jumlahPermintaan, label: "permintaan bergabung" } },
    { id: "materi", label: "Materi" },
    { id: "kuis", label: "Kuis" },
    { id: "rekap", label: "Rekap nilai" },
  ];

  const deleteKelas = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await requestJson(`/api/kelas/${kelas.id}`, { method: "DELETE" }, "Kelas belum bisa dihapus");
      router.push("/dashboard/kelas");
    } catch (err) {
      setDeleteError(errorMessage(err, "Kelas belum bisa dihapus"));
      setDeleting(false);
    }
  };

  return (
    <div>
      <KelasBanner tema={temaKelas(kelas)} className="rounded-xl px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex min-h-28 flex-col justify-end gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="break-words text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{kelas.nama}</h1>
            <p className="mt-2 text-base">{kelasMeta(kelas)}</p>
          </div>
          {!kelas.isArchived && (
            <button
              type="button"
              onClick={() => setTemaOpen(true)}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-md bg-card px-4 text-base font-semibold text-foreground transition-colors hover:bg-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white sm:self-auto"
            >
              <PaletteIcon className="h-5 w-5" aria-hidden="true" />
              Ubah tampilan
            </button>
          )}
        </div>
      </KelasBanner>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-base text-muted">
            <span className="font-semibold tabular-nums text-foreground">{kelas.jumlahSiswa}</span> dari {kelas.maxSiswa} siswa bergabung
            {kelas.jumlahSiswa >= kelas.maxSiswa && <span className="font-semibold text-warning-text">, kelas penuh</span>}
          </p>
        </div>
        <div className="flex gap-3 lg:shrink-0">
          {!kelas.isArchived && (
            <KodeKelasButton kelasId={kelas.id} kode={kelas.kode} onKodeChange={(kode) => setData({ kelas: { ...kelas, kode } })} />
          )}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Ubah data kelas"
            title="Ubah data kelas"
            className="focus-ring inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-md border border-primary bg-card text-primary-strong transition-colors hover:bg-primary-tint active:bg-primary-tint"
          >
            <PencilIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            aria-label="Hapus kelas"
            title="Hapus kelas"
            className="focus-ring inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-md border border-danger-border bg-card text-danger-text transition-colors hover:bg-danger-subtle active:bg-danger-subtle"
          >
            <Trash2Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {kelas.isArchived && (
        <p role="status" className="mt-8 rounded-xl border border-warning/40 bg-warning-subtle px-5 py-4 text-base text-warning-text">
          Kelas ini diarsipkan. Data tetap bisa dibaca, tetapi kelas tidak menerima anggota atau kuis baru.
        </p>
      )}

      <div className="mt-10">
        <Tabs label="Bagian kelas" tabs={tabs} active={tab} onChange={setTab}>
          {tab === "anggota" && (
            <AnggotaTab
              kelasId={kelas.id}
              archived={kelas.isArchived}
              maxSiswa={kelas.maxSiswa}
              onCountsChange={updateCounts}
            />
          )}
          {tab === "materi" && <MateriTab kelasId={kelas.id} archived={kelas.isArchived} />}
          {tab === "kuis" && <KuisTab kelasId={kelas.id} archived={kelas.isArchived} />}
          {tab === "rekap" && <RekapTab kelasId={kelas.id} />}
        </Tabs>
      </div>

      <TemaKelasDialog
        kelas={kelas}
        open={temaOpen}
        onClose={() => setTemaOpen(false)}
        onSaved={(updated) => {
          setData({ kelas: updated });
          setTemaOpen(false);
        }}
      />

      <UbahKelasDialog
        kelas={kelas}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setData({ kelas: updated });
          setEditOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Hapus ${kelas.nama}?`}
        description="Anggota, permintaan, dan rekap kelas ikut terhapus dan tidak bisa dikembalikan. Kuis tetap ada di Kuis saya tanpa kelas."
        confirmLabel="Hapus kelas"
        loadingLabel="Menghapus..."
        tone="danger"
        loading={deleting}
        error={deleteError}
        onConfirm={deleteKelas}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteError("");
        }}
      />
    </div>
  );
}
