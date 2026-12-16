import Image from "next/image";
import type { ReactNode } from "react";
import { IconPaper } from "@/components/icons/SmartifyIcons";
import { CheckMark } from "@/components/marketing/icons";
import { NAV_GROUPS } from "@/lib/dashboard/nav-items";
import {
  KKM,
  QUIZ_TITLE,
  REMEDIAL_COUNT,
  TOTAL_QUESTIONS,
  TOTAL_STUDENTS,
  hardestTopic,
  isPassed,
  remedialStudents,
  sampleQuestion,
  studentScores,
  toScore,
  topicScores,
} from "./data";
import { PanelFrame } from "./frames";

interface PanelProps {
  className?: string;
}

function FakeButton({ children, outline = false }: { children: ReactNode; outline?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border border-primary px-4 py-2.5 text-sm font-semibold ${
        outline ? "text-primary-strong" : "bg-primary text-white"
      }`}
    >
      {children}
    </span>
  );
}

function StatusChip({ passed }: { passed: boolean }) {
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
        passed ? "bg-success-subtle text-success-text" : "bg-danger-subtle text-danger-text"
      }`}
    >
      {passed ? "Lulus" : "Remedial"}
    </span>
  );
}

function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[calc(var(--u)*592)] bg-white">
      <div className="w-52 shrink-0 border-r border-border px-3 py-6">
        <Image src="/logo_smartify.svg" alt="" width={116} height={27} className="mb-6 ml-3 h-auto w-28" />
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">{group.label}</p>
            {group.items.map((item) => (
              <p
                key={item.href}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm ${
                  item.href === "/dashboard/kuis" ? "bg-primary font-semibold text-white" : "font-medium"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </p>
            ))}
          </div>
        ))}
      </div>
      <div className="min-w-0 flex-1 px-8 py-7">{children}</div>
    </div>
  );
}

function TopicColumns() {
  return (
    <div className="flex h-64 gap-4">
      {topicScores.map((item) => {
        const low = item === hardestTopic;
        return (
          <div key={item.topic} className="flex min-w-0 flex-1 flex-col text-center">
            <div className="flex flex-1 items-end">
              <div
                className={`w-full rounded-t-md pt-1.5 text-sm font-bold ${low ? "bg-primary text-white" : "bg-[var(--sky)]"}`}
                style={{ height: `${item.accuracy}%` }}
              >
                {item.accuracy}%
              </div>
            </div>
            <span className="pt-2 h-10 text-xs leading-tight text-muted">{item.short}</span>
          </div>
        );
      })}
    </div>
  );
}

