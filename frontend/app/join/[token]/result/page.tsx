"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Flag, X } from "lucide-react";
import { AuthBackdrop } from "@/components/auth/AuthShowcase";
import { Confetti } from "@/components/quiz/Confetti";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { ScoreCalculating } from "@/components/quiz/ScoreCalculating";
import { useCountUp } from "@/lib/hooks/use-count-up";

interface ReviewQuestion {
  soalId: number;
  urutan: number;
  teksSoal: string;
  gambarUrl: string | null;
  tipeSoal: string;
  topik: string;
  penjelasan: string;
  studentAnswer: string;
  isBenar: boolean;
  correctAnswer: string;
}

interface ResultData {
  nama: string;
  judul: string;
  kkm: number;
  totalSoal: number;
  score: number;
  statusKelulusan: "lulus" | "remedial";
  gradedAt: string;
  correctCount: number;
  reviewAvailable: boolean;
  reviewQuestions: ReviewQuestion[];
}

const REVEAL_DELAY_MS = 2600;
const COUNT_UP_MS = 1800;
const RING_RADIUS = 88;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function formatScore(value: number) {
  return Number.isInteger(value) ? value : Number(value.toFixed(1));
}

export default function StudentQuizResultPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [result, setResult] = useState<ResultData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showReview, setShowReview] = useState(false);
  const reviewRef = useRef<HTMLDivElement>(null);
  const [waited, setWaited] = useState(false);
  const revealed = waited && result !== null;
  const animatedScore = useCountUp(revealed ? (result?.score ?? 0) : 0, COUNT_UP_MS);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { token: t } = await params;
      if (cancelled) return;
      setToken(t);

      try {
        const res = await fetch(`/api/join/${t}/result`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? "Gagal memuat hasil kuis.");
          return;
        }
        setResult(data);
      } catch {
        if (!cancelled) setError("Terjadi kesalahan koneksi.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setWaited(true), reduceMotion ? 0 : REVEAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  function toggleReview() {
    const next = !showReview;
    setShowReview(next);
    if (next) {
      setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }

  if (isLoading) return <ScoreCalculating durationMs={REVEAL_DELAY_MS} />;

  if (error || !result) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-sm rounded-xl bg-card p-8 text-center border border-border">
          <p className="text-sm text-muted">{error || "Hasil kuis belum ada"}</p>
          <button
            type="button"
            onClick={() => router.replace(`/join/${token}`)}
            className="btn-primary mt-4"
          >
            Kembali
          </button>
        </div>
      </div>
    );
  }

  if (!revealed) return <ScoreCalculating durationMs={REVEAL_DELAY_MS} />;

  const isLulus = result.statusKelulusan === "lulus";
  const correctCount = result.correctCount;
  const incorrectCount = Math.max(0, result.totalSoal - correctCount);
  const displayScore = animatedScore >= result.score ? formatScore(result.score) : Math.round(animatedScore);
  const correctPercent = result.totalSoal > 0 ? (correctCount / result.totalSoal) * 100 : 0;
  const stats = [
    { label: "Batas lulus", value: String(result.kkm), icon: Flag, badge: "bg-warning", tone: "text-foreground" },
    { label: "Benar", value: String(correctCount), icon: Check, badge: "bg-success", tone: "text-success-text" },
    { label: "Salah", value: String(incorrectCount), icon: X, badge: "bg-danger", tone: "text-danger-text" },
  ];

  return (
    <main className="brand-night relative flex min-h-dvh flex-col overflow-x-hidden text-white">
      {isLulus && <Confetti />}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 animate-[flash-out_700ms_ease-out_both] bg-white motion-reduce:hidden"
      />
      <AuthBackdrop />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center lg:max-w-5xl">
        <header className="flex justify-center px-4 pt-8">
          <Image src="/logo_smartify_white.svg" alt="Smartify" width={150} height={35} priority />
        </header>
        <div className="flex flex-col gap-8 px-4 pb-8 pt-8 sm:px-6 lg:flex-row lg:items-center lg:gap-16">
          <section className="flex flex-col items-center text-center lg:flex-1">
            <p className="text-base text-white/85">Hasil kuis</p>
            <h2 className="mt-1 break-words text-xl font-bold">{result.judul}</h2>
            <div className="mt-6">
              <div className="relative mx-auto h-56 w-56 sm:h-64 sm:w-64">
                <svg viewBox="0 0 200 200" fill="none" aria-hidden="true" className="h-full w-full">
                  <circle cx="100" cy="100" r={RING_RADIUS} stroke="#ffffff" strokeOpacity="0.2" strokeWidth="14" />
                  <circle
                    cx="100"
                    cy="100"
                    r={RING_RADIUS}
                    stroke="#ffffff"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={RING_LENGTH}
                    strokeDashoffset={RING_LENGTH * (1 - Math.min(animatedScore, 100) / 100)}
                    transform="rotate(-90 100 100)"
                  />
                  <g transform={`rotate(${result.kkm * 3.6} 100 100)`}>
                    <line x1="100" y1="2" x2="100" y2="26" stroke="var(--warning)" strokeWidth="5" strokeLinecap="round" />
                  </g>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-base text-white/85">Nilai Kamu</p>
                  <p className="animate-[score-pop_500ms_ease-out_1800ms_backwards] text-7xl font-bold leading-none tabular-nums tracking-tight motion-reduce:animate-none sm:text-8xl">
                    {displayScore}
                  </p>
                </div>
              </div>
            </div>
            <h1 className="mt-5 animate-[rise-in_600ms_ease-out_1900ms_backwards] break-words text-2xl font-bold leading-tight motion-reduce:animate-none sm:text-3xl">
              {isLulus ? `Selamat ${result.nama}, kamu lulus!` : `${result.nama}, kamu perlu remedial`}
            </h1>
            <p className="mt-2 max-w-md animate-[rise-in_600ms_ease-out_2100ms_backwards] text-balance text-base text-white/85 motion-reduce:animate-none">
              {isLulus
                ? "Nilaimu sudah mencapai batas lulus. Pertahankan semangat belajarmu ya."
                : "Belum mencapai batas lulus. Pelajari pembahasannya, gurumu akan memberi arahan."}
            </p>
          </section>

          <section className="animate-[rise-in_600ms_ease-out_400ms_backwards] rounded-3xl bg-card p-5 text-foreground motion-reduce:animate-none lg:w-96 lg:shrink-0">
            <p className="text-base font-semibold">
              {correctCount} dari {result.totalSoal} soal benar
            </p>
            <div
              role="img"
              aria-label={`${correctCount} benar, ${incorrectCount} salah`}
              className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full bg-border"
            >
              <span className="bg-success" style={{ width: `${correctPercent}%` }} />
              <span className="bg-danger" style={{ width: `${100 - correctPercent}%` }} />
            </div>
            <dl className="mt-5 grid grid-cols-3 divide-x divide-border">
              {stats.map((item) => (
                <div key={item.label} className="flex flex-col items-center px-2">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${item.badge}`}>
                      <item.icon className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                    </span>
                    <dd className={`text-3xl font-bold tabular-nums ${item.tone}`}>{item.value}</dd>
                  </div>
                  <dt className="mt-1 text-sm text-muted">{item.label}</dt>
                </div>
              ))}
            </dl>
            {result.reviewAvailable ? (
              <button
                type="button"
                onClick={toggleReview}
                className="btn-primary mt-5 w-full animate-[rise-in_600ms_ease-out_2300ms_backwards] motion-reduce:animate-none"
              >
                {showReview ? "Sembunyikan pembahasan" : "Lihat jawaban dan pembahasan"}
              </button>
            ) : (
              <p className="mt-5 text-sm text-muted">Pembahasan soal tersedia setelah guru mengakhiri kuis.</p>
            )}
          </section>
        </div>

        {showReview && (
          <section className="px-4 pb-8 sm:px-6">
            <div ref={reviewRef} className="scroll-mt-4 space-y-4 rounded-3xl bg-card p-4 text-foreground sm:p-6">
              <h2 className="text-lg font-bold text-foreground">Jawaban dan pembahasan</h2>
              {result.reviewQuestions.map((q, idx) => (
                <article key={q.soalId} className="space-y-3 rounded-xl bg-card p-5 border border-border">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">Soal {idx + 1}.</span>
                      <span className="rounded-md bg-input px-2 py-0.5 text-xs font-medium text-muted">
                        {q.topik}
                      </span>
                    </div>
                    {q.isBenar ? (
                      <span className="shrink-0 rounded-full bg-success-subtle px-2.5 py-0.5 text-xs font-semibold text-success-text">Benar</span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-danger-subtle px-2.5 py-0.5 text-xs font-semibold text-danger-text">Salah</span>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{q.teksSoal}</p>
                  <QuestionFigure src={q.gambarUrl} className="" />

                  <div className="space-y-1.5 rounded-xl bg-soft p-3.5 text-sm">
                    <div className="flex gap-2">
                      <span className="w-28 shrink-0 font-medium text-muted">Jawabanmu:</span>
                      <span
                        className={`font-semibold ${q.isBenar ? "text-success-text" : "text-danger-text"}`}
                      >
                        {q.studentAnswer || "(Tidak dijawab)"}
                      </span>
                    </div>
                    {!q.isBenar && q.correctAnswer && (
                      <div className="flex gap-2">
                        <span className="w-28 shrink-0 font-medium text-muted">Kunci jawaban:</span>
                        <span className="font-semibold text-success-text">{q.correctAnswer}</span>
                      </div>
                    )}
                  </div>

                  {q.penjelasan && (
                    <div className="rounded-md bg-success-subtle p-3.5 text-sm leading-relaxed text-success-text">
                      <span className="mb-0.5 block font-semibold">Penjelasan</span>
                      {q.penjelasan}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
