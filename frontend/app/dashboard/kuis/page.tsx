"use client";

import { useState } from "react";
import Link from "next/link";
import { IconSearch } from "@/components/icons/SmartifyIcons";
import { QuizRow, QuizRowHeader } from "@/components/dashboard/QuizRow";
import { QuizListSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadError } from "@/components/ui/LoadError";
import { isRunningStatus, useQuizList, type QuizListItem } from "@/lib/dashboard/use-quiz-list";

type StatusTab = "semua" | "draft" | "published" | "berjalan" | "selesai";

const STATUS_TABS: { id: StatusTab; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "draft", label: "Draf" },
  { id: "published", label: "Siap dimulai" },
  { id: "berjalan", label: "Sedang berjalan" },
  { id: "selesai", label: "Selesai" },
];

function matchesTab(quiz: QuizListItem, tab: StatusTab) {
  if (tab === "semua") return true;
  if (tab === "berjalan") return isRunningStatus(quiz.status);
  return quiz.status === tab;
}

function MessagePanel({ title, description, action }: { title: string; description: string; action: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-base text-muted">{description}</p>
      <div className="mt-6">{action}</div>
    </div>
  );
}

export default function MyQuizzesPage() {
  const { state, retry } = useQuizList();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<StatusTab>("semua");

  if (state.status === "loading") return <QuizListSkeleton />;

  const quizzes = state.status === "ready" ? state.quizzes : [];
  const query = searchQuery.trim().toLowerCase();
  const inTab = quizzes.filter((quiz) => matchesTab(quiz, activeTab));
  const visible = inTab.filter((quiz) => quiz.judul.toLowerCase().includes(query));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Kuis saya</h1>
          <p className="mt-2 text-base text-muted">
            {quizzes.length > 0 ? `${quizzes.length} kuis tersimpan. Pilih kuis untuk melihat soal atau hasilnya.` : "Semua kuis yang dibuat guru ada di sini."}
          </p>
        </div>
        <Link href="/generate" className="btn-primary w-full sm:w-auto">
          Buat kuis baru
        </Link>
      </div>

      {state.status === "error" && (
        <div className="mt-6">
          <LoadError title="Daftar kuis belum bisa dimuat" message={state.message} onRetry={retry} />
        </div>
      )}

      {state.status === "ready" && quizzes.length === 0 && (
        <div className="mt-8">
          <MessagePanel
            title="Belum ada kuis"
            description="Unggah materi PDF, Smartify menyusun soalnya. Setelah itu kuis muncul di daftar ini."
            action={
              <Link href="/generate" className="btn-primary">
                Buat kuis pertama
              </Link>
            }
          />
        </div>
      )}

      {quizzes.length > 0 && (
        <section aria-label="Daftar kuis" className="mt-8">
          <div className="flex flex-col gap-5 lg:flex-row-reverse lg:items-end lg:justify-between lg:gap-6">
            <div className="relative w-full sm:max-w-sm lg:w-72 lg:shrink-0 lg:pb-1">
              <label htmlFor="quiz-search" className="sr-only">
                Cari judul kuis
              </label>
              <IconSearch
                className="pointer-events-none absolute bottom-3.5 left-3.5 h-5 w-5 text-muted"
                aria-hidden="true"
              />
              <input
                id="quiz-search"
                type="search"
                placeholder="Cari judul kuis"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="field-input pl-11 pr-3 lg:min-h-10"
              />
            </div>

            <div className="sm:hidden">
              <label htmlFor="status-filter" className="mb-2 block text-base font-semibold text-foreground">
                Tampilkan
              </label>
              <select
                id="status-filter"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as StatusTab)}
                className="field-input px-4"
              >
                {STATUS_TABS.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label} ({quizzes.filter((quiz) => matchesTab(quiz, tab.id)).length})
                  </option>
                ))}
              </select>
            </div>

            <div role="group" aria-label="Saring menurut status" className="hidden overflow-x-auto sm:flex">
              {STATUS_TABS.map((tab) => {
                const count = quizzes.filter((quiz) => matchesTab(quiz, tab.id)).length;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`focus-ring flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-base transition-colors ${
                      active
                        ? "border-primary-strong font-semibold text-foreground"
                        : "border-transparent font-medium text-muted hover:border-field-border hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                    <span className="tabular-nums text-muted">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            {visible.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <QuizRowHeader />
                <ul className="divide-y divide-border">
                  {visible.map((quiz) => (
                    <li key={quiz.public_id}>
                      <QuizRow quiz={quiz} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {visible.length === 0 && inTab.length > 0 && (
              <MessagePanel
                title="Tidak ada judul yang cocok"
                description={`Tidak ada kuis berjudul "${searchQuery.trim()}" di bagian ini.`}
                action={
                  <button type="button" onClick={() => setSearchQuery("")} className="btn-outline">
                    Hapus pencarian
                  </button>
                }
              />
            )}

            {inTab.length === 0 && (
              <MessagePanel
                title="Belum ada kuis dengan status ini"
                description="Kuis akan pindah ke sini otomatis saat statusnya berubah."
                action={
                  <button type="button" onClick={() => setActiveTab("semua")} className="btn-outline">
                    Lihat semua kuis
                  </button>
                }
              />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
