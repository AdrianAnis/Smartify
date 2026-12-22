"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { QuizStatusChip } from "@/components/quiz/QuizStatusChip";
import { LoadError } from "@/components/ui/LoadError";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, postJson, requestJson } from "@/lib/api/client";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { KuisKelas, KuisKelasResponse } from "@/lib/kelas/types";

function canDetach(kuis: KuisKelas) {
  return kuis.status === "draft" || kuis.status === "published";
}

export function KuisTab({ kelasId, archived }: { kelasId: string; archived: boolean }) {
  const selectId = useId();
  const { state, retry, setData } = useResource<KuisKelasResponse>(`/api/kelas/${kelasId}/kuis`, "Kuis kelas belum bisa dimuat");
  const [selected, setSelected] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Memuat kuis kelas
        </span>
        {[0, 1].map((index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return <LoadError title="Kuis kelas belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />;
  }

  const { terpasang, tersedia } = state.data;
  const chosen = selected && tersedia.some((kuis) => kuis.id === selected) ? selected : "";

  const attach = async () => {
    if (!chosen) return;
    setBusyId(chosen);
    setActionError("");
    try {
      setData(await postJson<KuisKelasResponse>(`/api/kelas/${kelasId}/kuis`, { kuisId: chosen }, "Kuis belum bisa dipasang"));
      setSelected("");
    } catch (err) {
      setActionError(errorMessage(err, "Kuis belum bisa dipasang"));
    } finally {
      setBusyId(null);
    }
  };

  const detach = async (kuisId: string) => {
    setBusyId(kuisId);
    setActionError("");
    try {
      setData(
        await requestJson<KuisKelasResponse>(
          `/api/kelas/${kelasId}/kuis`,
          { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kuisId }) },
          "Kuis belum bisa dilepas",
        ),
      );
    } catch (err) {
      setActionError(errorMessage(err, "Kuis belum bisa dilepas"));
    } finally {
      setBusyId(null);
    }
  };

  const buatKuisLink = (
    <Link href={`/generate?kelas=${kelasId}`} className="btn-primary w-full sm:w-auto">
      Buat kuis baru
    </Link>
  );

  const pasangKuis =
    !archived && tersedia.length > 0 ? (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor={selectId} className="block text-base font-semibold text-foreground">
            {terpasang.length === 0 ? "Atau pasang kuis yang sudah ada" : "Pasang kuis yang sudah ada"}
          </label>
          <select id={selectId} value={chosen} onChange={(e) => setSelected(e.target.value)} className="field-input mt-2 cursor-pointer px-4">
            <option value="">Pilih kuis yang belum dimulai</option>
            {tersedia.map((kuis) => (
              <option key={kuis.id} value={kuis.id}>
                {kuis.judul} ({kuis.totalSoal} soal)
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={attach} disabled={!chosen || busyId !== null} className="btn-outline w-full sm:w-auto">
          {busyId === chosen && chosen ? "Memasang..." : "Pasang kuis"}
        </button>
      </div>
    ) : null;

  return (
    <div className="space-y-6">
      {!archived && terpasang.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base text-muted">
              {terpasang.length} kuis di kelas ini. Siswa bisa masuk saat Anda membuka ruang tunggu.
            </p>
            {buatKuisLink}
          </div>
          {pasangKuis}
        </div>
      )}

      {actionError && (
        <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
          {actionError}
        </p>
      )}

      {terpasang.length === 0 ? (
        <>
          <MessagePanel
            title="Belum ada kuis di kelas ini"
            description={
              archived
                ? "Kelas yang diarsipkan tidak menerima kuis baru."
                : "Setelah sesi dimulai, siswa langsung melihat tombol masuk di halaman kelas mereka."
            }
            action={archived ? undefined : buatKuisLink}
          />
          {pasangKuis}
        </>
      ) : (
        <section aria-label="Kuis di kelas ini">
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {terpasang.map((kuis) => (
              <li
                key={kuis.id}
                className="group relative flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-soft has-[a:focus-visible]:bg-soft sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    href={`/quiz/${kuis.id}`}
                    className="block truncate rounded text-base font-semibold text-foreground outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary group-hover:text-primary-strong group-hover:underline"
                  >
                    {kuis.judul}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted">
                    <QuizStatusChip status={kuis.status} />
                    <span className="tabular-nums">{kuis.totalSoal} soal</span>
                    <span className="tabular-nums">{kuis.durasiMenit} menit</span>
                  </div>
                </div>
                {canDetach(kuis) && (
                  <button
                    type="button"
                    onClick={() => detach(kuis.id)}
                    disabled={busyId !== null}
                    className="btn-outline-danger relative z-10 w-full sm:w-auto"
                  >
                    {busyId === kuis.id ? "Melepas..." : "Lepas dari kelas"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
