"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRightIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  IconDevice,
  IconPaper,
  IconPaperCheck,
  type IconComponent,
} from "@/components/icons/SmartifyIcons";
import { RemedialRoster } from "@/components/remedial/RemedialRoster";
import { Tabs } from "@/components/ui/Tabs";
import { QuizStatusChip } from "@/components/quiz/QuizStatusChip";
import { QuestionList } from "@/components/quiz/QuestionList";
import { QuizDetailSkeleton } from "@/components/quiz/QuizDetailSkeleton";
import {
  DIFFICULTY_LABELS,
  QUIZ_TYPE_LABELS,
  toAnswerMode,
} from "@/lib/quiz/labels";
import { EDITABLE_STATUSES } from "@/lib/quiz/editable";
import { canCreateKisi } from "@/lib/kisi-kisi/rules";
import type { QuizDetail, QuizSoal } from "@/lib/quiz/types";
import { QuizMenu } from "./QuizMenu";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";
import { readJson } from "@/lib/api/client";

type DetailTab = "soal" | "hasil";

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: "soal", label: "Soal" },
  { id: "hasil", label: "Hasil" },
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
  actionLabel: string;
  icon?: IconComponent;
  href: string;
  download?: boolean;
  primary?: boolean;
}

function buildQuestionActions(id: string, kuis: QuizDetail): QuizAction[] {
  const base = `/quiz/${id}`;
  const downloadPaper: QuizAction = {
    key: "paper",
    actionLabel: "Unduh soal",
    icon: IconPaper,
    href: `/api/quiz/${id}/export?format=docx`,
    download: true,
  };
  const withKisi = (actions: QuizAction[]): QuizAction[] =>
    kuis.total_soal > 0 && canCreateKisi(kuis.status) ? [{ key: "kisi-kisi", actionLabel: "Buat kisi-kisi", href: `/dashboard/kisi-kisi/${id}` }, ...actions] : actions;

  if (kuis.mode_jawaban === "kertas") {
    const paperCheck: QuizAction[] = PAPER_CHECK_ENABLED
      ? [{ key: "paper-check", actionLabel: "Periksa kertas", icon: IconPaperCheck, href: `/dashboard/pemeriksaan-kertas/${id}` }]
      : [];
    return withKisi([...paperCheck, downloadPaper]);
  }

  switch (kuis.status) {
    case "published":
      return withKisi([{ key: "start", actionLabel: "Buka ruang tunggu", icon: IconDevice, href: `${base}/waiting-room` }, downloadPaper]);
    case "waiting":
      return withKisi([{ key: "waiting", actionLabel: "Lanjut ke ruang tunggu", icon: IconDevice, href: `${base}/waiting-room` }]);
    case "ongoing":
      return withKisi([{ key: "monitor", actionLabel: "Pantau kelas", icon: IconDevice, href: `${base}/monitor` }]);
    default:
      return withKisi([downloadPaper]);
  }
}

function buildResultActions(id: string, kuis: QuizDetail, summary: ResultSummary | null): QuizAction[] {
  if (kuis.status === "draft" || !summary || summary.finishedStudents === 0) return [];
  const finished = kuis.status === "selesai";

  return [
    ...(finished && summary.remedialCount > 0
      ? [{ key: "remedial", actionLabel: "Buat remedial", href: `/dashboard/remedial/${id}` }]
      : []),
    ...(finished ? [{ key: "result", actionLabel: "Buka hasil lengkap", href: `/quiz/${id}/result`, primary: true }] : []),
  ];
}

function nextStepText(kuis: QuizDetail) {
  if (kuis.status === "draft") return "Periksa soal di bawah, ubah yang kurang pas, lalu tekan Publish Kuis.";
  if (kuis.mode_jawaban === "kertas") return "Siswa menjawab di kertas. Cetak naskah soal untuk kelas.";
  if (kuis.status === "published") return "Kuis sudah dipublish. Buka ruang tunggu saat kelas siap.";
  if (kuis.status === "selesai") return "Kuis sudah selesai. Hasil kelas bisa dilihat dan diunduh.";
  return "Kuis sedang berjalan di kelas.";
}

