"use client";

import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { QuizPicker } from "@/components/quiz/QuizPicker";
import { REMEDIAL_STEPS } from "@/lib/remedial/steps";

export default function RemedialPickPage() {
  return (
    <ProGate feature="remedial">
      <FeatureHeader
        title="Remedial"
        description="Remedial dibuat dari kuis yang sudah selesai. Sistem menyarankan siswa dan topik dari nilai kelas, guru yang memutuskan."
        steps={REMEDIAL_STEPS}
        current={0}
      />
      <div className="mt-8">
        <QuizPicker
          filter={(quiz) => quiz.status === "selesai" && quiz.mode_jawaban === "digital"}
          hrefFor={(quiz) => `/dashboard/remedial/${quiz.public_id}`}
          emptyTitle="Belum ada kuis yang selesai"
          emptyDescription="Remedial butuh nilai siswa. Jalankan kuis digital di kelas sampai selesai, lalu kembali ke sini."
        />
      </div>
    </ProGate>
  );
}
