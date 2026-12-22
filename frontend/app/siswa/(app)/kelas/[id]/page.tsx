"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { KelasBanner } from "@/components/kelas/KelasCard";
import { KuisSiswaItem } from "@/components/siswa/KuisSiswaItem";
import { MateriSiswaTab } from "@/components/siswa/MateriSiswaTab";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { errorMessage, postJson } from "@/lib/api/client";
import { useAutoRefresh } from "@/lib/api/use-auto-refresh";
import { useResource } from "@/lib/api/use-resource";
import { kelasMeta, withoutTrailingPeriod } from "@/lib/kelas/format";
import { temaKelas } from "@/lib/kelas/tema";
import { masihBisaDikerjakan } from "@/lib/kelas/ringkasan-siswa";
import type { KelasSiswaDetail, KuisSiswa } from "@/lib/kelas/types";

type TabId = "materi" | "kuis";

function perluDikerjakan(kuis: KuisSiswa) {
  return kuis.status !== "published" && masihBisaDikerjakan(kuis);
}

export default function KelasSiswaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state, retry, refresh } = useResource<KelasSiswaDetail>(`/api/siswa/kelas/${id}`, "Kelas belum bisa dimuat");
  useAutoRefresh(refresh, state.status === "ready" && state.data.kuis.some((kuis) => kuis.status !== "selesai"));
  const [pilihanTab, setPilihanTab] = useState<TabId | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState("");

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-6">
        <span className="sr-only" role="status">
          Memuat kelas
        </span>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="space-y-4">
        <LoadError title="Kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        <Link href="/siswa/kelas" className="btn-outline w-full sm:w-auto">
          Kembali ke daftar kelas
        </Link>
      </div>
    );
  }

  const { kelas, kuis } = state.data;
  const jumlahPerlu = kuis.filter(perluDikerjakan).length;
  const tab: TabId = pilihanTab ?? (jumlahPerlu > 0 ? "kuis" : "materi");
  const tabs: TabItem<TabId>[] = [
    { id: "materi", label: "Materi" },
    { id: "kuis", label: "Kuis", badge: { count: jumlahPerlu, label: "kuis sedang dibuka" } },
  ];

  const leave = async () => {
    setLeaving(true);
    setLeaveError("");
    try {
      await postJson(`/api/siswa/kelas/${kelas.id}/keluar`, {}, "Belum bisa keluar dari kelas");
      router.replace("/siswa/kelas");
    } catch (err) {
      setLeaveError(errorMessage(err, "Belum bisa keluar dari kelas"));
      setLeaving(false);
    }
  };

  return (
    <div>
      <KelasBanner tema={temaKelas(kelas)} className="rounded-xl px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex min-h-28 flex-col justify-end">
          <h1 className="break-words text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{kelas.nama}</h1>
          <p className="mt-2 text-base">{kelasMeta(kelas)}</p>
          <p className="mt-1 text-base">
            Guru: <span className="font-semibold">{kelas.namaGuru}</span>
          </p>
        </div>
      </KelasBanner>
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={() => setLeaveOpen(true)} className="btn-outline-danger w-full sm:w-auto">
          Keluar dari kelas
        </button>
      </div>

      {kelas.isArchived && (
        <p role="status" className="mt-8 rounded-xl border border-warning/40 bg-warning-subtle px-5 py-4 text-base text-warning-text">
          Kelas ini sudah diarsipkan. Anda masih bisa melihat materi dan nilai, tetapi tidak ada kuis baru.
        </p>
      )}

      <div className="mt-10">
        <Tabs label="Bagian kelas" tabs={tabs} active={tab} onChange={setPilihanTab}>
          {tab === "materi" && <MateriSiswaTab kelasId={kelas.id} />}
          {tab === "kuis" &&
            (kuis.length === 0 ? (
              <MessagePanel title="Belum ada kuis" description="Kuis dari guru muncul di sini. Buka halaman ini lagi saat guru meminta." />
            ) : (
              <ul aria-label="Kuis di kelas ini" className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {kuis.map((item) => (
                  <li key={item.id}>
                    <KuisSiswaItem kuis={item} />
                  </li>
                ))}
              </ul>
            ))}
        </Tabs>
      </div>

      <ConfirmDialog
        open={leaveOpen}
        title="Keluar dari kelas ini?"
        description="Anda tidak bisa mengikuti kuis kelas ini lagi sampai guru memulihkan keanggotaan Anda. Nilai yang sudah ada tetap tercatat."
        confirmLabel="Keluar dari kelas"
        loadingLabel="Memproses..."
        loading={leaving}
        error={leaveError}
        onConfirm={leave}
        onCancel={() => {
          setLeaveOpen(false);
          setLeaveError("");
        }}
      />
    </div>
  );
}
