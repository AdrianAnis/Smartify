"use client";

import Image from "next/image";
import Link from "next/link";
import { QuizRow, QuizRowHeader } from "@/components/dashboard/QuizRow";
import { HomeSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadError } from "@/components/ui/LoadError";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { isRunningStatus, useQuizList, type QuizListItem } from "@/lib/dashboard/use-quiz-list";
import { usePlanSummary, type PlanSummary } from "@/lib/subscription/use-plan-summary";
import { PLAN_BY_CODE, formatEndsAt } from "@/lib/subscription/plans";
import { useAttention } from "@/lib/dashboard/use-attention";
import type { AttentionEntry } from "@/lib/dashboard/attention";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

const RECENT_LIMIT = 5;
const LOW_QUOTA_THRESHOLD = 2;

interface AttentionItem {
  key: string;
  title: string;
  description: string;
  href: string;
  actionLabel: string;
}

const WEEKLY_REMINDER_MS = 24 * 60 * 60 * 1000;

function featureAttention(entry: AttentionEntry): AttentionItem {
  const key = `${entry.kind}-${entry.quizId}`;
  switch (entry.kind) {
    case "kertas_siap":
      return {
        key,
        title: entry.judul,
        description: `Hasil pemeriksaan ${entry.count} lembar kertas sudah siap. Tinjau, lalu simpan nilainya.`,
        href: `/dashboard/pemeriksaan-kertas/${entry.quizId}`,
        actionLabel: "Tinjau hasil",
      };
    case "kertas_diproses":
      return {
        key,
        title: entry.judul,
        description: `Smartify sedang membaca ${entry.count} lembar kertas. Hasilnya muncul di sini saat siap.`,
        href: `/dashboard/pemeriksaan-kertas/${entry.quizId}`,
        actionLabel: "Lihat progres",
      };
    case "kertas_belum":
      return {
        key,
        title: entry.judul,
        description: "Kuis kertas ini belum diperiksa. Foto lembar jawaban siswa untuk mulai menilai.",
        href: `/dashboard/pemeriksaan-kertas/${entry.quizId}`,
        actionLabel: "Periksa kertas",
      };
    case "remedial":
      return {
        key,
        title: entry.judul,
        description: `${entry.count} siswa di bawah KKM dan belum dibuatkan remedial.`,
        href: `/dashboard/remedial/${entry.quizId}`,
        actionLabel: "Buat remedial",
      };
  }
}

function buildAttention(quizzes: QuizListItem[], summary: PlanSummary | null, entries: AttentionEntry[]): AttentionItem[] {
  const items: AttentionItem[] = quizzes.filter((quiz) => isRunningStatus(quiz.status)).map((quiz) => ({
    key: `run-${quiz.public_id}`,
    title: quiz.judul,
    description: "Sedang berjalan di kelas. Pantau siapa yang sudah selesai.",
    href: `/quiz/${quiz.public_id}`,
    actionLabel: "Buka kuis",
  }));
  items.push(...entries.map(featureAttention));

  const drafts = quizzes.filter((quiz) => quiz.status === "draft");
  if (drafts.length === 1) {
    items.push({
      key: `draft-${drafts[0].public_id}`,
      title: drafts[0].judul,
      description: "Masih draf. Periksa soalnya, lalu siapkan untuk kelas.",
      href: `/quiz/${drafts[0].public_id}`,
      actionLabel: "Periksa soal",
    });
  } else if (drafts.length > 1) {
    items.push({
      key: "drafts",
      title: `${drafts.length} kuis masih draf`,
      description: "Periksa soalnya satu per satu sebelum dipakai di kelas.",
      href: "/dashboard/kuis",
      actionLabel: "Lihat daftar",
    });
  }

  const generationLeft = summary?.generation.remaining ?? null;
  if (summary?.plan && generationLeft !== null && generationLeft <= LOW_QUOTA_THRESHOLD) {
    items.push({
      key: "quota",
      title: generationLeft === 0 ? "Kuota buat kuis sudah habis" : `Sisa kuota tinggal ${generationLeft} kuis`,
      description: "Perpanjang atau naikkan paket supaya tetap bisa membuat kuis baru.",
      href: "/dashboard/billing",
      actionLabel: "Lihat paket",
    });
  }

  if (summary?.plan?.cadence === "weekly" && summary.expiredAt && !summary.next) {
    const msLeft = new Date(summary.expiredAt).getTime() - Date.now();
    if (msLeft > 0 && msLeft <= WEEKLY_REMINDER_MS) {
      items.push({
        key: "weekly-ending",
        title: `Paket ${summary.plan.name} berakhir besok`,
        description: `Berlaku sampai ${formatEndsAt(new Date(summary.expiredAt))}. Perpanjang supaya tetap bisa membuat kuis.`,
        href: "/dashboard/billing",
        actionLabel: "Perpanjang paket",
      });
    }
  }

  return items;
}

function UpgradeCard() {
  const pro = PLAN_BY_CODE.pro_monthly;
  return (
    <section aria-labelledby="upgrade-title" className="rounded-md border border-border bg-hero p-6 sm:p-7">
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
        <Link href="/payment/checkout?paket=pro_monthly" className="btn-outline w-full shrink-0 md:w-auto">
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
  const attentionState = useAttention();

  if (quizState.status === "loading" || planState.status === "loading") return <HomeSkeleton />;

  const quizzes = quizState.status === "ready" ? quizState.quizzes : [];
  const summary = planState.status === "ready" ? planState.summary : null;
  const attention = buildAttention(quizzes, summary, attentionState.status === "ready" ? attentionState.items : []);
  const recent = quizzes.slice(0, RECENT_LIMIT);
  const firstName = user?.nama.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">
        {firstName ? `Halo, ${firstName}` : "Beranda"}
      </h1>

      <section aria-labelledby="create-title" className="brand-dots flex items-center justify-between gap-6 rounded-md border border-border p-6 sm:p-8">
        <div>
          <h2 id="create-title" className="text-2xl font-bold text-foreground">
            Buat kuis baru
          </h2>
          <p className="mt-2 max-w-md text-base leading-7 text-muted">
            Unggah materi PDF, atur jumlah soal, lalu pilih siswa menjawab di HP atau di kertas. Tiga langkah, sekitar satu menit.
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

      {quizState.status === "ready" && (
        <section aria-labelledby="attention-title">
          <h2 id="attention-title" className="text-xl font-bold text-foreground">
            Perlu perhatian
          </h2>
          {attentionState.status === "error" && (
            <p className="mt-3 text-base text-muted">
              {PAPER_CHECK_ENABLED ? "Info pemeriksaan kertas dan remedial" : "Info remedial"} belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.
            </p>
          )}
          {attention.length === 0 ? (
            <p className="mt-3 rounded-md border border-border bg-card px-5 py-4 text-base text-muted">
              {attentionState.status === "loading" ? "Memeriksa yang perlu ditindaklanjuti..." : "Tidak ada yang perlu ditindaklanjuti sekarang."}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
              {attention.map((item) => (
                <li key={item.key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-base text-muted">{item.description}</p>
                  </div>
                  <Link href={item.href} className="btn-outline w-full shrink-0 sm:w-auto">
                    {item.actionLabel}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {summary?.plan?.id === "starter" && <UpgradeCard />}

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
          <div className="mt-3 overflow-hidden rounded-md border border-border bg-card">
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
