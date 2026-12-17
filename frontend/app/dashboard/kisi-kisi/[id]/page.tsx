"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { KisiTablePreview } from "@/components/kisi-kisi/KisiTablePreview";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, errorMessage, postJson, requestJson } from "@/lib/api/client";
import type { KisiIsi } from "@/lib/kisi-kisi/table";
import { KISI_STARTED_MESSAGE, canCreateKisi } from "@/lib/kisi-kisi/rules";
import { KISI_STEPS } from "@/lib/kisi-kisi/steps";
import type { QuizStatus } from "@/lib/quiz/labels";
import { formatQuizDate } from "@/lib/dashboard/use-quiz-list";

interface KisiItem {
  id: string;
  isi: KisiIsi | null;
  dibuatAt: string;
}

interface QuizInfo {
  judul: string;
  total_soal: number;
  status: QuizStatus;
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; quiz: QuizInfo; history: KisiItem[] };

function DownloadButton({ quizId, kisiId, primary }: { quizId: string; kisiId: string; primary?: boolean }) {
  return (
    <a
      href={`/api/quiz/${quizId}/kisi-kisi/${kisiId}/export`}
      download
      className={`${primary ? "btn-primary" : "btn-outline"} w-full sm:w-auto`}
    >
      Unduh Word
    </a>
  );
}

function KisiWorkspace({ quizId }: { quizId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<KisiItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [quiz, list] = await Promise.all([
          requestJson<{ kuis: QuizInfo }>(`/api/quiz/${quizId}`, undefined, "Kuis belum bisa dimuat"),
          requestJson<{ kisiKisi: KisiItem[] }>(`/api/quiz/${quizId}/kisi-kisi`, undefined, "Riwayat kisi-kisi belum bisa dimuat"),
        ]);
        if (!cancelled) setState({ status: "ready", quiz: quiz.kuis, history: list.kisiKisi.filter((item) => item.isi) });
      } catch (err) {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Data kuis belum bisa dimuat") });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [quizId, reloadKey]);

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4">
        <span className="sr-only" role="status">
          Memuat kuis
        </span>
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <LoadError
        title="Kuis belum bisa dibuka"
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  const { quiz, history } = state;
  const canCreate = canCreateKisi(quiz.status);

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    try {
      const { kisi } = await postJson<{ kisi: KisiItem }>(`/api/quiz/${quizId}/kisi-kisi`, {}, "Kisi-kisi belum berhasil dibuat");
      setState({ ...state, history: [kisi, ...history.filter((item) => item.id !== kisi.id)] });
      setPreview(kisi);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "SUBSCRIPTION_LIMIT"
          ? `${err.message} Buka menu Paket dan tagihan untuk melihat kuota.`
          : errorMessage(err, "Kisi-kisi belum berhasil dibuat. Coba lagi sebentar lagi."),
      );
    } finally {
      setGenerating(false);
    }
  };

  if (preview && preview.isi) {
    return (
      <div>
        <FeatureHeader title="Kisi-kisi" steps={KISI_STEPS} current={2} quizTitle={quiz.judul} changeHref="/dashboard/kisi-kisi" />
        <section aria-labelledby="preview-title" className="mt-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="preview-title" className="text-xl font-bold text-foreground">
                Kisi-kisi siap diunduh
              </h2>
              <p className="mt-1 text-base text-muted">
                {preview.isi.indikator.length} indikator untuk {preview.isi.soal.length} soal. Mengunduh ulang tidak memakai kuota.
              </p>
            </div>
            <DownloadButton quizId={quizId} kisiId={preview.id} primary />
          </div>
          <div className="mt-5">
            <KisiTablePreview isi={preview.isi} />
          </div>
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="focus-ring mt-4 inline-flex min-h-12 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline"
          >
            Kembali
          </button>
        </section>
      </div>
    );
  }

  return (
    <div>
      <FeatureHeader title="Kisi-kisi" steps={KISI_STEPS} current={1} quizTitle={quiz.judul} changeHref="/dashboard/kisi-kisi" />

      {canCreate ? (
      <section aria-labelledby="settings-title" className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-8">
        <h2 id="settings-title" className="text-xl font-bold text-foreground">
          Buat kisi-kisi untuk {quiz.total_soal} soal
        </h2>
        <p className="mt-1 max-w-2xl text-base text-muted">
          Tabel disusun otomatis dari soal kuis, berisi nomor soal, topik, indikator soal, level kognitif (C1 sampai C6), dan bentuk soal.
        </p>
        <p className="mt-3 max-w-2xl rounded-md border border-border bg-hero px-4 py-3 text-base text-foreground">
          Buat sekarang, karena setelah kuis dimulai kisi-kisi baru tidak bisa dibuat lagi.
        </p>

        {error && (
          <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" onClick={handleGenerate} disabled={generating} className="btn-primary w-full sm:w-auto">
            {generating ? "Menyusun kisi-kisi..." : "Buat kisi-kisi"}
          </button>
          <p className="text-base text-muted" role="status">
            {generating
              ? "Biasanya selesai dalam 20 sampai 40 detik. Jangan tutup halaman ini."
              : "Memakai 1 kuota generate. Kalau soalnya tidak berubah sejak kisi-kisi sebelumnya, tidak memakai kuota."}
          </p>
        </div>
      </section>
      ) : (
        <section aria-labelledby="started-title" className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-8">
          <h2 id="started-title" className="text-xl font-bold text-foreground">
            Kisi-kisi baru tidak bisa dibuat
          </h2>
          <p className="mt-2 max-w-2xl text-base text-muted" role="status">
            {KISI_STARTED_MESSAGE}
          </p>
          <Link href="/dashboard/kisi-kisi" className="btn-outline mt-5 w-full sm:w-auto">
            Pilih kuis lain
          </Link>
        </section>
      )}

      {history.length > 0 && (
        <section aria-labelledby="history-title" className="mt-8">
          <h2 id="history-title" className="text-xl font-bold text-foreground">
            Kisi-kisi yang sudah dibuat
          </h2>
          <p className="mt-1 text-base text-muted">Bisa dilihat dan diunduh lagi kapan saja tanpa memakai kuota.</p>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {history.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-lg font-semibold text-foreground">Dibuat {formatQuizDate(item.dibuatAt)}</p>
                  <p className="text-base text-muted">
                    {item.isi?.indikator.length} indikator untuk {item.isi?.soal.length} soal
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={() => setPreview(item)} className="btn-outline w-full sm:w-auto">
                    Lihat tabel
                  </button>
                  <DownloadButton quizId={quizId} kisiId={item.id} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function KisiKisiQuizPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ProGate feature="kisiKisi">
      <KisiWorkspace quizId={id} />
    </ProGate>
  );
}
