import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const CURVES = [
  "M360-40C340 230 700 420 1480 360",
  "M390-40C380 210 760 370 1480 300",
  "M420-40C425 185 820 320 1480 240",
  "M-40 600C300 620 680 760 760 940",
  "M-40 670C260 690 560 800 640 940",
  "M-40 740C220 760 440 840 520 940",
];

const FLOW_SECONDS = 9;

export function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" className="h-full w-full">
        <g stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5">
          {CURVES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" strokeDasharray="70 930">
          {CURVES.map((d, index) => (
            <path
              key={d}
              d={d}
              pathLength="1000"
              className="animate-[line-flow_9s_linear_infinite] motion-reduce:hidden"
              style={{ animationDelay: `-${(index * FLOW_SECONDS) / CURVES.length}s` }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

export interface ShowcaseCopy {
  headline: [string, string];
  description: string;
}

const TEACHER_COPY: ShowcaseCopy = {
  headline: ["Soal tersusun otomatis.", "Kelas berjalan lebih cerdas."],
  description: "Buat kuis dari topik atau materi, jalankan langsung di kelas, lalu baca hasil belajar siswa tanpa menghitung manual.",
};

export const STUDENT_SHOWCASE_COPY: ShowcaseCopy = {
  headline: ["Siap mengerjakan?", "Tenang, fokus, jawab."],
  description: "Tunggu gurumu memulai, lalu jawab soalnya. Tidak perlu membuat akun.",
};

export function AuthShowcase({ copy = TEACHER_COPY }: { copy?: ShowcaseCopy }) {
  return (
    <div className="hidden w-full max-w-[560px] flex-col justify-between gap-16 text-white lg:flex">
      <Link href="/" className="focus-ring flex w-fit items-center gap-2 rounded-md text-base font-semibold">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Kembali
      </Link>
      <div>
        <Image src="/logo_smartify_white.svg" alt="Smartify" width={200} height={47} priority />
        <p className="mt-10 text-[34px] font-bold leading-[1.15] tracking-[-0.02em] xl:text-[40px]">
          {copy.headline[0]}
          <br />
          {copy.headline[1]}
        </p>
        <p className="mt-5 max-w-[480px] text-base leading-relaxed text-white/90">{copy.description}</p>
      </div>
    </div>
  );
}
