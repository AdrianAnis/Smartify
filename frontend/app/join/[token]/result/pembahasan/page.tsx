"use client";

import { use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, CheckCircle2, ChevronLeft, ChevronRight, House, X, XCircle } from "lucide-react";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { SoalDrawer, SoalDrawerTrigger } from "@/components/quiz/SoalDrawer";
import { MessagePanel } from "@/components/ui/MessagePanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { readJson } from "@/lib/api/client";
import { STUDENT_HOME } from "@/lib/auth/roles";
import type { ResultData, ReviewQuestion } from "@/lib/classroom/hasil-types";

type StatusSoal = "benar" | "salah" | "kosong";

function statusSoal(q: ReviewQuestion): StatusSoal {
  if (q.isBenar) return "benar";
  return q.studentAnswer.trim() ? "salah" : "kosong";
}

const STATUS_LABEL: Record<StatusSoal, string> = {
  benar: "Benar",
  salah: "Salah",
  kosong: "Tidak dijawab",
};

function formatScore(value: number) {
  return Number.isInteger(value) ? value : Number(value.toFixed(1));
}

function StatusText({ status }: { status: StatusSoal }) {
  const Icon = status === "benar" ? CheckCircle2 : XCircle;
  const tone = status === "benar" ? "text-success-text" : "text-danger-text";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-base font-bold ${tone}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

function DaftarSoalPanel({
  result,
  currentIndex,
  onSelect,
  onClose,
  hasilHref,
}: {
  result: ResultData;
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose?: () => void;
  hasilHref: string;
}) {
  const salah = result.reviewQuestions.length - result.correctCount;

  return (
    <section aria-label="Daftar Soal" className="p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-card-foreground">Daftar Soal</h3>
          <p className="mt-0.5 text-base text-muted">
            Nilai <span className="font-semibold text-card-foreground">{formatScore(result.score)}</span>, {result.correctCount} benar, {salah} salah
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar soal"
            className="focus-ring -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-input"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 grid max-h-72 grid-cols-5 gap-2 overflow-y-auto p-1">
        {result.reviewQuestions.map((q, index) => {
          const isCurrent = index === currentIndex;
          const status = statusSoal(q);
          const Icon = status === "benar" ? Check : X;

          return (
            <button
              key={q.soalId}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Soal ${index + 1}, ${STATUS_LABEL[status].toLowerCase()}${isCurrent ? ", sedang dibuka" : ""}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`focus-ring flex h-11 w-full items-center justify-center gap-0.5 rounded-md border text-sm font-bold transition-colors ${
                isCurrent
                  ? "border-primary-strong! bg-primary text-primary-foreground"
                  : status === "benar"
                    ? "border-success-text! bg-success-subtle text-success-text"
                    : "border-danger-strong! bg-danger-subtle text-danger-text"
              }`}
            >
              {index + 1}
              <Icon className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <Link href={hasilHref} className="btn-outline mt-4 w-full">
        Lihat ringkasan nilai
      </Link>
    </section>
  );
}

function PilihanGanda({ q }: { q: ReviewQuestion }) {
  return (
    <div className="mt-6">
      {!q.studentAnswer.trim() && <p className="text-sm font-semibold text-danger-text">Anda tidak menjawab soal ini.</p>}
      <ul className="mt-3 space-y-3">
        {q.pilihan.map((p, idx) => {
          const dipilih = p.teks === q.studentAnswer;
          const tone = p.benar ? "kunci" : dipilih ? "salah" : "biasa";
          const keterangan = p.benar ? (dipilih ? "Jawaban Anda, benar" : "Jawaban yang benar") : dipilih ? "Jawaban Anda" : null;

          return (
            <li
              key={p.pilihanId}
              className={`flex min-h-14 min-w-0 items-center gap-4 rounded-md border-2 px-4 py-3 ${
                tone === "kunci"
                  ? "border-success-text! bg-success-subtle"
                  : tone === "salah"
                    ? "border-danger-strong! bg-danger-subtle"
                    : "border-border"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  tone === "kunci"
                    ? "bg-success-text text-white"
                    : tone === "salah"
                      ? "bg-danger-strong text-white"
                      : "bg-input text-muted"
                }`}
              >
                {String.fromCharCode(65 + idx)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-base font-medium text-card-foreground">{p.teks}</span>
                {keterangan && (
                  <span className={`mt-0.5 block text-sm font-semibold ${tone === "kunci" ? "text-success-text" : "text-danger-text"}`}>
                    {keterangan}
                  </span>
                )}
              </span>
              {tone === "kunci" && <CheckCircle2 className="h-5 w-5 shrink-0 text-success-text" aria-hidden="true" />}
              {tone === "salah" && <XCircle className="h-5 w-5 shrink-0 text-danger-text" aria-hidden="true" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function JawabanTeks({ q }: { q: ReviewQuestion }) {
  return (
    <dl className="mt-6 space-y-3">
      <div className={`rounded-md border-2 p-4 ${q.isBenar ? "border-success-text! bg-success-subtle" : "border-danger-strong! bg-danger-subtle"}`}>
        <dt className={`text-sm font-semibold ${q.isBenar ? "text-success-text" : "text-danger-text"}`}>Jawaban Anda</dt>
        <dd className="mt-1 whitespace-pre-line break-words text-base text-card-foreground">
          {q.studentAnswer.trim() || "Tidak dijawab"}
        </dd>
      </div>
      {!q.isBenar && q.correctAnswer && (
        <div className="rounded-md border-2 border-success-text! bg-success-subtle p-4">
          <dt className="text-sm font-semibold text-success-text">Jawaban yang benar</dt>
          <dd className="mt-1 whitespace-pre-line break-words text-base text-card-foreground">{q.correctAnswer}</dd>
        </div>
      )}
    </dl>
  );
}

export default function PembahasanKuisPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const hasilHref = `/join/${token}/result`;
  const [result, setResult] = useState<ResultData | null>(null);
  const [error, setError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/join/${token}/result`);
        const data = await readJson(res);
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? "Gagal memuat pembahasan.");
          return;
        }
        setResult(data as ResultData);
      } catch {
        if (!cancelled) setError("Terjadi kesalahan koneksi. Muat ulang halaman ini.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentIndex]);

  const homeHref = result?.kuisKelas ? STUDENT_HOME : "/";

  if (!result && !error) {
    return (
      <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">
          Memuat pembahasan
        </span>
        <div className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-11 w-11 sm:w-48" />
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl gap-6 p-4 sm:p-6">
          <Skeleton className="h-96 min-w-0 flex-1 rounded-xl" />
          <Skeleton className="hidden h-80 w-72 rounded-xl lg:block" />
        </div>
      </div>
    );
  }

  if (error || !result || !result.reviewAvailable || result.reviewQuestions.length === 0) {
    const pesan = error || (result?.reviewAvailable ? "Kuis ini belum memiliki soal untuk dibahas." : "Pembahasan tersedia setelah guru mengakhiri kuis.");
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md">
          <MessagePanel
            title="Pembahasan belum bisa dibuka"
            description={pesan}
            action={
              <Link href={hasilHref} className="btn-primary">
                Kembali ke hasil
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const soal = result.reviewQuestions;
  const q = soal[Math.min(currentIndex, soal.length - 1)];
  const isLast = currentIndex >= soal.length - 1;
  const status = statusSoal(q);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image src="/logo_smartify.svg" alt="Smartify" width={124} height={29} priority className="shrink-0" />
            <div className="hidden h-5 w-px bg-border sm:block" />
            <span className="hidden truncate text-sm font-semibold text-card-foreground sm:block">
              Pembahasan {result.judul}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={homeHref}
              className="focus-ring inline-flex h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-primary-strong transition-colors hover:bg-primary-tint"
            >
              <House className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Kembali ke beranda</span>
            </Link>
            <SoalDrawerTrigger label={`Buka daftar soal, ${result.correctCount} dari ${soal.length} benar`} onClick={() => setDrawerOpen(true)} />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-6 p-4 pb-28 sm:p-6 sm:pb-28 lg:pb-6">
        <div className="min-w-0 flex-1">
          <article className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 bg-primary-tint px-5 py-3 sm:px-8">
              <p className="text-base font-bold text-primary-strong">
                Soal {currentIndex + 1} dari {soal.length}
              </p>
              <StatusText status={status} />
            </div>

            <div className="p-5 sm:p-8">
              {q.topik && <p className="mb-2 text-sm text-muted">Topik: {q.topik}</p>}
              <h2 className="whitespace-pre-line text-lg font-semibold leading-relaxed text-card-foreground sm:text-xl">{q.teksSoal}</h2>
              <QuestionFigure src={q.gambarUrl} className="mt-4" />

              {q.tipeSoal === "pilihan_ganda" && q.pilihan.length > 0 ? <PilihanGanda q={q} /> : <JawabanTeks q={q} />}

              <section aria-labelledby="judul-pembahasan" className="mt-6 rounded-md bg-soft p-4 sm:p-5">
                <h3 id="judul-pembahasan" className="text-base font-bold text-card-foreground">
                  Pembahasan
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-base leading-relaxed text-card-foreground">
                  {q.penjelasan || "Guru belum menambahkan pembahasan untuk soal ini."}
                </p>
              </section>
            </div>
          </article>

          <nav
            aria-label="Navigasi soal"
            className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:px-6 lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
          >
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              aria-label="Sebelumnya"
              className="btn-outline w-12 px-0 lg:w-auto lg:px-5"
            >
              <ChevronLeft className="h-5 w-5 lg:h-4 lg:w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Sebelumnya</span>
            </button>

            {isLast ? (
              <Link href={homeHref} className="btn-primary">
                <House className="h-4 w-4" aria-hidden="true" />
                Kembali ke beranda
              </Link>
            ) : (
              <button type="button" onClick={() => setCurrentIndex((prev) => Math.min(soal.length - 1, prev + 1))} className="btn-primary">
                Selanjutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </nav>
        </div>

        <aside className="sticky top-20 hidden w-72 shrink-0 rounded-xl border border-border bg-card lg:block">
          <DaftarSoalPanel result={result} currentIndex={currentIndex} onSelect={setCurrentIndex} hasilHref={hasilHref} />
        </aside>
      </main>

      <SoalDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <DaftarSoalPanel
          result={result}
          currentIndex={currentIndex}
          onSelect={(index) => {
            setCurrentIndex(index);
            setDrawerOpen(false);
          }}
          onClose={() => setDrawerOpen(false)}
          hasilHref={hasilHref}
        />
      </SoalDrawer>
    </div>
  );
}
