import type { QuizStatus } from "@/lib/quiz/labels";

const CREATABLE_STATUSES: readonly QuizStatus[] = ["draft", "published", "waiting"];

export const KISI_STARTED_MESSAGE =
  "Kuis ini sudah dimulai, jadi kisi-kisi baru tidak bisa dibuat. Kisi-kisi hanya bisa dibuat sebelum kuis dimulai.";

export function canCreateKisi(status: QuizStatus) {
  return CREATABLE_STATUSES.includes(status);
}
