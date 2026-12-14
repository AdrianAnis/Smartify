"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  IconBlueprint,
  IconCheck,
  IconDevice,
  IconPaper,
  IconPaperCheck,
  IconQuizzes,
  IconRemedial,
  IconResult,
  type IconComponent,
} from "@/components/icons/SmartifyIcons";
import { ActionCard } from "@/components/ui/ActionCard";
import { RemedialRoster } from "@/components/remedial/RemedialRoster";
import { Tabs } from "@/components/ui/Tabs";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { QuizStatusChip } from "@/components/quiz/QuizStatusChip";
import { QuizDetailSkeleton } from "@/components/quiz/QuizDetailSkeleton";
import {
  ANSWER_MODE_LABELS,
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  QUIZ_TYPE_LABELS,
  toAnswerMode,
} from "@/lib/quiz/labels";
import { EDITABLE_STATUSES } from "@/lib/quiz/editable";
import type { QuizDetail, QuizSoal } from "@/lib/quiz/types";
import { DeleteQuizButton } from "./DeleteQuizButton";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

type DetailTab = "soal" | "hasil" | "pengaturan";

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: "soal", label: "Soal" },
  { id: "hasil", label: "Hasil" },
  { id: "pengaturan", label: "Pengaturan" },
];

interface ResultSummary {
  totalStudents: number;
  finishedStudents: number;
  avgScore: number;
  lulusCount: number;
  remedialCount: number;
}

interface QuizAction {
  key: string;
  title: string;
  description: string;
  actionLabel: string;
  icon: IconComponent;
  href: string;
  download?: boolean;
}

const MAX_ACTIONS = 4;

