"use client";

import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { QuizPicker } from "@/components/quiz/QuizPicker";
import { PAPER_STEPS } from "@/components/paper/types";

export default function PaperCheckPickPage() {
  return (
    <ProGate feature="paperCheck">
      <FeatureHeader
        title="Pemeriksaan kertas"
        description="Untuk kuis yang dikerjakan siswa di kertas. Pilih kuisnya, foto lembar jawaban, lalu tinjau nilainya."
        steps={["Pilih kuis", ...PAPER_STEPS]}
        current={0}
      />
      <div className="mt-8">
        <QuizPicker
          filter={(quiz) => quiz.mode_jawaban === "kertas" && quiz.total_soal > 0}
          hrefFor={(quiz) => `/dashboard/pemeriksaan-kertas/${quiz.public_id}`}
          emptyTitle="Belum ada kuis kertas"
          emptyDescription="Saat membuat kuis, pilih cara menjawab Kertas. Kuis itu akan muncul di sini untuk diperiksa."
        />
      </div>
    </ProGate>
  );
}
