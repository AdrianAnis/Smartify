"use client";

import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { QuizPicker } from "@/components/quiz/QuizPicker";
import { KISI_STEPS } from "@/lib/kisi-kisi/steps";

export default function KisiKisiPickPage() {
  return (
    <ProGate feature="kisiKisi">
      <FeatureHeader
        title="Kisi-kisi"
        description="Kisi-kisi disusun dari soal kuis yang sudah ada. Pilih kuisnya dulu."
        steps={KISI_STEPS}
        current={0}
      />
      <div className="mt-8">
        <QuizPicker
          filter={(quiz) => quiz.total_soal > 0}
          hrefFor={(quiz) => `/dashboard/kisi-kisi/${quiz.public_id}`}
          emptyTitle="Belum ada kuis dengan soal"
          emptyDescription="Buat kuis dulu dari menu Buat kuis. Setelah soalnya jadi, kisi-kisi bisa dibuat di sini."
        />
      </div>
    </ProGate>
  );
}