function buildActions(id: string, kuis: QuizDetail, summary: ResultSummary | null): QuizAction[] {
  const base = `/quiz/${id}`;
  const reviewQuestions: QuizAction = {
    key: "review",
    title: "Periksa soal",
    description: "Baca soal hasil AI, ubah yang kurang pas, lalu setujui.",
    actionLabel: "Periksa soal",
    icon: IconQuizzes,
    href: `${base}/preview`,
  };
  const downloadPaper: QuizAction = {
    key: "paper",
    title: "Unduh naskah soal",
    description: "Dokumen Word berisi semua soal, siap dicetak.",
    actionLabel: "Unduh naskah (.docx)",
    icon: IconPaper,
    href: `/api/quiz/${id}/export?format=docx`,
    download: true,
  };
  const viewResult: QuizAction = {
    key: "result",
    title: "Lihat hasil kelas",
    description:
      summary && summary.finishedStudents > 0
        ? `${summary.finishedStudents} siswa selesai, rata-rata nilai ${summary.avgScore}.`
        : "Nilai siswa, soal yang paling banyak salah, dan saran tindak lanjut.",
    actionLabel: "Buka hasil",
    icon: IconResult,
    href: `${base}/result`,
  };
  const kisiKisi: QuizAction = {
    key: "kisi-kisi",
    title: "Buat kisi-kisi",
    description: "Indikator dan level kognitif setiap soal, unduh sebagai Word atau Excel.",
    actionLabel: "Buat kisi-kisi",
    icon: IconBlueprint,
    href: `/dashboard/kisi-kisi/${id}`,
  };
  const remedial: QuizAction[] =
    kuis.status === "selesai" && summary && summary.remedialCount > 0
      ? [
          {
            key: "remedial",
            title: "Buat remedial",
            description: `${summary.remedialCount} siswa di bawah KKM. Buat soal baru dari topik yang paling banyak salah.`,
            actionLabel: "Buat remedial",
            icon: IconRemedial,
            href: `/dashboard/remedial/${id}`,
          },
        ]
      : [];
  const withKisi = (actions: QuizAction[]) => (kuis.total_soal > 0 ? [...actions, kisiKisi] : actions);

  if (kuis.mode_jawaban === "kertas") {
    const paperCheck: QuizAction[] = PAPER_CHECK_ENABLED
      ? [
          {
            key: "paper-check",
            title: "Periksa kertas jawaban",
            description: "Foto lembar jawaban siswa, Smartify membaca dan menilai setiap nomor untuk kamu tinjau.",
            actionLabel: "Periksa kertas",
            icon: IconPaperCheck,
            href: `/dashboard/pemeriksaan-kertas/${id}`,
          },
        ]
      : [];
    if (kuis.status === "draft") {
      return withKisi([{ ...reviewQuestions, description: "Periksa soal dulu sebelum dicetak untuk kelas." }, ...paperCheck, downloadPaper]);
    }
    if (kuis.status === "selesai") return withKisi([viewResult, ...remedial, ...paperCheck]);
    return withKisi([
      { ...downloadPaper, title: "Cetak soal untuk kelas", description: "Unduh naskah, cetak, lalu bagikan ke siswa." },
      ...paperCheck,
      reviewQuestions,
    ]);
  }

  switch (kuis.status) {
    case "draft":
      return withKisi([reviewQuestions, downloadPaper]);
    case "published":
      return withKisi([
        {
          key: "start",
          title: "Mulai di kelas",
          description: "Tampilkan kode dan QR di layar. Siswa bergabung dari HP tanpa perlu akun.",
          actionLabel: "Buka ruang tunggu",
          icon: IconDevice,
          href: `${base}/waiting-room`,
        },
        reviewQuestions,
        downloadPaper,
      ]);
    case "waiting":
      return withKisi([
        {
          key: "waiting",
          title: "Ruang tunggu sedang dibuka",
          description:
            summary && summary.totalStudents > 0
              ? `${summary.totalStudents} siswa sudah bergabung. Mulai kuis saat semua siap.`
              : "Tampilkan kode di layar kelas supaya siswa bisa bergabung.",
          actionLabel: "Lanjut ke ruang tunggu",
          icon: IconDevice,
          href: `${base}/waiting-room`,
        },
      ]);
    case "ongoing":
      return withKisi([
        {
          key: "monitor",
          title: "Kuis sedang berjalan",
          description: "Lihat siapa yang sudah selesai dan siapa yang keluar dari halaman kuis.",
          actionLabel: "Pantau kelas",
          icon: IconDevice,
          href: `${base}/monitor`,
        },
      ]);
    case "selesai":
      return withKisi([
        viewResult,
        ...remedial,
        {
          key: "scores",
          title: "Unduh nilai",
          description: "File Excel berisi nilai semua siswa, siap disalin ke rapor.",
          actionLabel: "Unduh nilai (.xlsx)",
          icon: IconPaper,
          href: `/api/quiz/${id}/export?format=xlsx`,
          download: true,
        },
      ]);
    default:
      return [reviewQuestions];
  }
}

function nextStepText(kuis: QuizDetail) {
  if (kuis.status === "draft") return "Langkah berikutnya: periksa soal, lalu setujui supaya siap dipakai.";
  if (kuis.mode_jawaban === "kertas") return "Siswa menjawab di kertas. Cetak naskah soal untuk kelas.";
  if (kuis.status === "published") return "Soal sudah disetujui. Buka ruang tunggu saat kelas siap.";
  if (kuis.status === "selesai") return "Kuis sudah selesai. Hasil kelas bisa dilihat dan diunduh.";
  return "Kuis sedang berjalan di kelas.";
}

