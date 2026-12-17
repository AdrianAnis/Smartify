"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QuizListSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadError } from "@/components/ui/LoadError";
import { errorMessage, requestJson } from "@/lib/api/client";
import { formatQuizDate } from "@/lib/dashboard/use-quiz-list";

interface RemedialQuiz {
  public_id: string;
  judul: string;
  total_soal: number;
  kkm: number;
  created_at: string;
  siswa_selesai: number;
  di_bawah_kkm: number;
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; quizzes: RemedialQuiz[] };

const COLUMNS = "md:grid-cols-[minmax(0,1fr)_88px_176px_124px]";

export function RemedialQuizPicker() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    requestJson<{ quizzes: RemedialQuiz[] }>("/api/remedial/kuis", undefined, "Daftar kuis belum bisa dimuat")
      .then((data) => {
        if (!cancelled) setState({ status: "ready", quizzes: data.quizzes });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Daftar kuis belum bisa dimuat") });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (state.status === "loading") return <QuizListSkeleton />;
  if (state.status === "error") {
    return (
      <LoadError
        title="Daftar kuis belum bisa dimuat"
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  if (state.quizzes.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
        <h2 className="text-lg font-semibold text-foreground">Belum ada kuis yang selesai</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-muted">
          Remedial butuh nilai siswa. Jalankan kuis digital di kelas sampai selesai, lalu kembali ke sini.
        </p>
        <Link href="/dashboard/kuis" className="btn-outline mt-6">
          Buka Kuis saya
        </Link>
      </div>
    );
  }

  const term = query.trim().toLowerCase();
  const visible = state.quizzes.filter((quiz) => quiz.judul.toLowerCase().includes(term));

  return (
    <div>
      <label htmlFor="remedial-picker-search" className="mb-2 block text-base font-semibold text-foreground">
        Cari kuis
      </label>
      <input
        id="remedial-picker-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Ketik judul kuis"
        className="field-input px-4 sm:max-w-md"
      />
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        <div
          aria-hidden="true"
          className={`hidden gap-4 border-b border-border bg-soft px-5 py-3 text-base font-semibold text-muted md:grid ${COLUMNS}`}
        >
          <span>Judul</span>
          <span>KKM</span>
          <span>Di bawah KKM</span>
          <span className="text-right">Dibuat</span>
        </div>
        {visible.length === 0 ? (
          <p className="px-5 py-6 text-base text-muted">Tidak ada kuis dengan judul &ldquo;{query.trim()}&rdquo;.</p>
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((quiz) => (
              <li key={quiz.public_id}>
                <Link
                  href={`/dashboard/remedial/${quiz.public_id}`}
                  className={`focus-ring group grid gap-2 px-5 py-4 transition-colors hover:bg-soft md:items-center md:gap-4 ${COLUMNS}`}
                >
                  <span className="text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary-strong md:truncate md:text-base">
                    {quiz.judul}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted md:contents">
                    <span className="tabular-nums">KKM {quiz.kkm}</span>
                    <span className="tabular-nums">
                      <span className={quiz.di_bawah_kkm > 0 ? "font-semibold text-danger-text" : "text-foreground"}>
                        {quiz.di_bawah_kkm > 0 ? `${quiz.di_bawah_kkm} siswa` : "Tidak ada"}
                      </span>
                      <span className="text-muted">, dari {quiz.siswa_selesai} siswa</span>
                    </span>
                    <span className="md:text-right">{formatQuizDate(quiz.created_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
