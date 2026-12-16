import Image from "next/image";
import type { ReactNode } from "react";
import { KKM, TOTAL_QUESTIONS, remedialStudents, sampleQuestion, toScore } from "./data";

const student = remedialStudents[0];
const RING_LENGTH = 2 * Math.PI * 86;

function StudentScreen({ aside, children }: { aside: string; children: ReactNode }) {
  return (
    <div className="h-[calc(var(--u)*720)] bg-white">
      <div className="flex items-center justify-between px-5 pb-3 pt-6">
        <Image src="/logo_smartify.svg" alt="" width={116} height={27} className="h-auto w-24" />
        <span className="text-sm font-bold tabular-nums">{aside}</span>
      </div>
      {children}
    </div>
  );
}

export function StudentQuestion() {
  return (
    <StudentScreen aside="24:10">
      <div className="h-1 bg-input">
        <div className="h-full bg-primary" style={{ width: `${(sampleQuestion.number / TOTAL_QUESTIONS) * 100}%` }} />
      </div>
      <div className="px-5 pt-5">
        <p className="text-sm font-bold text-primary-strong">
          Soal {sampleQuestion.number} dari {TOTAL_QUESTIONS}
        </p>
        <p className="mt-2 text-lg font-semibold leading-snug">{sampleQuestion.text}</p>
        <div className="mt-5 grid gap-2.5">
          {sampleQuestion.options.map((option, index) => {
            const active = index === sampleQuestion.correct;
            return (
              <p
                key={option}
                className={`flex items-center gap-3 rounded-md border px-3 py-3 text-sm font-medium ${
                  active ? "border-primary bg-primary-tint" : "border-border"
                }`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold ${
                    active ? "bg-primary text-white" : "bg-input text-muted"
                  }`}
                >
                  {String.fromCharCode(65 + index)}
                </span>
                {option}
              </p>
            );
          })}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 text-center text-sm font-semibold">
          <span className="rounded-md border border-border py-3">Sebelumnya</span>
          <span className="rounded-md bg-primary py-3 text-white">Selanjutnya</span>
        </div>
      </div>
    </StudentScreen>
  );
}

export function StudentScore() {
  const score = toScore(student.correct);
  return (
    <div className="flex h-[calc(var(--u)*720)] flex-col items-center bg-primary-deep px-5 pt-8 text-center text-white">
      <Image src="/logo_smartify_white.svg" alt="" width={116} height={27} className="h-auto w-28" />
      <p className="mt-8 text-sm text-blue-100">Hasil kuis</p>
      <p className="text-lg font-bold">Ekosistem</p>
      <div className="relative mt-5 h-52 w-52">
        <svg viewBox="0 0 200 200" fill="none" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r="86" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="14" />
          <circle
            cx="100"
            cy="100"
            r="86"
            stroke="#ffffff"
            strokeWidth="14"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - score / 100)}
          />
        </svg>
        <div className="absolute inset-0 grid place-content-center">
          <p className="text-6xl font-bold leading-none tabular-nums">{score}</p>
          <p className="mt-1 text-sm text-blue-100">KKM {KKM}</p>
        </div>
      </div>
      <p className="mt-6 text-xl font-bold leading-snug">Citra, kamu perlu remedial</p>
      <p className="mt-2 text-sm text-blue-100">Baca pembahasannya dulu, ya.</p>
      <div className="mt-8 w-full rounded-xl bg-white p-4 text-foreground">
        <p className="text-sm font-semibold">
          {student.correct} dari {TOTAL_QUESTIONS} soal benar
        </p>
        <p className="mt-3 rounded-md bg-primary py-3 text-sm font-semibold text-white">Lihat jawaban dan pembahasan</p>
      </div>
    </div>
  );
}

export function StudentExplanation() {
  return (
    <StudentScreen aside="Pembahasan">
      <div className="border-t border-border px-5 pt-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Soal {sampleQuestion.number}</p>
          <span className="rounded-md bg-danger-subtle px-2.5 py-0.5 text-xs font-semibold text-danger-text">Salah</span>
        </div>
        <p className="mt-2 text-base leading-snug">{sampleQuestion.text}</p>
        <div className="mt-4 grid gap-3 rounded-xl bg-soft p-4 text-sm">
          <div>
            <p className="text-muted">Jawabanmu</p>
            <p className="font-semibold text-danger-text">{sampleQuestion.options[0]}</p>
          </div>
          <div>
            <p className="text-muted">Kunci jawaban</p>
            <p className="font-semibold text-success-text">{sampleQuestion.options[sampleQuestion.correct]}</p>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-border p-4">
          <p className="text-sm font-bold">Penjelasan</p>
          <p className="mt-1.5 text-base leading-normal">{sampleQuestion.explanation}</p>
        </div>
        <p className="mt-4 text-xs text-muted">Materi: {sampleQuestion.topic}</p>
      </div>
    </StudentScreen>
  );
}
