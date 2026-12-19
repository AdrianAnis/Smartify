import { QUIZ_STATUS_STYLES, type QuizStatus } from "@/lib/quiz/labels";

export function QuizStatusChip({ status }: { status: QuizStatus }) {
  const style = QUIZ_STATUS_STYLES[status] ?? QUIZ_STATUS_STYLES.draft;

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-[4px] border bg-card px-2.5 py-0.5 text-base font-semibold leading-6 ${style.className}`}
    >
      {style.label}
    </span>
  );
}
