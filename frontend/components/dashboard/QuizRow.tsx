import Link from "next/link";
import { QuizStatusChip } from "@/components/quiz/QuizStatusChip";
import { ANSWER_MODE_LABELS } from "@/lib/quiz/labels";
import { formatQuizDate, type QuizListItem } from "@/lib/dashboard/use-quiz-list";

export const QUIZ_ROW_COLUMNS = "md:grid-cols-[minmax(0,1fr)_96px_168px_72px_124px]";

export function QuizRowHeader() {
  return (
    <div
      aria-hidden="true"
      className={`hidden gap-4 border-b border-border bg-soft px-5 py-3 text-base font-semibold text-muted md:grid ${QUIZ_ROW_COLUMNS}`}
    >
      <span>Judul</span>
      <span>Jenis</span>
      <span>Status</span>
      <span>Soal</span>
      <span className="text-right">Dibuat</span>
    </div>
  );
}

export function QuizRow({ quiz, href }: { quiz: QuizListItem; href?: string }) {
  return (
    <Link
      href={href ?? `/quiz/${quiz.public_id}`}
      className={`focus-ring group grid gap-2 px-5 py-4 transition-colors hover:bg-soft md:items-center md:gap-4 ${QUIZ_ROW_COLUMNS}`}
    >
      <span className="text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary-strong md:truncate md:text-base">
        {quiz.judul}
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-muted md:contents">
        <span>{ANSWER_MODE_LABELS[quiz.mode_jawaban]}</span>
        <span>
          <QuizStatusChip status={quiz.status} />
        </span>
        <span className="tabular-nums">{quiz.total_soal} soal</span>
        <span className="md:text-right">{formatQuizDate(quiz.created_at)}</span>
      </span>
    </Link>
  );
}
