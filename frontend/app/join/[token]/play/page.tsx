"use client";

import { use, useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  Grid,
  X,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";
import { supabase } from "@/lib/supabase/client";

const ANSWER_SAVE_RETRIES = 2;
const ANSWER_RETRY_DELAY_MS = 1000;
const TEXT_ANSWER_SAVE_DELAY_MS = 600;
const LEFT_QUIZ_KEY_PREFIX = "smartify-left-quiz-";

interface QuestionOption {
  pilihan_id: number;
  teks_pilihan: string;
  urutan: number;
}

interface Question {
  soal_id: number;
  teks_soal: string;
  tipe_soal: "pilihan_ganda" | "isian_singkat" | "uraian";
  poin: number;
  urutan: number;
  topik: string;
  gambar_url: string | null;
  pilihan: QuestionOption[];
}

interface QuizMeta {
  kuisId: number;
  judul: string;
  durasiMenit: number;
  kkm: number;
  status: string;
  waktuMulaiSesi: string | null;
  totalSoal: number;
}

function QuestionListPanel({
  questions,
  answers,
  currentIndex,
  answeredCount,
  onSelect,
  onSubmit,
  onClose,
}: {
  questions: Question[];
  answers: Record<number, string>;
  currentIndex: number;
  answeredCount: number;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  onClose?: () => void;
}) {
  return (
    <section aria-label="Daftar Soal" className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-card-foreground">Daftar Soal</h3>
          <p className="mt-0.5 text-xs text-muted">
            <span className="font-semibold text-primary">{answeredCount}</span> dari {questions.length} sudah dijawab
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar soal"
            className="focus-ring flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-input"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-4 grid max-h-72 grid-cols-5 gap-2 overflow-y-auto p-1">
        {questions.map((question, index) => {
          const isCurrent = index === currentIndex;
          const isAnswered = Boolean(answers[question.soal_id]?.trim());

          return (
            <button
              key={question.soal_id}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Soal ${index + 1}${isCurrent ? ", aktif" : isAnswered ? ", sudah dijawab" : ", belum dijawab"}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`focus-ring flex h-11 w-full items-center justify-center rounded-md border text-sm font-bold transition-colors ${
                isCurrent
                  ? "border-primary-strong! bg-primary text-primary-foreground"
                  : isAnswered
                    ? "border-success! bg-success-subtle text-success-text"
                    : "border-border bg-card text-muted hover:border-primary! hover:text-primary"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
          Sedang dibuka
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-success! bg-success-subtle" />
          Sudah dijawab
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-border bg-card" />
          Belum
        </span>
      </div>

      <button type="button" onClick={onSubmit} className="btn-outline mt-4 w-full">
        <Send className="h-4 w-4" />
        Kumpulkan Jawaban
      </button>
    </section>
  );
}

export default function StudentQuizPlayPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const router = useRouter();
  const { token } = use(params);
  const [kuis, setKuis] = useState<QuizMeta | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [violationAlertOpen, setViolationAlertOpen] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [unsavedCount, setUnsavedCount] = useState(0);
  const [submitError, setSubmitError] = useState("");
  const isAutoSubmittingRef = useRef(false);
  const lastViolationAtRef = useRef(0);
  const isLeavingRef = useRef(false);
  const answersRef = useRef<Record<number, string>>({});
  const pendingSavesRef = useRef(new Map<number, Promise<boolean>>());
  const draftTimersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const failedSavesRef = useRef(new Set<number>());

  useEffect(() => {
    async function loadQuiz(t: string) {
      try {
        const res = await fetch(`/api/join/${t}/questions`);
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            router.replace(`/join/${t}`);
            return;
          }
          setError(data.error ?? "Gagal memuat soal kuis.");
          return;
        }

        if (data.peserta?.status === "selesai") {
          router.replace(`/join/${t}/result`);
          return;
        }

        setKuis(data.kuis);
        setQuestions(data.questions ?? []);
        setViolationCount(data.peserta?.tabViolations ?? 0);

        const saved: Record<number, string> = {};
        (data.savedAnswers ?? []).forEach((a: { soal_id: number; jawaban_text: string }) => {
          saved[a.soal_id] = a.jawaban_text;
        });
        answersRef.current = saved;
        setAnswers(saved);
      } catch {
        setError("Terjadi kesalahan koneksi saat memuat kuis.");
      } finally {
        setIsLoading(false);
      }
    }

    void loadQuiz(token);
  }, [token, router]);

  const sendAnswer = useCallback(
    (soalId: number, text: string) => {
      const attempt = async (retriesLeft: number): Promise<boolean> => {
        try {
          const res = await fetch(`/api/join/${token}/answers`, {
            method: "POST",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ soalId, jawabanText: text }),
          });
          if (res.ok) return true;
          if (res.status < 500 && res.status !== 429) return false;
        } catch {}
        if (retriesLeft === 0) return false;
        await new Promise((resolve) => setTimeout(resolve, ANSWER_RETRY_DELAY_MS));
        return attempt(retriesLeft - 1);
      };

      const previous = pendingSavesRef.current.get(soalId) ?? Promise.resolve(true);
      const job = previous.then(async () => {
        if (answersRef.current[soalId] !== text) return true;
        const ok = await attempt(ANSWER_SAVE_RETRIES);
        if (answersRef.current[soalId] === text) {
          if (ok) failedSavesRef.current.delete(soalId);
          else failedSavesRef.current.add(soalId);
          setUnsavedCount(failedSavesRef.current.size);
        }
        return ok;
      });

      pendingSavesRef.current.set(soalId, job);
      void job.finally(() => {
        if (pendingSavesRef.current.get(soalId) === job) pendingSavesRef.current.delete(soalId);
      });
      return job;
    },
    [token],
  );

  const flushDrafts = useCallback(() => {
    draftTimersRef.current.forEach((timer, soalId) => {
      clearTimeout(timer);
      void sendAnswer(soalId, answersRef.current[soalId] ?? "");
    });
    draftTimersRef.current.clear();
  }, [sendAnswer]);

  useEffect(() => {
    const timers = draftTimersRef.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  const performSubmit = useCallback(
    async (force = false) => {
      if (isSubmitting || isAutoSubmittingRef.current) return;
      isAutoSubmittingRef.current = true;
      setIsSubmitting(true);
      setSubmitError("");

      const stopWithError = (message: string) => {
        setSubmitError(message);
        setSubmitDialogOpen(true);
        isAutoSubmittingRef.current = false;
        setIsSubmitting(false);
      };

      flushDrafts();
      await Promise.allSettled([...pendingSavesRef.current.values()]);
      if (failedSavesRef.current.size > 0) {
        await Promise.allSettled(
          [...failedSavesRef.current].map((soalId) =>
            sendAnswer(soalId, answersRef.current[soalId] ?? ""),
          ),
        );
      }
      if (failedSavesRef.current.size > 0 && !force) {
        stopWithError(
          `${failedSavesRef.current.size} jawaban belum tersimpan. Periksa koneksi internet, lalu coba kumpulkan lagi.`,
        );
        return;
      }

      try {
        const res = await fetch(`/api/join/${token}/submit`, { method: "POST" });
        const data = await res.json();
        if (res.ok) {
          router.replace(`/join/${token}/result`);
          return;
        }
        stopWithError(data.error ?? "Gagal mengumpulkan kuis.");
      } catch {
        stopWithError("Terjadi kesalahan jaringan saat mengumpulkan kuis. Coba lagi.");
      }
    },
    [token, isSubmitting, router, flushDrafts, sendAnswer],
  );

  useEffect(() => {
    if (!kuis || !kuis.waktuMulaiSesi) return;

    const startTime = new Date(kuis.waktuMulaiSesi).getTime();
    const durationMs = kuis.durasiMenit * 60 * 1000;
    const endTime = startTime + durationMs;

    const interval = setInterval(() => {
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((endTime - now) / 1000));
      setRemainingSeconds(diffSec);

      if (diffSec <= 0) {
        clearInterval(interval);
        void performSubmit(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [kuis, performSubmit]);

  useEffect(() => {
    if (!kuis?.kuisId) return;

    async function syncQuizStatus() {
      try {
        const res = await fetch(`/api/join/${token}`, { cache: "no-store" });
        const data = await res.json();
        if (data.status === "selesai" || data.status === "finished") {
          const resultRes = await fetch(`/api/join/${token}/result?ready=1`, {
            cache: "no-store",
          });
          const resultData = await resultRes.json();
          if (resultRes.ok && resultData.ready) {
            router.replace(`/join/${token}/result`);
          } else if (!resultRes.ok) {
            console.error(
              `Failed to verify quiz result before navigation: HTTP ${resultRes.status}`,
            );
          }
        }
      } catch (error) {
        console.error("Failed to sync active quiz status:", error);
      }
    }

    const channel = supabase
      .channel(`quiz-${token}`, { config: { private: false } })
      .on(
        "broadcast",
        { event: "quiz-updated" },
        () => {
          void syncQuizStatus();
        },
      )
      .subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          void syncQuizStatus();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Student quiz realtime subscription failed:", error ?? status);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [kuis?.kuisId, token, router]);

  const reportViolation = useCallback(async () => {
    if (isSubmitting || isAutoSubmittingRef.current) return;
    const now = Date.now();
    if (now - lastViolationAtRef.current < 1000) return;
    lastViolationAtRef.current = now;

    try {
      const res = await fetch(`/api/join/${token}/violations`, { method: "POST" });
      const data = await res.json();
      if (data.autoSubmitted) {
        isAutoSubmittingRef.current = true;
        router.replace(`/join/${token}/result`);
        return;
      }
      if (data.violations) {
        setViolationCount(data.violations);
        setViolationAlertOpen(true);
      }
    } catch (error) {
      console.error("Failed to report tab violation:", error);
    }
  }, [token, isSubmitting, router]);

  useEffect(() => {
    if (!kuis?.kuisId) return;
    const timer = setTimeout(() => {
      const key = `${LEFT_QUIZ_KEY_PREFIX}${token}`;
      let leftBefore = false;
      try {
        leftBefore = sessionStorage.getItem(key) === "1";
        sessionStorage.removeItem(key);
      } catch {}
      const navigation = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (leftBefore && navigation?.type !== "reload") void reportViolation();
    }, 0);
    return () => clearTimeout(timer);
  }, [kuis?.kuisId, token, reportViolation]);

  useEffect(() => {
    function markLeaving() {
      isLeavingRef.current = true;
      flushDrafts();
      try {
        sessionStorage.setItem(`${LEFT_QUIZ_KEY_PREFIX}${token}`, "1");
      } catch {}
    }

    function handlePageShow(event: PageTransitionEvent) {
      isLeavingRef.current = false;
      if (event.persisted) void reportViolation();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden" && !isLeavingRef.current) {
        void reportViolation();
      }
    }

    function handleBlur() {
      if (!isLeavingRef.current) void reportViolation();
    }

    window.addEventListener("beforeunload", markLeaving);
    window.addEventListener("pagehide", markLeaving);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("beforeunload", markLeaving);
      window.removeEventListener("pagehide", markLeaving);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [reportViolation, flushDrafts, token]);

  function handleSelectAnswer(soalId: number, text: string, debounce = false) {
    answersRef.current = { ...answersRef.current, [soalId]: text };
    setAnswers(answersRef.current);

    const pending = draftTimersRef.current.get(soalId);
    if (pending) clearTimeout(pending);

    if (!debounce) {
      draftTimersRef.current.delete(soalId);
      void sendAnswer(soalId, text);
      return;
    }

    draftTimersRef.current.set(
      soalId,
      setTimeout(() => {
        draftTimersRef.current.delete(soalId);
        void sendAnswer(soalId, answersRef.current[soalId] ?? "");
      }, TEXT_ANSWER_SAVE_DELAY_MS),
    );
  }

  function getTimerTone(sec: number | null) {
    if (sec !== null && sec <= 60) return "border-danger! bg-danger-subtle text-danger-text";
    if (sec !== null && sec <= 300) return "border-warning/30! bg-warning-subtle text-warning-text";
    return "border-primary/20! bg-primary/10 text-primary";
  }

  function formatTimer(sec: number | null) {
    if (sec === null) return "--:--";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col" aria-busy="true">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-6 p-4 sm:p-6">
          <div className="min-w-0 flex-1 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-32 rounded-full" />
              </div>
              <Skeleton className="h-4 w-14" />
            </div>
            <Skeleton className="mt-6 h-7 w-full" />
            <Skeleton className="mt-2 h-7 w-2/3" />
            <div className="mt-8 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </div>
          <div className="hidden w-72 shrink-0 rounded-2xl border border-border bg-card p-5 shadow-sm lg:block">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-2 h-3 w-36" />
            <div className="mt-4 grid grid-cols-5 gap-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
            <Skeleton className="mt-6 h-10 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !kuis || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-danger" />
          <h1 className="mt-3 text-lg font-bold text-card-foreground">Gagal Memuat Kuis</h1>
          <p className="mt-2 text-sm text-muted">{error || "Soal tidak tersedia"}</p>
        </div>
      </div>
    );
  }

  const currentSoal = questions[currentIndex];
  const answeredCount = Object.keys(answers).filter((k) => answers[Number(k)]?.trim()).length;
  const isLastQuestion = currentIndex === questions.length - 1;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);
  const unansweredCount = questions.length - answeredCount;
  const remainingChances = Math.max(0, MAX_TAB_VIOLATIONS - violationCount);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image src="/logo_smartify.svg" alt="Smartify" width={100} height={24} priority className="shrink-0" />
            <div className="hidden h-5 w-px bg-border sm:block" />
            <span className="hidden truncate text-sm font-semibold text-card-foreground sm:block">{kuis.judul}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              role="timer"
              aria-label="Sisa waktu"
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-bold tabular-nums transition-colors ${getTimerTone(
                remainingSeconds,
              )}`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Buka daftar soal, ${answeredCount} dari ${questions.length} sudah dijawab`}
              className="focus-ring flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium text-card-foreground transition-colors hover:bg-input lg:hidden"
            >
              <Grid className="h-4 w-4 text-primary" />
              <span className="tabular-nums">
                {answeredCount}/{questions.length}
              </span>
            </button>
          </div>
        </div>
        <div
          className="h-1 w-full bg-input"
          role="progressbar"
          aria-label="Soal terjawab"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answeredCount}
        >
          <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${progressPercent}%` }} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-6 p-4 pb-28 sm:p-6 sm:pb-28 lg:pb-6">
        <div className="min-w-0 flex-1">
          {violationCount > 0 && (
            <p className="mb-4 flex items-start gap-2 rounded-md border border-warning/40! bg-warning-subtle px-4 py-3 text-sm text-warning-text">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Kamu sudah keluar halaman {violationCount} dari {MAX_TAB_VIOLATIONS} kali. Tetap di halaman ini sampai selesai.
            </p>
          )}

          <article className="overflow-hidden rounded-md border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-primary-tint px-5 py-3 sm:px-8">
              <p className="text-base font-bold text-primary-strong">
                Soal {currentIndex + 1} dari {questions.length}
              </p>
              <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                {currentSoal.topik && <span>{currentSoal.topik}</span>}
                <span className="font-semibold">{currentSoal.poin} poin</span>
              </p>
            </div>

            <div className="p-5 sm:p-8">
              <h2 className="whitespace-pre-line text-lg font-semibold leading-relaxed text-card-foreground sm:text-xl">
                {currentSoal.teks_soal}
              </h2>
              <QuestionFigure src={currentSoal.gambar_url} className="mt-4" />

              {currentSoal.tipe_soal === "pilihan_ganda" ? (
                <fieldset className="mt-6">
                  <legend className="text-sm text-muted">Pilih satu jawaban</legend>
                  <div className="mt-3 space-y-3">
                    {currentSoal.pilihan.map((p, idx) => {
                      const isSelected = answers[currentSoal.soal_id] === p.teks_pilihan;
                      const letter = String.fromCharCode(65 + idx);

                      return (
                        <button
                          key={p.pilihan_id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectAnswer(currentSoal.soal_id, p.teks_pilihan)}
                          className={`focus-ring group flex min-h-14 w-full min-w-0 items-center gap-4 rounded-md border-2 px-4 py-3 text-left transition-colors ${
                            isSelected ? "border-primary! bg-primary-tint" : "border-border hover:border-primary! hover:bg-soft"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                              isSelected ? "bg-primary text-primary-foreground" : "bg-input text-muted group-hover:text-primary"
                            }`}
                          >
                            {letter}
                          </span>
                          <span className="min-w-0 flex-1 break-words text-base font-medium text-card-foreground">
                            {p.teks_pilihan}
                          </span>
                          <CheckCircle2
                            className={`h-5 w-5 shrink-0 text-primary transition-opacity ${isSelected ? "opacity-100" : "opacity-0"}`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : (
                <div className="mt-6">
                  <label htmlFor="text-answer" className="block text-sm text-muted">
                    Tulis jawabanmu
                  </label>
                  <textarea
                    id="text-answer"
                    rows={5}
                    value={answers[currentSoal.soal_id] ?? ""}
                    onChange={(e) => handleSelectAnswer(currentSoal.soal_id, e.target.value, true)}
                    onBlur={flushDrafts}
                    placeholder="Ketik di sini"
                    className="field-input mt-3 p-4"
                  />
                </div>
              )}

              <p className="mt-4 text-sm text-muted-foreground">Jawaban tersimpan otomatis.</p>
            </div>
          </article>

          {unsavedCount > 0 && (
            <p
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-subtle px-4 py-3 text-sm text-warning-text"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {unsavedCount} jawaban belum tersimpan. Periksa koneksi internet, jawaban akan dikirim ulang saat dikumpulkan.
            </p>
          )}

          <nav
            aria-label="Navigasi soal"
            className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:px-6 lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
          >
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="btn-outline"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Sebelumnya
            </button>

            {isLastQuestion ? (
              <button type="button" onClick={() => setSubmitDialogOpen(true)} className="btn-primary">
                Kumpulkan
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="btn-primary"
              >
                Selanjutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </nav>
        </div>

        <aside className="sticky top-20 hidden w-72 shrink-0 lg:block">
          <QuestionListPanel
            questions={questions}
            answers={answers}
            currentIndex={currentIndex}
            answeredCount={answeredCount}
            onSelect={setCurrentIndex}
            onSubmit={() => setSubmitDialogOpen(true)}
          />
        </aside>
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Daftar Soal"
            className="max-h-[calc(100dvh-1rem)] w-full overflow-y-auto rounded-t-xl bg-background p-3 shadow-xl sm:max-w-md sm:rounded-xl sm:p-4"
          >
            <QuestionListPanel
              questions={questions}
              answers={answers}
              currentIndex={currentIndex}
              answeredCount={answeredCount}
              onSelect={(index) => {
                setCurrentIndex(index);
                setDrawerOpen(false);
              }}
              onSubmit={() => {
                setDrawerOpen(false);
                setSubmitDialogOpen(true);
              }}
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={submitDialogOpen}
        title="Kumpulkan jawaban kuis?"
        description={`${
          unansweredCount > 0
            ? `Masih ada ${unansweredCount} soal yang belum dijawab.`
            : "Semua soal sudah dijawab."
        } Setelah dikumpulkan, jawaban tidak bisa diubah lagi.`}
        confirmLabel="Ya, kumpulkan"
        cancelLabel="Periksa lagi"
        loadingLabel="Mengumpulkan..."
        tone="primary"
        loading={isSubmitting}
        error={submitError}
        onConfirm={() => void performSubmit()}
        onCancel={() => {
          setSubmitError("");
          setSubmitDialogOpen(false);
        }}
      />

      <ConfirmDialog
        open={violationAlertOpen}
        title={`Peringatan ${violationCount} dari ${MAX_TAB_VIOLATIONS}: kamu keluar dari halaman kuis`}
        description={`Pindah tab atau membuka aplikasi lain tercatat dan terlihat oleh guru. ${
          remainingChances === 1
            ? "Sekali lagi, jawabanmu langsung dikumpulkan."
            : `Kalau terjadi ${remainingChances} kali lagi, jawabanmu langsung dikumpulkan.`
        }`}
        cancelLabel="Saya mengerti, lanjutkan"
        onCancel={() => setViolationAlertOpen(false)}
      />
    </div>
  );
}
