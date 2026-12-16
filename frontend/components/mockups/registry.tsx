import type { ReactNode } from "react";
import { LaptopFrame, PhoneFrame } from "./frames";
import { StudentExplanation, StudentQuestion, StudentScore } from "./student";
import { AnalysisPanel, QuestionsPanel, RemedialPanel, ScoresPanel, TeacherResults, UploadPanel } from "./teacher";

interface DeviceProps {
  className?: string;
}

export function TeacherLaptop({ className }: DeviceProps) {
  return (
    <LaptopFrame label="ringkasan nilai kelas untuk guru" className={className}>
      <TeacherResults />
    </LaptopFrame>
  );
}

export function TeacherOverview() {
  return (
    <>
      <TeacherLaptop className="hidden md:block" />
      <ScoresPanel className="md:hidden" />
    </>
  );
}

export function QuestionPhone({ className }: DeviceProps) {
  return (
    <PhoneFrame label="siswa mengerjakan soal nomor 7 dari 20" className={className}>
      <StudentQuestion />
    </PhoneFrame>
  );
}

export function ScorePhone({ className }: DeviceProps) {
  return (
    <PhoneFrame label="siswa melihat nilainya" className={className}>
      <StudentScore />
    </PhoneFrame>
  );
}

export function ExplanationPhone({ className }: DeviceProps) {
  return (
    <PhoneFrame label="siswa membaca penjelasan jawaban" className={className}>
      <StudentExplanation />
    </PhoneFrame>
  );
}

interface MockupEntry {
  width: "laptop" | "panel" | "phone";
  node: ReactNode;
}

export const mockups: Record<string, MockupEntry> = {
  "ringkasan-nilai": { width: "laptop", node: <TeacherLaptop /> },
  "soal-siswa": { width: "phone", node: <QuestionPhone /> },
  "hasil-siswa": { width: "phone", node: <ScorePhone /> },
  "penjelasan-siswa": { width: "phone", node: <ExplanationPhone /> },
  "unggah-materi": { width: "panel", node: <UploadPanel /> },
  "periksa-soal": { width: "panel", node: <QuestionsPanel /> },
  remedial: { width: "panel", node: <RemedialPanel /> },
  "analisis-nilai": { width: "panel", node: <AnalysisPanel /> },
  "tabel-nilai": { width: "panel", node: <ScoresPanel /> },
};