function QuestionList({ id, kuis, soal }: { id: string; kuis: QuizDetail; soal: QuizSoal[] }) {
  const editable = EDITABLE_STATUSES.includes(kuis.status);

  if (soal.length === 0) {
    return <p className="rounded-md border border-border bg-card px-5 py-4 text-base text-muted">Kuis ini belum punya soal.</p>;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-muted">{soal.length} soal. Jawaban benar ditandai dengan tulisan &ldquo;Kunci&rdquo;.</p>
        {editable && (
          <Link href={`/quiz/${id}/preview`} className="btn-outline w-full sm:w-auto">
            Ubah soal
          </Link>
        )}
      </div>
      <ol className="space-y-3">
        {soal.map((item, index) => (
          <li key={item.public_id} className="rounded-md border border-border bg-card p-5">
            <p className="text-base font-semibold text-muted">
              Soal {index + 1}, {QUESTION_TYPE_LABELS[item.tipe_soal] ?? item.tipe_soal}
            </p>
            <p className="mt-2 whitespace-pre-line text-lg leading-7 text-foreground">{item.teks_soal}</p>
            <QuestionFigure src={item.gambar_url} />
            {item.pilihan.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {item.pilihan.map((option, optionIndex) => (
                  <li
                    key={option.public_id}
                    className={`flex items-start gap-3 rounded-md border px-4 py-2.5 text-base ${
                      option.is_benar ? "border-emerald-600 bg-emerald-50 text-foreground" : "border-border text-foreground"
                    }`}
                  >
                    <span className="font-semibold">{String.fromCharCode(65 + optionIndex)}.</span>
                    <span className="min-w-0 flex-1">{option.teks_pilihan}</span>
                    {option.is_benar && (
                      <span className="flex shrink-0 items-center gap-1 font-semibold text-emerald-800">
                        <IconCheck className="h-4 w-4" aria-hidden="true" />
                        Kunci
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              item.kunci_jawaban && (
                <p className="mt-3 rounded-md border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-base text-foreground">
                  <span className="font-semibold text-emerald-800">Kunci: </span>
                  {item.kunci_jawaban.jawaban_text}
                </p>
              )
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ResultPanel({ id, kuis, summary }: { id: string; kuis: QuizDetail; summary: ResultSummary | null }) {
  if (!summary || summary.finishedStudents === 0) {
    const paperText = PAPER_CHECK_ENABLED
      ? "Hasil kuis kertas muncul di sini setelah lembar jawaban diperiksa."
      : "Kuis kertas dinilai sendiri oleh guru, hasilnya tidak tercatat di sini.";
    const text =
      kuis.mode_jawaban === "kertas"
        ? paperText
        : "Belum ada siswa yang menyelesaikan kuis ini. Hasil muncul di sini setelah kuis dijalankan di kelas.";
    return <p className="rounded-md border border-border bg-card px-5 py-4 text-base text-muted">{text}</p>;
  }

  const stats = [
    { label: "Siswa selesai", value: `${summary.finishedStudents} dari ${summary.totalStudents}` },
    { label: "Rata-rata nilai", value: String(summary.avgScore) },
    { label: `Lulus KKM ${kuis.kkm}`, value: `${summary.lulusCount} siswa` },
    { label: "Perlu remedial", value: `${summary.remedialCount} siswa` },
  ];

  return (
    <div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-md border border-border bg-card p-5">
            <dt className="text-base text-muted">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {kuis.status === "selesai" && (
          <Link href={`/quiz/${id}/result`} className="btn-outline w-full sm:w-auto">
            Buka hasil lengkap
          </Link>
        )}
        <a href={`/api/quiz/${id}/export?format=xlsx`} download className="btn-outline w-full sm:w-auto">
          Unduh nilai (.xlsx)
        </a>
      </div>
    </div>
  );
}

function SettingsPanel({ id, kuis }: { id: string; kuis: QuizDetail }) {
  const settings = [
    { label: "Cara menjawab", value: kuis.mode_jawaban === "kertas" ? "Di kertas" : "Di HP atau laptop" },
    { label: "Jenis soal", value: QUIZ_TYPE_LABELS[kuis.jenis_soal] ?? kuis.jenis_soal },
    { label: "Tingkat kesulitan", value: DIFFICULTY_LABELS[kuis.tingkat_kesulitan] ?? kuis.tingkat_kesulitan },
    { label: "Durasi", value: `${kuis.durasi_menit} menit` },
    { label: "KKM", value: String(kuis.kkm) },
    { label: "Kode kuis", value: kuis.kode_kuis },
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 rounded-md border border-border bg-card p-6 sm:grid-cols-2 lg:grid-cols-3">
        {settings.map((item) => (
          <div key={item.label}>
            <dt className="text-base text-muted">{item.label}</dt>
            <dd className="mt-1 text-lg font-semibold text-foreground">{item.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="delete-title" className="rounded-md border border-danger-border bg-card p-6">
        <h3 id="delete-title" className="text-lg font-bold text-foreground">
          Hapus kuis
        </h3>
        <p className="mt-1 text-base text-muted">
          Soal, kunci jawaban, dan hasil siswa ikut terhapus. Kuis yang sedang berjalan tidak bisa dihapus.
        </p>
        <div className="mt-4">
          <DeleteQuizButton id={id} judul={kuis.judul} status={kuis.status} />
        </div>
      </section>
    </div>
  );
}

export default function QuizDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [kuis, setKuis] = useState<QuizDetail | null>(null);
  const [soal, setSoal] = useState<QuizSoal[]>([]);
  const [summary, setSummary] = useState<ResultSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<DetailTab>("soal");

  useEffect(() => {
    const load = async () => {
      try {
        const [res, sRes] = await Promise.all([fetch(`/api/quiz/${id}`), fetch(`/api/quiz/${id}/summary`)]);
        if (res.status === 401) {
          router.replace(`/auth/login?redirect=/quiz/${id}`);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setKuis({ ...data.kuis, mode_jawaban: toAnswerMode(data.kuis?.mode_jawaban) });
        setSoal(Array.isArray(data.soal) ? data.soal : []);

        if (sRes.ok) {
          const sData = await sRes.json();
          if (sData.stats) setSummary(sData.stats);
        }
      } catch (err) {
        setError(err instanceof Error && err.message ? err.message : "Detail kuis belum bisa dimuat");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, router]);

  if (loading) return <QuizDetailSkeleton />;

  if (error || !kuis) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-md border border-border bg-card p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">Kuis tidak dapat dibuka</h1>
        <p className="mt-2 text-base text-muted">{error || "Kuis tidak ditemukan"}</p>
        <Link href="/dashboard/kuis" className="btn-primary mt-6">
          Kembali ke Kuis saya
        </Link>
      </div>
    );
  }

  const actions = buildActions(id, kuis, summary).slice(0, MAX_ACTIONS);

  return (
    <div>
      <header>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{kuis.judul}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-muted">
          <QuizStatusChip status={kuis.status} />
          <span>{ANSWER_MODE_LABELS[kuis.mode_jawaban]}</span>
          <span>{kuis.total_soal} soal</span>
          <span>{kuis.durasi_menit} menit</span>
        </div>
        <p className="mt-4 max-w-2xl text-lg text-foreground">{nextStepText(kuis)}</p>
      </header>

      <section
        aria-label="Yang bisa dilakukan"
        className={`mt-6 grid gap-4 md:grid-cols-2 ${actions.length >= MAX_ACTIONS ? "2xl:grid-cols-4" : "xl:grid-cols-3"}`}
      >
        {actions.map((action, index) => (
          <ActionCard
            key={action.key}
            title={action.title}
            description={action.description}
            actionLabel={action.actionLabel}
            icon={action.icon}
            href={action.href}
            download={action.download}
            primary={index === 0}
          />
        ))}
      </section>

      {kuis.is_remedial && (
        <div className="mt-6">
          <RemedialRoster quizId={id} />
        </div>
      )}

      <div className="mt-10">
        <Tabs label="Bagian kuis" tabs={DETAIL_TABS} active={tab} onChange={setTab}>
          {tab === "soal" && <QuestionList id={id} kuis={kuis} soal={soal} />}
          {tab === "hasil" && <ResultPanel id={id} kuis={kuis} summary={summary} />}
          {tab === "pengaturan" && <SettingsPanel id={id} kuis={kuis} />}
        </Tabs>
      </div>
    </div>
  );
}
