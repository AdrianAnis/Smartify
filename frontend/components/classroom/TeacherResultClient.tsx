"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Download, Search, Users } from "lucide-react";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown } from "@/components/ui/Dropdown";
import { QuestionFigure } from "@/components/quiz/QuestionFigure";
import { ClassroomAnalysisTab } from "./ClassroomAnalysisTab";
import { PassBadge, TabSwitchBadge } from "./StudentBadges";

interface StudentResult {
  pesertaId: number;
  nama: string;
  status: string;
  tabViolations: number;
  joinedAt: string;
  submittedAt: string | null;
  score: number;
  statusKelulusan: string;
  benarCount: number;
}

interface TopicAnalysis {
  topik: string;
  totalQuestions: number;
  accuracy: number;
}

interface QuestionAnalysis {
  soalId: number;
  urutan: number;
  teksSoal: string;
  gambarUrl: string | null;
  tipeSoal: string;
  topik: string;
  accuracy: number;
  totalAnswered: number;
}

interface QuizMeta {
  kuis_id: number;
  judul: string;
  status: string;
  durasi_menit: number;
  kkm: number;
  total_soal: number;
  created_at: string;
}

interface StatsMeta {
  totalStudents: number;
  finishedStudents: number;
  avgScore: number;
  maxScore: number;
  minScore: number;
  lulusCount: number;
  remedialCount: number;
  passRate: number;
}

interface Props {
  kuisId: string;
  initialKuis: QuizMeta;
  initialStats: StatsMeta;
  initialStudents: StudentResult[];
  initialTopicAnalysis: TopicAnalysis[];
  initialQuestionAnalysis: QuestionAnalysis[];
}

type ResultTab = "siswa" | "soal" | "ai";
type StatusFilter = "all" | "lulus" | "remedial";

const TABS: { id: ResultTab; label: string }[] = [
  { id: "siswa", label: "Nilai siswa" },
  { id: "soal", label: "Analisis soal" },
  { id: "ai", label: "AI Insight" },
];

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "lulus", label: "Lulus" },
  { id: "remedial", label: "Remedial" },
];

function formatScore(value: number) {
  return Number.isInteger(value) ? value : Number(value.toFixed(1));
}

function formatWaktuWIB(raw: string | null | undefined): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "-";
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")}, ${get("hour")}:${get("minute")} WIB`;
}

function accuracyTone(accuracy: number, kkm: number) {
  if (accuracy >= kkm) return { bar: "bg-success", text: "text-success-text" };
  if (accuracy >= 50) return { bar: "bg-warning", text: "text-warning-text" };
  return { bar: "bg-danger", text: "text-danger-text" };
}

