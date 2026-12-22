"use client";

import Image from "next/image";
import Link from "next/link";
import { QuizRow, QuizRowHeader } from "@/components/dashboard/QuizRow";
import { KelasGuruList } from "@/components/kelas/KelasGuruList";
import { HomeSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadError } from "@/components/ui/LoadError";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import { recentlyActiveKelas } from "@/lib/kelas/rules";
import type { KelasListResponse } from "@/lib/kelas/types";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useQuizList } from "@/lib/dashboard/use-quiz-list";
import { usePlanSummary } from "@/lib/subscription/use-plan-summary";
import { PLAN_BY_CODE } from "@/lib/subscription/plans";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

const RECENT_LIMIT = 5;

function UpgradeCard() {
  const pro = PLAN_BY_CODE.pro_monthly;
  return (
    <section aria-labelledby="upgrade-title" className="rounded-xl border border-secondary/20 bg-secondary-tint p-6 sm:p-7">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 id="upgrade-title" className="text-xl font-bold text-foreground">
            Buka Pro untuk kuis yang lebih lengkap
          </h2>
          <ul className="mt-3 space-y-1.5 text-base text-foreground">
            <li>{pro.generatePerPeriod} kuis per bulan, sampai {pro.maxQuestionsPerGenerate} soal per kuis</li>
            <li>Soal campuran pilihan ganda dan isian, tingkat sulit</li>
            <li>{PAPER_CHECK_ENABLED ? "Kisi-kisi, remedial otomatis, dan pemeriksaan lembar jawaban kertas" : "Kisi-kisi dan remedial otomatis"}</li>
          </ul>
        </div>
        <Link href="/payment/checkout?paket=pro_monthly" className="btn-secondary w-full shrink-0 md:w-auto">
          Lihat paket Pro
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const user = useCurrentUser();
  const { state: quizState, retry } = useQuizList();
  const planState = usePlanSummary();
  const { state: kelasState, retry: retryKelas } = useResource<KelasListResponse>("/api/kelas", "Daftar kelas belum bisa dimuat");

  if (quizState.status === "loading" || planState.status === "loading" || kelasState.status === "loading") return <HomeSkeleton />;

  const quizzes = quizState.status === "ready" ? quizState.quizzes : [];
  const summary = planState.status === "ready" ? planState.summary : null;
  const recent = quizzes.slice(0, RECENT_LIMIT);
  const recentKelas = kelasState.status === "ready" ? recentlyActiveKelas(kelasState.data.kelas, RECENT_LIMIT) : [];
  const firstName = user?.nama.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">
        {firstName ? `Halo, ${firstName}` : "Beranda"}
      </h1>

      <section aria-labelledby="create-title" className="brand-dots flex items-center justify-between gap-6 rounded-xl border border-border p-6 sm:p-8">
        <div>
          <h2 id="create-title" className="text-2xl font-bold text-foreground">
            Buat kuis baru
          </h2>
          <p className="mt-2 max-w-lg text-balance text-base leading-7 text-muted">
            Unggah materi PDF, atur jumlah soal, lalu periksa sekali lagi. Tiga langkah, sekitar satu menit.
          </p>
          <Link href="/generate" className="btn-primary mt-6 w-full sm:w-auto">
            Buat kuis baru
          </Link>
        </div>
        <Image
          src="/images/Analytics Dashboard Workflow Illustration.png"
          alt=""
          width={1774}
          height={887}
          sizes="440px"
          priority
          className="hidden h-auto w-[45%] max-w-[440px] shrink-0 md:block"
        />
      </section>

      {quizState.status === "error" && (
        <LoadError title="Daftar kuis belum bisa dimuat" message={quizState.message} onRetry={retry} />
      )}

      {summary?.plan?.id === "starter" && <UpgradeCard />}

      {kelasState.status === "error" && (
        <LoadError title="Daftar kelas belum bisa dimuat" message={withoutTrailingPeriod(kelasState.message)} onRetry={retryKelas} />
      )}

      {kelasState.status === "ready" && (
        <section aria-labelledby="recent-kelas-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recent-kelas-title" className="text-xl font-bold text-foreground">
              Kelas terbaru
            </h2>
            <Link
              href="/dashboard/kelas"
              className="focus-ring inline-flex min-h-12 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              {recentKelas.length > 0 ? "Lihat semua kelas" : "Buka halaman Kelas"}
            </Link>
          </div>
          {recentKelas.length > 0 ? (
            <div className="mt-3">
              <KelasGuruList label="Kelas terbaru" items={recentKelas} />
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-border bg-card px-5 py-4 text-base text-muted">
              Belum ada kelas aktif. Buat kelas agar siswa bisa bergabung dan nilainya masuk ke rekap.
            </p>
          )}
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recent-title" className="text-xl font-bold text-foreground">
              Kuis terbaru
            </h2>
            <Link
              href="/dashboard/kuis"
              className="focus-ring inline-flex min-h-12 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              Lihat semua kuis
            </Link>
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-card">
            <QuizRowHeader />
            <ul className="divide-y divide-border">
              {recent.map((quiz) => (
                <li key={quiz.public_id}>
                  <QuizRow quiz={quiz} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