function ResultPanel({ kuis, summary }: { kuis: QuizDetail; summary: ResultSummary | null }) {
  if (!summary || summary.finishedStudents === 0) {
    const paperText = PAPER_CHECK_ENABLED
      ? "Hasil kuis kertas muncul di sini setelah lembar jawaban diperiksa."
      : "Kuis kertas dinilai sendiri oleh guru, hasilnya tidak tercatat di sini.";
    const text =
      kuis.mode_jawaban === "kertas"
        ? paperText
        : "Belum ada siswa yang menyelesaikan kuis ini. Hasil muncul di sini setelah kuis dijalankan di kelas.";
    return <p className="text-base text-muted">{text}</p>;
  }

  const stats = [
    { label: "Siswa selesai", value: `${summary.finishedStudents} dari ${summary.totalStudents}` },
    { label: "Rata-rata nilai", value: String(summary.avgScore) },
    { label: `Lulus KKM ${kuis.kkm}`, value: `${summary.lulusCount} siswa` },
    { label: "Perlu remedial", value: `${summary.remedialCount} siswa` },
  ];

  return (
    <>
      <p className="mb-4 text-base text-muted">
        {kuis.status === "selesai"
          ? "Ringkasan nilai siswa. Rincian per soal ada di hasil lengkap."
          : "Nilai sementara, masih bisa berubah sampai kuis selesai."}
      </p>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card p-5">
            <dt className="text-base text-muted">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function ActionButtons({ actions, onDownload }: { actions: QuizAction[]; onDownload: (href: string) => void }) {
  const mainKey = actions.find((action) => action.icon)?.key;

  return actions.map(({ key, actionLabel, icon: Icon, href, download, primary }) => {
    const variant = primary || key === mainKey ? "btn-primary" : Icon ? "btn-secondary" : "btn-outline";
    const className = `${variant} w-full sm:w-auto`;
    const content = (
      <>
        {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
        {actionLabel}
      </>
    );
    return download ? (
      <button key={key} type="button" onClick={() => onDownload(href)} className={className}>
        {content}
      </button>
    ) : (
      <Link key={key} href={href} className={className}>
        {content}
      </Link>
    );
  });
}

const DOWNLOAD_OPTIONS = [
  { value: "soal", label: "Soal saja", hint: "Untuk dibagikan ke siswa." },
  { value: "kunci", label: "Soal dengan kunci jawaban", hint: "Kunci ada di halaman terakhir, cocok untuk arsip guru." },
] as const;

type DownloadOption = (typeof DOWNLOAD_OPTIONS)[number]["value"];

function QuizInfo({ kuis }: { kuis: QuizDetail }) {
  const items = [
    { label: "Jumlah soal", value: `${kuis.total_soal} soal` },
    { label: "Jenis soal", value: QUIZ_TYPE_LABELS[kuis.jenis_soal] ?? kuis.jenis_soal },
    { label: "Tingkat kesulitan", value: DIFFICULTY_LABELS[kuis.tingkat_kesulitan] ?? kuis.tingkat_kesulitan },
    { label: "Durasi", value: `${kuis.durasi_menit} menit` },
    { label: "KKM", value: String(kuis.kkm) },
  ];

  return (
    <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 xl:grid-cols-6 brand-dots rounded-xl border border-border p-5 sm:p-6">
      <div>
        <dt className="text-base text-muted">Status</dt>
        <dd className="mt-1">
          <QuizStatusChip status={kuis.status} />
        </dd>
      </div>
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-base text-muted">{item.label}</dt>
          <dd className="mt-1 text-lg font-semibold text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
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
  const [editing, setEditing] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [downloadHref, setDownloadHref] = useState<string | null>(null);
  const [downloadOption, setDownloadOption] = useState<DownloadOption>("soal");

  useEffect(() => {
    const load = async () => {
      try {
        const [res, sRes] = await Promise.all([fetch(`/api/quiz/${id}`), fetch(`/api/quiz/${id}/summary`)]);
        if (res.status === 401) {
          router.replace(`/auth/login?redirect=/quiz/${id}`);
          return;
        }
        const data = await readJson(res);
        if (!res.ok) throw new Error(data.error);
        setKuis({ ...data.kuis, mode_jawaban: toAnswerMode(data.kuis?.mode_jawaban) });
        setSoal(Array.isArray(data.soal) ? data.soal : []);

        if (sRes.ok) {
          const sData = await readJson(sRes);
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
      <div className="mx-auto mt-10 max-w-lg rounded-xl border border-border bg-card p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">Kuis tidak dapat dibuka</h1>
        <p className="mt-2 text-base text-muted">{error || "Kuis tidak ditemukan"}</p>
        <Link href="/dashboard/kuis" className="btn-primary mt-6">
          Kembali ke Kuis saya
        </Link>
      </div>
    );
  }

  const actions = tab === "soal" ? buildQuestionActions(id, kuis) : buildResultActions(id, kuis, summary);
  const editable = EDITABLE_STATUSES.includes(kuis.status);

  const handlePublish = async () => {
    setPublishing(true);
    setPublishError("");
    try {
      const res = await fetch(`/api/quiz/${id}/publish`, { method: "POST" });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error);
      if (data.status === "waiting") {
        router.push(`/quiz/${id}/waiting-room`);
        return;
      }
      setKuis((prev) => (prev ? { ...prev, status: "published" } : prev));
      setPublishOpen(false);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Gagal mempublish kuis");
    } finally {
      setPublishing(false);
    }
  };

  const handleDownload = () => {
    if (!downloadHref) return;
    window.location.assign(downloadOption === "kunci" ? `${downloadHref}&jawaban=1` : downloadHref);
    setDownloadHref(null);
  };

  return (
    <div>
      <header>
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{kuis.judul}</h1>
          <QuizMenu
            id={id}
            judul={kuis.judul}
            status={kuis.status}
            onRenamed={(judul) => setKuis((prev) => (prev ? { ...prev, judul } : prev))}
          />
        </div>
        <p className="mt-2 text-base text-muted">{nextStepText(kuis)}</p>
        <QuizInfo kuis={kuis} />
      </header>

      {kuis.is_remedial && (
        <div className="mt-6">
          <RemedialRoster quizId={id} />
        </div>
      )}

      <div className="mt-10">
        <Tabs
          label="Bagian kuis"
          tabs={DETAIL_TABS}
          active={tab}
          onChange={setTab}
          actions={
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <ActionButtons
                actions={actions}
                onDownload={(href) => {
                  setDownloadOption("soal");
                  setDownloadHref(href);
                }}
              />
            </div>
          }
        >
          {tab === "soal" && (
            <>
              {!editable && <p className="mb-4 text-base text-muted">Soal tidak bisa diubah karena kuis sudah dibuka untuk siswa.</p>}
              <QuestionList
                quizId={id}
                soal={soal}
                editable={editable}
                onEditingChange={setEditing}
                onChange={(next) => {
                  setSoal(next);
                  setKuis((prev) => (prev ? { ...prev, total_soal: next.length } : prev));
                }}
              />
            </>
          )}
          {tab === "hasil" && <ResultPanel kuis={kuis} summary={summary} />}
        </Tabs>
      </div>

      {kuis.status === "draft" && soal.length > 0 && !editing && (
        <div className="fixed inset-x-4 bottom-20 z-20 flex justify-end lg:inset-x-auto lg:bottom-6 lg:right-8">
          <button
            type="button"
            onClick={() => {
              setPublishError("");
              setPublishOpen(true);
            }}
            className="btn-primary w-full sm:w-auto"
          >
            Publish Kuis
            <ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={downloadHref !== null}
        tone="primary"
        title="Unduh soal"
        description="Pilih isi file Word yang akan diunduh."
        confirmLabel="Unduh"
        onConfirm={handleDownload}
        onCancel={() => setDownloadHref(null)}
      >
        <fieldset className="mt-5 space-y-3">
          <legend className="sr-only">Isi file</legend>
          {DOWNLOAD_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-start gap-3 rounded-md border border-border p-4 has-checked:border-primary-strong has-checked:bg-primary-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="isi-unduhan"
                value={option.value}
                checked={downloadOption === option.value}
                onChange={() => setDownloadOption(option.value)}
                className="mt-1 h-4 w-4 accent-primary-strong"
              />
              <span>
                <span className="block text-base font-semibold text-foreground">{option.label}</span>
                <span className="block text-base text-muted">{option.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </ConfirmDialog>

      <ConfirmDialog
        open={publishOpen}
        tone="primary"
        title="Publish dan buka ruang tunggu?"
        description={`Kuis "${kuis.judul}" dengan ${soal.length} soal langsung masuk ruang tunggu, dan siswa bisa bergabung lewat kode QR. Waktu baru berjalan saat Anda menekan Mulai. Setelah ini soal tidak bisa diedit lagi.`}
        confirmLabel="Publish"
        loadingLabel="Membuka ruang tunggu..."
        loading={publishing}
        error={publishError}
        onConfirm={handlePublish}
        onCancel={() => setPublishOpen(false)}
      />
    </div>
  );
}
