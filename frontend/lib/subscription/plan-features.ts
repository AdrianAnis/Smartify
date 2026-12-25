import { periodUnit, type PlanDefinition } from "./plans";

export interface PlanFeatureRow {
  label: string;
  included: boolean;
}

export function formatRupiah(value: number) {
  return `Rp ${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function quotaLabel(count: number | null, unit: string, period: string) {
  if (count === null) return `${unit}: sesuai kesepakatan`;
  if (count === 0) return `${unit} tidak tersedia`;
  return `${unit}: ${count} per ${period}`;
}

export function describePlanFeatures(plan: PlanDefinition): PlanFeatureRow[] {
  const period = periodUnit(plan);
  return [
    {
      label:
        plan.generatePerPeriod === null
          ? "Generate soal: sesuai kesepakatan"
          : `${plan.generatePerPeriod} generate soal per ${period}`,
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
    {
      label: plan.maxKelas === null ? "Kelas: sesuai kesepakatan" : `${plan.maxKelas} kelas aktif`,
      included: true,
    },
    { label: "Unggah materi kelas, memakai 1 kuota generate per materi", included: true },
    {
      label: quotaLabel(plan.penjelasanPerPeriod, "Penjelasan materi untuk siswa", period),
      included: plan.penjelasanPerPeriod !== 0,
    },
    { label: "Ekspor CSV, XLSX, dan DOCX", included: true },
  ];
}

export function formatPlanPrice(plan: PlanDefinition): string {
  if (plan.priceIdr === null) return "Custom";
  return formatRupiah(plan.priceIdr);
}
