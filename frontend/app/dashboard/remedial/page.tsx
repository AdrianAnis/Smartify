"use client";

import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { RemedialQuizPicker } from "@/components/remedial/RemedialQuizPicker";
import { REMEDIAL_STEPS } from "@/lib/remedial/steps";

export default function RemedialPickPage() {
  return (
    <ProGate feature="remedial">
      <FeatureHeader
        title="Remedial"
        description="Remedial dibuat dari kuis digital yang sudah selesai. KKM adalah nilai minimal agar siswa dianggap lulus. Sistem menyarankan siswa yang nilainya di bawah KKM, guru yang memutuskan siapa yang ikut."
        steps={REMEDIAL_STEPS}
        current={0}
      />
      <div className="mt-8">
        <RemedialQuizPicker />
      </div>
    </ProGate>
  );
}