export function TeacherResults() {
  const stats = [
    { label: "Rata-rata kelas", value: "74", hint: `KKM ${KKM}` },
    { label: "Sudah lulus", value: String(TOTAL_STUDENTS - REMEDIAL_COUNT), hint: `dari ${TOTAL_STUDENTS} siswa` },
    { label: "Perlu remedial", value: String(REMEDIAL_COUNT), hint: `paling sulit: ${hardestTopic.topic.toLowerCase()}` },
  ];
  return (
    <AppShell>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-2xl font-bold tracking-tight">{QUIZ_TITLE}</p>
          <p className="mt-0.5 text-sm text-muted">Hasil kuis, {TOTAL_QUESTIONS} soal, 40 menit (contoh data)</p>
        </div>
        <div className="flex gap-2.5">
          <FakeButton outline>Buat remedial</FakeButton>
          <FakeButton>Unduh nilai</FakeButton>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-4">
        {stats.map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-soft px-5 py-4">
            <p className="text-sm text-muted">{item.label}</p>
            <p className="mt-0.5 text-3xl font-bold tabular-nums">{item.value}</p>
            <p className="text-xs text-muted">{item.hint}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-[1.15fr_1fr] gap-4">
        <div className="rounded-xl border border-border px-5 py-4">
          <p className="mb-4 text-base font-semibold">Jawaban benar per materi</p>
          <TopicColumns />
        </div>
        <div className="rounded-xl border border-border">
          <p className="px-5 py-4 text-base font-semibold">Nilai siswa</p>
          {studentScores.slice(0, 5).map((student) => (
            <div key={student.name} className="flex items-center border-t border-border px-5 py-3 text-sm">
              <span className="flex-1 font-medium">{student.name}</span>
              <span className="w-10 font-bold tabular-nums">{toScore(student.correct)}</span>
              <span className="w-20 text-right">
                <StatusChip passed={isPassed(student.correct)} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

export function UploadPanel({ className }: PanelProps) {
  const rows = [
    ["Pilihan ganda", "12 soal"],
    ["Isian singkat", "8 soal"],
    ["Tingkat kesulitan", "Sedang"],
    ["KKM (nilai lulus)", String(KKM)],
  ];
  return (
    <PanelFrame label="guru mengunggah materi PDF dan mengatur jumlah soal" title="Buat kuis" className={className}>
      <div className="p-4 @sm:p-5">
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-primary bg-primary-tint p-4">
          <IconPaper className="h-7 w-7 shrink-0 text-primary-strong" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Ekosistem_Kelas7.pdf</p>
            <p className="text-xs text-muted">2,4 MB, siap dipakai</p>
          </div>
          <CheckMark className="h-5 w-5 shrink-0 text-primary-strong" />
        </div>
        <div className="mt-2 divide-y divide-border text-sm">
          {rows.map(([label, value]) => (
            <p key={label} className="flex justify-between gap-3 py-2.5">
              <span className="text-muted">{label}</span>
              <span className="font-semibold">{value}</span>
            </p>
          ))}
        </div>
        <div className="mt-2 grid">
          <FakeButton>Buat soal</FakeButton>
        </div>
      </div>
    </PanelFrame>
  );
}

export function QuestionsPanel({ className }: PanelProps) {
  return (
    <PanelFrame
      label="soal pilihan ganda dengan kunci jawaban dan penjelasan yang bisa diedit guru"
      title="Periksa soal"
      className={className}
    >
      <div className="p-4 @sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-base font-bold">Soal {sampleQuestion.number}</p>
          <div className="flex gap-2 text-xs font-medium">
            <span className="rounded-md bg-primary-tint px-2.5 py-1 text-primary-strong">{sampleQuestion.topic}</span>
            <span className="rounded-md border border-slate-300 px-2.5 py-1">Edit</span>
            <span className="rounded-md border border-slate-300 px-2.5 py-1">Hapus</span>
          </div>
        </div>
        <p className="mt-3 text-base">{sampleQuestion.text}</p>
        <div className="mt-4 grid gap-2 text-sm">
          {sampleQuestion.options.map((option, index) => {
            const correct = index === sampleQuestion.correct;
            return (
              <p
                key={option}
                className={`flex items-center gap-3 rounded-md border px-3 py-2.5 ${
                  correct ? "border-emerald-300 bg-emerald-50 font-semibold" : "border-border"
                }`}
              >
                <span className={`w-4 font-bold ${correct ? "text-emerald-700" : "text-muted"}`}>
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="flex-1">{option}</span>
                {correct && <span className="text-xs text-emerald-700">Kunci</span>}
              </p>
            );
          })}
        </div>
        <p className="mt-4 rounded-md bg-soft px-4 py-3 text-sm text-muted">
          <span className="font-semibold text-foreground">Penjelasan. </span>
          {sampleQuestion.explanation}
        </p>
      </div>
    </PanelFrame>
  );
}

export function RemedialPanel({ className }: PanelProps) {
  return (
    <PanelFrame
      label="daftar siswa di bawah KKM beserta materi yang sering salah"
      title="Siapa yang ikut remedial?"
      className={className}
    >
      <div className="p-4 @sm:p-5">
        <p className="rounded-md bg-primary-tint px-4 py-3 text-sm">
          Paling banyak salah: <span className="font-semibold">{hardestTopic.topic.toLowerCase()}</span>
        </p>
        <div className="mt-1 divide-y divide-border">
          {remedialStudents.map((student) => (
            <div key={student.name} className="flex items-center gap-3 py-3">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[calc(var(--u)*5)] bg-primary text-white">
                <CheckMark className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{student.name}</p>
                <p className="truncate text-xs text-muted">Sering salah: {student.weak}</p>
              </div>
              <span className="text-sm font-bold tabular-nums text-danger-text">{toScore(student.correct)}</span>
            </div>
          ))}
        </div>
        <p className="border-t border-border py-3 text-xs text-muted">
          dan {REMEDIAL_COUNT - remedialStudents.length} siswa lain di bawah KKM {KKM}
        </p>
        <div className="grid">
          <FakeButton>Buat soal remedial</FakeButton>
        </div>
      </div>
    </PanelFrame>
  );
}

export function AnalysisPanel({ className }: PanelProps) {
  return (
    <PanelFrame
      label={`persentase jawaban benar tiap materi, paling rendah ${hardestTopic.topic.toLowerCase()} ${hardestTopic.accuracy}%`}
      title="Jawaban benar per materi"
      className={className}
    >
      <div className="space-y-4 p-4 @sm:p-6">
        {topicScores.map((item) => {
          const low = item === hardestTopic;
          return (
            <div key={item.topic}>
              <p className="flex justify-between gap-3 text-sm">
                <span className={low ? "font-bold" : "font-medium"}>{item.topic}</span>
                <span className={`font-bold tabular-nums ${low ? "text-danger-text" : ""}`}>{item.accuracy}%</span>
              </p>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-input">
                <div
                  className={`h-full rounded-full ${low ? "bg-danger-strong" : "bg-primary"}`}
                  style={{ width: `${item.accuracy}%` }}
                />
              </div>
            </div>
          );
        })}
        <p className="rounded-md bg-danger-subtle px-4 py-3 text-sm">
          <span className="font-semibold">Materi paling sulit: {hardestTopic.topic.toLowerCase()}.</span> Hanya{" "}
          {hardestTopic.accuracy}% jawaban benar.
        </p>
      </div>
    </PanelFrame>
  );
}

export function ScoresPanel({ className }: PanelProps) {
  return (
    <PanelFrame
      label="tabel nilai siswa dengan status lulus atau remedial"
      title="Nilai siswa"
      aside={`KKM ${KKM}, contoh data`}
      className={className}
    >
      <div className="text-sm">
        <p className="flex bg-soft px-4 py-2.5 font-semibold text-muted @sm:px-6">
          <span className="flex-1">Nama</span>
          <span className="w-14">Benar</span>
          <span className="w-12">Nilai</span>
          <span className="w-20 text-right">Status</span>
        </p>
        {studentScores.map((student) => (
          <p key={student.name} className="flex items-center border-t border-border px-4 py-3 @sm:px-6">
            <span className="flex-1 font-medium">{student.name}</span>
            <span className="w-14 tabular-nums text-muted">
              {student.correct}/{TOTAL_QUESTIONS}
            </span>
            <span className="w-12 font-bold tabular-nums">{toScore(student.correct)}</span>
            <span className="w-20 text-right">
              <StatusChip passed={isPassed(student.correct)} />
            </span>
          </p>
        ))}
      </div>
    </PanelFrame>
  );
}
