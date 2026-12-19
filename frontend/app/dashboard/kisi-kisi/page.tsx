"use client";

import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { QuizPicker } from "@/components/quiz/QuizPicker";
import { canCreateKisi } from "@/lib/kisi-kisi/rules";
import { KISI_STEPS } from "@/lib/kisi-kisi/steps";

export default function KisiKisiPickPage() {
  return (
    <ProGate feature="kisiKisi">
      <FeatureHeader
        title="Kisi-kisi"
        description="Kisi-kisi disusun dari soal kuis yang belum dimulai. Pilih kuisnya dulu."
        steps={KISI_STEPS}
        current={0}
      />
      <div className="mt-8">
        <QuizPicker
          filter={(quiz) => quiz.total_soal > 0 && canCreateKisi(quiz.status)}
          hrefFor={(quiz) => `/dashboard/kisi-kisi/${quiz.public_id}`}
          emptyTitle="Belum ada kuis yang bisa dibuatkan kisi-kisi"
          emptyDescription="Kisi-kisi hanya bisa dibuat untuk kuis yang punya soal dan belum dimulai. Buat kuis dulu dari menu Buat kuis."
        />
      </div>
    </ProGate>
  );
}
