"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { ChoiceCard } from "@/components/ui/ChoiceCard";
import { LoadError } from "@/components/ui/LoadError";
import { NumberField, inRange } from "@/components/ui/NumberField";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, errorMessage, postJson, requestJson } from "@/lib/api/client";
import { DIFFICULTY_LABELS } from "@/lib/quiz/labels";
import {
  WEAK_TOPIC_THRESHOLD,
  defaultFocusTopics,
  focusTopics,
  type RemedialStudent,
  type TopicInfo,
} from "@/lib/remedial/analysis";
import { REMEDIAL_STEPS } from "@/lib/remedial/steps";

interface Candidates {
  judul: string;
  kkm: number;
  difficulty: string;
  durasiMenit: number;
  totalSoal: number;
  maxSoal: number;
  hardAllowed: boolean;
  students: RemedialStudent[];
  topics: TopicInfo[];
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
  const [topicOverride, setTopicOverride] = useState<Record<string, boolean>>({});
  const [jumlahSoal, setJumlahSoal] = useState<number | null | undefined>(undefined);
  const [durasi, setDurasi] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [showErrors, setShowErrors] = useState(false);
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
        setDurasi(data.durasiMenit);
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

  const toggleStudent = (nama: string) => {
    setStepError("");
    setTopicOverride({});
    setJumlahSoal(undefined);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(nama)) next.delete(nama);
      else next.add(nama);
      return next;
    });
  };

  if (step === 1) {
    return (
      <div>
        {header(1)}
        <section aria-labelledby="students-title" className="mt-8">
          <h2 id="students-title" className="text-xl font-bold text-foreground">
            Siapa yang ikut remedial?
          </h2>
          <p className="mt-1 max-w-2xl text-base text-muted">
            Siswa dengan nilai di bawah KKM ({data.kkm}) sudah tercentang sebagai saran. Guru yang menentukan siapa yang ikut, dan hanya
            siswa yang dicentang yang bisa masuk kuis remedial.
          </p>
          <p className="mt-3 max-w-2xl rounded-md border border-border bg-hero px-4 py-3 text-base text-foreground">
            Siswa masuk dengan mengetik nama, jadi sistem belum bisa memastikan orangnya sama. Awasi kelas saat remedial berlangsung.
          </p>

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
                        onChange={() => toggleStudent(student.nama)}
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

  const focus = focusTopics(
    data.students.filter((student) => selected.has(student.nama)),
    data.topics,
  );
  const suggested = new Set(defaultFocusTopics(focus));
  const isTopicOn = (topik: string) => topicOverride[topik] ?? suggested.has(topik);
  const chosenTopics = focus.filter((item) => isTopicOn(item.topik));
  const chosenSoalCount = chosenTopics.reduce((sum, item) => sum + item.soalCount, 0);
  const defaultCount = Math.max(1, Math.min(chosenSoalCount || data.totalSoal, data.maxSoal));
  const count = jumlahSoal === undefined ? defaultCount : jumlahSoal;

  const errors = {
    topics: chosenTopics.length === 0 ? "Pilih minimal 1 topik." : "",
    count: !inRange(count, 1, data.maxSoal) ? `Isi 1 sampai ${data.maxSoal} soal.` : "",
    duration: !inRange(durasi, 1, 180) ? "Isi 1 sampai 180 menit." : "",
  };
  const hasErrors = Boolean(errors.topics || errors.count || errors.duration);
  const fieldError = (message: string) => (showErrors ? message : "");

  const toggleTopic = (topik: string) => {
    setStepError("");
    setTopicOverride((prev) => ({ ...prev, [topik]: !isTopicOn(topik) }));
  };

  const handleCreate = async () => {
    if (hasErrors || count === null || durasi === null) {
      setShowErrors(true);
      return;
    }
    setSubmitting(true);
    setStepError("");
    try {
      const { quizId: remedialId } = await postJson<{ quizId: string }>(
        `/api/quiz/${quizId}/remedial`,
        {
          siswa: [...selected],
          topik: chosenTopics.map((item) => item.topik),
          jumlahSoal: count,
          durasiMenit: durasi,
          difficulty,
        },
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
        <p className="mt-1 max-w-2xl text-base text-muted">
          Soal baru disusun dari soal, kunci, dan penjelasan di kuis ini, jadi tidak perlu mengunggah materi lagi.
        </p>

        <fieldset className="mt-6" aria-describedby={showErrors && errors.topics ? "topics-error" : undefined}>
          <legend className="text-base font-semibold text-foreground">Topik yang diulang</legend>
          <p className="mt-1 text-base text-muted">
            Topik yang paling banyak salah di antara siswa terpilih sudah dicentang. Guru boleh mengubahnya.
          </p>
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {focus.map((item, index) => {
              const id = `topik-${index}`;
              return (
                <li key={item.topik}>
                  <label htmlFor={id} className="flex min-h-12 cursor-pointer items-start gap-4 px-5 py-4 hover:bg-soft md:items-center">
                    <input
                      id={id}
                      type="checkbox"
                      checked={isTopicOn(item.topik)}
                      onChange={() => toggleTopic(item.topik)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)] md:mt-0"
                    />
                    <span className="grid min-w-0 flex-1 gap-1 md:grid-cols-[minmax(0,1fr)_260px] md:items-center md:gap-4">
                      <span className="text-lg font-semibold text-foreground md:text-base">{item.topik}</span>
                      <span className="text-base tabular-nums">
                        <span className={item.errorRate > WEAK_TOPIC_THRESHOLD ? "font-semibold text-danger-text" : "text-foreground"}>
                          {Math.round(item.errorRate * 100)}% salah
                        </span>
                        <span className="text-muted">, {item.soalCount} soal di kuis asal</span>
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {fieldError(errors.topics) && (
            <p id="topics-error" role="alert" className="mt-2 text-base font-medium text-danger-text">
              {errors.topics}
            </p>
          )}
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <NumberField
            id="jumlah-soal"
            label="Jumlah soal"
            value={count}
            onChange={setJumlahSoal}
            suffix="soal"
            error={fieldError(errors.count)}
          />
          <NumberField id="durasi" label="Durasi" value={durasi} onChange={setDurasi} suffix="menit" error={fieldError(errors.duration)} />
        </div>
        <p className="mt-2 text-base text-muted">
          Maksimal {data.maxSoal} soal. Bentuk soal dan KKM ({data.kkm}) mengikuti kuis asal.
        </p>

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