export function TeacherResultClient({
  kuisId,
  initialKuis,
  initialStats,
  initialStudents,
  initialTopicAnalysis,
  initialQuestionAnalysis,
}: Props) {
  const [activeTab, setActiveTab] = useState<ResultTab>("siswa");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusFilter>("all");

  const rankById = useMemo(
    () => new Map(initialStudents.map((s, index) => [s.pesertaId, index + 1])),
    [initialStudents],
  );

  const filteredStudents = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return initialStudents.filter((s) => {
      const matchQuery = s.nama.toLowerCase().includes(query);
      const matchStatus = filterStatus === "all" || s.statusKelulusan.toLowerCase() === filterStatus;
      return matchQuery && matchStatus;
    });
  }, [initialStudents, searchQuery, filterStatus]);

  const statItems = [
    { label: "Rata-rata nilai", value: String(formatScore(initialStats.avgScore)), hint: `KKM ${initialKuis.kkm}` },
    {
      label: "Tingkat kelulusan",
      value: `${initialStats.passRate}%`,
      hint: `${initialStats.lulusCount} lulus, ${initialStats.remedialCount} remedial`,
    },
    {
      label: "Nilai tertinggi",
      value: String(formatScore(initialStats.maxScore)),
      hint: `terendah ${formatScore(initialStats.minScore)}`,
    },
    {
      label: "Selesai mengerjakan",
      value: String(initialStats.finishedStudents),
      hint: `dari ${initialStats.totalStudents} siswa`,
    },
  ];

  const tabs = TABS.map((tab) =>
    tab.id === "siswa" ? { ...tab, label: `${tab.label} (${initialStudents.length})` } : tab,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="line-clamp-3 text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{initialKuis.judul}</h1>
        <p className="mt-2 text-base text-muted">
          Laporan hasil. {initialKuis.total_soal} soal, {initialKuis.durasi_menit} menit, KKM {initialKuis.kkm}.
        </p>
      </div>

      <dl className="brand-sheets grid grid-cols-2 gap-x-6 gap-y-5 rounded-xl border border-border p-5 sm:p-6 lg:grid-cols-4">
        {statItems.map((item) => (
          <div key={item.label}>
            <dt className="text-base text-muted">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{item.value}</dd>
            <dd className="mt-1 text-sm text-muted">{item.hint}</dd>
          </div>
        ))}
      </dl>

      <Tabs
        label="Bagian laporan"
        tabs={tabs}
        active={activeTab}
        onChange={setActiveTab}
        actions={
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              {initialKuis.status === "selesai" && initialStats.remedialCount > 0 && (
                <Link href={`/dashboard/remedial/${kuisId}`} className="btn-outline w-full sm:w-auto">
                  Buat remedial
                </Link>
              )}
              <a
                href={`/api/quiz/${kuisId}/export?format=xlsx`}
                download
                className="btn-primary w-full sm:w-auto"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                Unduh nilai
              </a>
          </div>
        }
      >
        {activeTab === "siswa" && (
          <div className="rounded-xl bg-card border border-border">
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama siswa"
                  aria-label="Cari nama siswa"
                  className="field-input pl-11"
                />
              </div>
              <Dropdown label="Filter status" options={FILTERS} value={filterStatus} onChange={setFilterStatus} />
            </div>

            {filteredStudents.length === 0 ? (
              <div className="flex flex-col items-center justify-center border-t border-border py-16 text-center">
                <Users className="h-10 w-10 text-muted" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  {initialStudents.length === 0 ? "Belum ada peserta" : "Tidak ada siswa yang sesuai"}
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-border border-t border-border md:hidden">
                  {filteredStudents.map((s) => (
                    <li key={s.pesertaId} className="flex gap-3 px-4 py-4">
                      <span className="w-6 shrink-0 text-base tabular-nums text-muted">{rankById.get(s.pesertaId)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 text-base font-semibold text-foreground">{s.nama}</p>
                          <span className="shrink-0 text-lg font-bold leading-6 tabular-nums text-foreground">{formatScore(s.score)}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-base text-muted">
                          <PassBadge passed={s.statusKelulusan === "lulus"} />
                          <span className="tabular-nums">
                            {s.benarCount} dari {initialKuis.total_soal} benar
                          </span>
                          {s.tabViolations > 0 && <TabSwitchBadge count={s.tabViolations} label="Pindah tab" />}
                        </div>
                        <p className="mt-2 text-sm text-muted">
                          {s.submittedAt ? `Selesai ${formatWaktuWIB(s.submittedAt)}` : "Belum mengumpulkan"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto rounded-b-xl border-t border-border md:block">
                  <table className="w-full text-left text-base">
                    <thead className="border-b border-border bg-soft text-base font-semibold text-muted">
                      <tr>
                        <th className="px-6 py-3">Peringkat</th>
                        <th className="px-6 py-3">Nama siswa</th>
                        <th className="px-6 py-3">Nilai</th>
                        <th className="px-6 py-3">Benar</th>
                        <th className="px-6 py-3">Pindah tab</th>
                        <th className="px-6 py-3 text-right">Selesai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredStudents.map((s) => {
                        const rank = rankById.get(s.pesertaId) ?? 0;
                        return (
                          <tr key={s.pesertaId} className="transition-colors hover:bg-soft">
                            <td className="px-6 py-4">
                              {rank === 1 ? (
                                <span className="tabular-nums text-muted">
                                  1
                                </span>
                              ) : (
                                <span className="tabular-nums text-muted">{rank}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-medium text-foreground">{s.nama}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <span className="w-10 text-base font-bold tabular-nums text-foreground">
                                  {formatScore(s.score)}
                                </span>
                                <PassBadge passed={s.statusKelulusan === "lulus"} />
                              </div>
                            </td>
                            <td className="px-6 py-4 tabular-nums text-muted">
                              {s.benarCount}/{initialKuis.total_soal}
                            </td>
                            <td className="px-6 py-4">
                              {s.tabViolations > 0 ? (
                                <TabSwitchBadge count={s.tabViolations} />
                              ) : (
                                <span className="text-muted">-</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-right text-muted">
                              {formatWaktuWIB(s.submittedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "soal" && (
          <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            <section className="self-start rounded-xl bg-card p-6 border border-border">
              <h2 className="text-base font-semibold text-foreground">Penguasaan per topik</h2>
              <p className="mt-1 text-sm text-muted">Persentase jawaban benar di setiap topik.</p>
              <ul className="mt-6 space-y-5">
                {initialTopicAnalysis.map((t) => {
                  const tone = accuracyTone(t.accuracy, initialKuis.kkm);
                  return (
                    <li key={t.topik}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-foreground">{t.topik}</span>
                        <span className={`font-semibold tabular-nums ${tone.text}`}>{t.accuracy}%</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-input">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                          style={{ width: `${t.accuracy}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-sm text-muted">{t.totalQuestions} soal</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="overflow-hidden rounded-xl bg-card border border-border">
              <div className="px-6 py-5">
                <h2 className="text-base font-semibold text-foreground">Per butir soal</h2>
                <p className="mt-1 text-sm text-muted">Persentase siswa yang menjawab benar.</p>
              </div>
              <ul className="divide-y divide-border border-t border-border">
                {initialQuestionAnalysis.map((q) => {
                  const tone = accuracyTone(q.accuracy, initialKuis.kkm);
                  return (
                    <li key={q.soalId} className="flex items-start gap-4 px-6 py-4">
                      <span className="mt-0.5 w-8 shrink-0 text-sm font-semibold tabular-nums text-muted">
                        {q.urutan}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm leading-relaxed text-foreground">{q.teksSoal}</p>
                        <QuestionFigure src={q.gambarUrl} className="mt-2" />
                        <p className="mt-1 text-sm text-muted">{q.topik}</p>
                      </div>
                      <span className={`shrink-0 text-sm font-semibold tabular-nums ${tone.text}`}>
                        {q.accuracy}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}

        {activeTab === "ai" && <ClassroomAnalysisTab kuisId={kuisId} />}
      </Tabs>
    </div>
  );
}
