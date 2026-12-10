import type { PlanDefinition } from "./plans";

export interface PlanFeatureRow {
  label: string;
  included: boolean;
}

function quotaLabel(count: number | null, unit: string) {
  if (count === null) return `${unit}: sesuai kesepakatan`;
  if (count === 0) return `${unit} tidak tersedia`;
  return `${unit}: ${count} per 30 hari`;
}

export function describePlanFeatures(plan: PlanDefinition): PlanFeatureRow[] {
  return [
    {
      label:
        plan.generatePerPeriod === null
          ? "Generate soal: sesuai kesepakatan"
          : `${plan.generatePerPeriod} generate soal per 30 hari`,
      included: true,
    },
    {
      label:
        plan.maxQuestionsPerGenerate === null
          ? "Nomor soal per generate: sesuai kesepakatan"
          : `Maksimal ${plan.maxQuestionsPerGenerate} nomor soal per generate`,
      included: true,
    },
    { label: "Soal pilihan ganda dan isian singkat", included: true },
    { label: "Soal campuran", included: plan.mixedQuestionTypes },
    { label: "Tingkat kesulitan Sulit", included: plan.hardDifficulty },
    { label: "Generate soal remedial", included: plan.remedial },
    { label: "Generate kisi-kisi", included: plan.kisiKisi },
    { label: "AI Insight analisis kelas", included: true },
    { label: "Ekspor CSV, XLSX, dan DOCX", included: true },
    {
      label: quotaLabel(plan.chatbotMessagesPerPeriod, "AI Chatbot"),
      included: plan.chatbotMessagesPerPeriod !== 0,
    },
    {
      label: quotaLabel(plan.paperChecksPerPeriod, "Pemeriksa kertas"),
      included: plan.paperChecksPerPeriod !== 0,
    },
  ];
}

export function formatPlanPrice(plan: PlanDefinition): string {
  if (plan.priceIdr === null) return "Custom";
  return `Rp ${plan.priceIdr.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
