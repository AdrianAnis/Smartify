"use client";

import { useState } from "react";
import Link from "next/link";
import { QuizRow, QuizRowHeader } from "@/components/dashboard/QuizRow";
import { QuizListSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadError } from "@/components/ui/LoadError";
import { useQuizList, type QuizListItem } from "@/lib/dashboard/use-quiz-list";

interface QuizPickerProps {
  filter: (quiz: QuizListItem) => boolean;
  hrefFor: (quiz: QuizListItem) => string;
  emptyTitle: string;
  emptyDescription: string;
}

export function QuizPicker({ filter, hrefFor, emptyTitle, emptyDescription }: QuizPickerProps) {
  const { state, retry } = useQuizList();
  const [query, setQuery] = useState("");

  if (state.status === "loading") return <QuizListSkeleton />;
  if (state.status === "error") return <LoadError title="Daftar kuis belum bisa dimuat" message={state.message} onRetry={retry} />;

  const eligible = state.quizzes.filter(filter);
  if (eligible.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card px-6 py-12 text-center">
        <h2 className="text-lg font-semibold text-foreground">{emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-muted">{emptyDescription}</p>
        <Link href="/dashboard/kuis" className="btn-outline mt-6">
          Buka Kuis saya
        </Link>
      </div>
    );
  }

  const term = query.trim().toLowerCase();
  const visible = eligible.filter((quiz) => quiz.judul.toLowerCase().includes(term));

  return (
    <div>
      <label htmlFor="quiz-picker-search" className="mb-2 block text-base font-semibold text-foreground">
        Cari kuis
      </label>
      <input
        id="quiz-picker-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Ketik judul kuis"
        className="field-input px-4 sm:max-w-md"
      />
      <div className="mt-4 overflow-hidden rounded-md border border-border bg-card">
        <QuizRowHeader />
        {visible.length === 0 ? (
          <p className="px-5 py-6 text-base text-muted">Tidak ada kuis dengan judul &ldquo;{query.trim()}&rdquo;.</p>
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((quiz) => (
              <li key={quiz.public_id}>
                <QuizRow quiz={quiz} href={hrefFor(quiz)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
