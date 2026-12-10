export type QuizStatus = "draft" | "published" | "waiting" | "ongoing" | "selesai";

export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Mudah",
  medium: "Sedang",
  hard: "Sulit",
};

export const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "text-emerald-600 bg-emerald-100",
  medium: "text-amber-600 bg-amber-100",
  hard: "text-red-600 bg-red-100",
};

export const QUIZ_TYPE_LABELS: Record<string, string> = {
  pilihan_ganda: "Pilihan Ganda",
  isian_singkat: "Isian Singkat",
  campuran: "Campuran",
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  pilihan_ganda: "Pilihan Ganda",
  isian_singkat: "Isian Singkat",
  uraian: "Uraian",
};

export const QUIZ_STATUS_STYLES: Record<QuizStatus, { label: string; className: string }> = {
  draft: { label: "Draf", className: "border-field-border text-muted" },
  published: { label: "Siap dimulai", className: "border-primary text-primary-strong" },
  waiting: { label: "Sedang berjalan", className: "border-amber-600 text-amber-800" },
  ongoing: { label: "Sedang berjalan", className: "border-amber-600 text-amber-800" },
  selesai: { label: "Selesai", className: "border-emerald-600 text-emerald-700" },
};

export type AnswerMode = "digital" | "kertas";

const ANSWER_MODES: AnswerMode[] = ["digital", "kertas"];

export const ANSWER_MODE_LABELS: Record<AnswerMode, string> = {
  digital: "Digital",
  kertas: "Kertas",
};

export function isAnswerMode(value: unknown): value is AnswerMode {
  return typeof value === "string" && (ANSWER_MODES as string[]).includes(value);
}

export function toAnswerMode(value: unknown): AnswerMode {
  return isAnswerMode(value) ? value : "digital";
}
