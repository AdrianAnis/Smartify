import Image from "next/image";
import type { ReactNode } from "react";
import { ExplanationPhone } from "./registry";
import { AnalysisPanel, QuestionsPanel, RemedialPanel, ScoresPanel } from "./teacher";

interface ShareCardProps {
  title: string;
  visual: ReactNode;
}

export const shareCards: Record<string, ShareCardProps> = {
  "og-beranda": { title: "Asisten kuis untuk guru Indonesia", visual: <ScoresPanel /> },
  "og-buat-soal": { title: "Dari PDF materi jadi soal", visual: <QuestionsPanel /> },
  "og-soal-remedial": { title: "Soal remedial dari materi yang lemah", visual: <RemedialPanel /> },
  "og-analisis-nilai": { title: "Nilai yang langsung bisa dibaca", visual: <AnalysisPanel /> },
  "og-penjelasan-siswa": { title: "Siswa tahu letak salahnya", visual: <ExplanationPhone className="mx-auto w-80" /> },
};

export function ShareCard({ title, visual }: ShareCardProps) {
  return (
    <div id="mockup" className="site-sky relative h-[630px] w-[1200px] overflow-hidden">
      <div className="absolute left-16 top-16 w-[520px]">
        <Image src="/logo_smartify.svg" alt="Smartify" width={190} height={44} className="h-auto w-48" />
        <h1 className="mt-16 text-[64px]">{title}</h1>
      </div>
      <div className="absolute right-16 top-24 w-[460px]">{visual}</div>
    </div>
  );
}
