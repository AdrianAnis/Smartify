"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { ChoiceCard } from "@/components/ui/ChoiceCard";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, errorMessage, postJson, requestJson } from "@/lib/api/client";
import { DIFFICULTY_LABELS } from "@/lib/quiz/labels";
import { REMEDIAL_STEPS } from "@/lib/remedial/steps";

interface Student {
  nama: string;
  score: number;
  belowKkm: boolean;
  topikSalah: string[];
}

interface Candidates {
  judul: string;
  kkm: number;
  difficulty: string;
  totalSoal: number;
  maxSoal: number;
  hardAllowed: boolean;
  students: Student[];
  topics: { topik: string; errorRate: number }[];
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: Candidates };

const DIFFICULTY_VALUES = ["easy", "medium", "hard"] as const;
type Difficulty = (typeof DIFFICULTY_VALUES)[number];

function toDifficulty(value: string): Difficulty {
  return (DIFFICULTY_VALUES as readonly string[]).includes(value) ? (value as Difficulty) : "medium";
}

function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

function RemedialWorkspace({ quizId }: { quizId: string }) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [step, setStep] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [jumlahSoal, setJumlahSoal] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [stepError, setStepError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await requestJson<Candidates>(`/api/quiz/${quizId}/remedial`, undefined, "Data siswa belum bisa dimuat");
        if (cancelled) return;
        setState({ status: "ready", data });
        setSelected(new Set(data.students.filter((s) => s.belowKkm).map((s) => s.nama)));
        setJumlahSoal(String(Math.min(data.totalSoal, data.maxSoal)));
        const original = toDifficulty(data.difficulty);
        setDifficulty(original === "hard" && !data.hardAllowed ? "medium" : original);
      } catch (err) {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Data siswa belum bisa dimuat") });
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
          Memuat nilai siswa
        </span>
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <LoadError
        title="Data remedial belum bisa dibuka"
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  const { data } = state;
  const header = (current: number) => (
    <FeatureHeader title="Remedial" steps={REMEDIAL_STEPS} current={current} quizTitle={data.judul} changeHref="/dashboard/remedial" />
  );

  if (data.students.length === 0) {
    return (
      <div>
        {header(1)}
        <div className="mt-8 rounded-xl border border-border bg-card px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">Belum ada nilai siswa di kuis ini</h2>
          <p className="mx-auto mt-2 max-w-md text-base text-muted">Remedial butuh nilai siswa. Pilih kuis lain yang sudah dikerjakan siswa.</p>
        </div>
      </div>
    );
  }

  const toggle = (nama: string) => {
    setStepError("");
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(nama)) next.delete(nama);
      else next.add(nama);
      return next;
    });
  };

  if (step === 1) {
    const weakTopics = data.topics.filter((topic) => topic.errorRate > 0.3);
    return (
      <div>
        {header(1)}
        <section aria-labelledby="students-title" className="mt-8">
          <h2 id="students-title" className="text-xl font-bold text-foreground">
            Siapa yang ikut remedial?
          </h2>
          <p className="mt-1 max-w-2xl text-base text-muted">
            Siswa dengan nilai di bawah KKM ({data.kkm}) sudah tercentang. Hanya siswa yang dicentang yang bisa mengikuti kuis remedial ini.
          </p>
          {weakTopics.length > 0 && (
            <p className="mt-3 max-w-2xl rounded-md border border-border bg-hero px-4 py-3 text-base text-foreground">
              Topik yang paling banyak salah:{" "}
              {weakTopics
                .slice(0, 4)
                .map((topic) => `${topic.topik} (${Math.round(topic.errorRate * 100)}% salah)`)
                .join(", ")}
              .
            </p>
          )}

          <fieldset className="mt-5">
            <legend className="sr-only">Daftar siswa</legend>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {data.students.map((student, index) => {
                const id = `siswa-${index}`;
                return (
                  <li key={student.nama}>
                    <label htmlFor={id} className="flex cursor-pointer items-start gap-4 px-5 py-4 hover:bg-soft md:items-center">
                      <input
                        id={id}
                        type="checkbox"
                        checked={selected.has(student.nama)}
                        onChange={() => toggle(student.nama)}
                        className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)] md:mt-0"
                      />
                      <span className="grid min-w-0 flex-1 gap-1 md:grid-cols-[minmax(0,1fr)_200px_minmax(0,1.2fr)] md:items-center md:gap-4">
                        <span className="text-lg font-semibold text-foreground md:text-base">{student.nama}</span>
                        <span className="text-base tabular-nums">
                          <span className={student.belowKkm ? "font-semibold text-danger-text" : "text-foreground"}>
                            Nilai {formatScore(student.score)}
                          </span>
                          <span className="text-muted">{student.belowKkm ? ", di bawah KKM" : ", lulus"}</span>
                        </span>
                        <span className="text-base text-muted">
                          {student.topikSalah.length > 0 ? `Sering salah: ${student.topikSalah.join(", ")}` : "Tidak ada topik yang salah"}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          {stepError && (
            <p role="alert" className="mt-4 text-base font-medium text-danger-text">
              {stepError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                if (selected.size === 0) {
                  setStepError("Centang minimal 1 siswa untuk ikut remedial.");
                  return;
                }
                setStep(2);
              }}
              className="btn-primary w-full sm:w-auto"
            >
              Lanjut ke pengaturan soal
            </button>
            <p className="text-base text-muted">{selected.size} siswa dipilih</p>
          </div>
        </section>
      </div>
    );
  }

  const count = Number(jumlahSoal);
  const countError =
    jumlahSoal === "" || !Number.isInteger(count) || count < 1 || count > data.maxSoal
      ? `Isi jumlah soal 1 sampai ${data.maxSoal}.`
      : "";

  const handleCreate = async () => {
    if (countError) {
      setStepError(countError);
      return;
    }
    setSubmitting(true);
    setStepError("");
    try {
      const { quizId: remedialId } = await postJson<{ quizId: string }>(
        `/api/quiz/${quizId}/remedial`,
        { siswa: [...selected], jumlahSoal: count, difficulty },
        "Kuis remedial belum berhasil dibuat",
      );
      router.push(`/quiz/${remedialId}`);
    } catch (err) {
      setStepError(
        err instanceof ApiError && err.code === "SUBSCRIPTION_LIMIT"
          ? `${err.message} Buka menu Paket dan tagihan untuk melihat kuota.`
          : errorMessage(err, "Kuis remedial belum berhasil dibuat. Coba lagi sebentar lagi."),
      );
      setSubmitting(false);
    }
  };

  return (
    <div>
      {header(2)}
      <section aria-labelledby="settings-title" className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-8">
        <h2 id="settings-title" className="text-xl font-bold text-foreground">
          Atur soal remedial untuk {selected.size} siswa
        </h2>
        <p className="mt-1 text-base text-muted">Nilai awal sama dengan kuis asal. Soal baru disusun dari topik yang paling banyak salah.</p>

        <div className="mt-6 max-w-xs">
          <label htmlFor="jumlah-soal" className="mb-2 block text-base font-semibold text-foreground">
            Jumlah soal
          </label>
          <input
            id="jumlah-soal"
            type="text"
            inputMode="numeric"
            value={jumlahSoal}
            maxLength={2}
            onChange={(event) => {
              setStepError("");
              setJumlahSoal(event.target.value.replace(/\D/g, ""));
            }}
            aria-describedby="jumlah-soal-hint"
            className="field-input px-4"
          />
          <p id="jumlah-soal-hint" className="mt-2 text-base text-muted">
            Maksimal {data.maxSoal} soal.
          </p>
        </div>

        <fieldset className="mt-6">
          <legend className="text-base font-semibold text-foreground">Tingkat kesulitan</legend>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {DIFFICULTY_VALUES.map((value) => (
              <ChoiceCard
                key={value}
                name="difficulty"
                value={value}
                checked={difficulty === value}
                onSelect={() => setDifficulty(value)}
                title={DIFFICULTY_LABELS[value]}
                disabled={value === "hard" && !data.hardAllowed}
                lockedNote="Tersedia di paket Pro"
              />
            ))}
          </div>
        </fieldset>

        {stepError && (
          <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {stepError}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => {
              setStepError("");
              setStep(1);
            }}
            disabled={submitting}
            className="btn-outline w-full sm:w-auto"
          >
            Kembali ke daftar siswa
          </button>
          <button type="button" onClick={handleCreate} disabled={submitting} className="btn-primary w-full sm:w-auto">
            {submitting ? "Menyusun soal remedial..." : "Buat soal remedial"}
          </button>
        </div>
        <p className="mt-3 text-base text-muted" role="status">
          {submitting
            ? "Biasanya selesai dalam 30 sampai 60 detik. Jangan tutup halaman ini."
            : "Memakai 1 kuota generate. Setelah jadi, guru bisa memeriksa dan mengubah soalnya sebelum dipakai."}
        </p>
      </section>
    </div>
  );
}

export default function RemedialQuizPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ProGate feature="remedial">
      <RemedialWorkspace quizId={id} />
    </ProGate>
  );
}
