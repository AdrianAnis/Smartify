import type { ReactNode } from "react";
import type { MotifKelas } from "@/lib/kelas/tema";

const TEKS = { fill: "currentColor", stroke: "none", fontFamily: "Georgia, serif" } as const;

const MOTIF: Record<MotifKelas, ReactNode> = {
  angka: (
    <>
      <text x="18" y="46" fontSize="34" {...TEKS}>π</text>
      <text x="70" y="88" fontSize="30" {...TEKS}>∑</text>
      <text x="120" y="40" fontSize="22" {...TEKS}>√x</text>
      <text x="150" y="96" fontSize="24" {...TEKS}>x²+y²</text>
      <text x="196" y="52" fontSize="28" {...TEKS}>÷</text>
      <path d="M8 104 L232 104 M120 8 L120 110" strokeDasharray="3 6" />
    </>
  ),
  atom: (
    <>
      <ellipse cx="150" cy="56" rx="70" ry="22" />
      <ellipse cx="150" cy="56" rx="70" ry="22" transform="rotate(60 150 56)" />
      <ellipse cx="150" cy="56" rx="70" ry="22" transform="rotate(-60 150 56)" />
      <circle cx="150" cy="56" r="7" fill="currentColor" />
      <circle cx="40" cy="30" r="4" fill="currentColor" />
      <circle cx="56" cy="92" r="3" fill="currentColor" />
    </>
  ),
  molekul: (
    <>
      <path d="M90 30 l22 -13 l22 13 v26 l-22 13 l-22 -13 z" />
      <path d="M134 56 l22 13 v26 M156 69 l22 -13 l22 13 v26 l-22 13 M134 30 l18 -18" />
      <path d="M90 56 l-24 12 M66 68 v24" />
      <circle cx="66" cy="94" r="4" fill="currentColor" />
      <circle cx="152" cy="12" r="4" fill="currentColor" />
      <circle cx="200" cy="108" r="4" fill="currentColor" />
    </>
  ),
  heliks: (
    <>
      <path d="M20 20 C60 20 60 92 100 92 S140 20 180 20 S220 92 240 92" />
      <path d="M20 92 C60 92 60 20 100 20 S140 92 180 92 S220 20 240 20" />
      <path d="M40 30 v52 M60 50 v12 M120 30 v52 M140 50 v12 M200 30 v52 M220 50 v12" />
    </>
  ),
  huruf: (
    <>
      <text x="40" y="90" fontSize="76" {...TEKS}>Aa</text>
      <text x="160" y="58" fontSize="56" {...TEKS}>“</text>
      <path d="M150 84 h70 M150 98 h52" />
    </>
  ),
  tiang: (
    <>
      <path d="M60 34 L150 6 L240 34 Z M60 40 h180 M60 104 h180" />
      <path d="M78 44 v56 M90 44 v56 M126 44 v56 M138 44 v56 M174 44 v56 M186 44 v56 M222 44 v56" />
    </>
  ),
  globe: (
    <>
      <circle cx="150" cy="56" r="50" />
      <ellipse cx="150" cy="56" rx="22" ry="50" />
      <path d="M100 56 h100 M108 30 h84 M108 82 h84 M150 6 v100" />
      <path d="M30 96 q20 -20 40 0" />
    </>
  ),
  grafik: (
    <>
      <path d="M60 104 v-30 h16 v30 M92 104 v-48 h16 v48 M124 104 v-38 h16 v38 M156 104 v-66 h16 v66 M188 104 v-82 h16 v82" />
      <path d="M50 70 L84 52 L116 60 L148 32 L196 12" />
      <circle cx="196" cy="12" r="4" fill="currentColor" />
    </>
  ),
  nada: (
    <>
      <path d="M20 30 h220 M20 44 h220 M20 58 h220 M20 72 h220 M20 86 h220" />
      <text x="70" y="80" fontSize="44" {...TEKS}>♪</text>
      <text x="150" y="70" fontSize="48" {...TEKS}>♫</text>
    </>
  ),
  lintasan: (
    <>
      <rect x="40" y="14" width="200" height="84" rx="42" />
      <rect x="58" y="30" width="164" height="52" rx="26" />
      <circle cx="40" cy="56" r="14" />
      <path d="M28 50 q12 6 24 0 M28 62 q12 -6 24 0" />
    </>
  ),
  kode: (
    <>
      <text x="40" y="76" fontSize="48" fontFamily="monospace" fill="currentColor" stroke="none">{"</>"}</text>
      <text x="170" y="96" fontSize="40" fontFamily="monospace" fill="currentColor" stroke="none">{"{}"}</text>
      <path d="M150 24 h70 M150 38 h44 M174 52 h46" />
    </>
  ),
  pola: (
    <>
      <path d="M60 56 L90 26 L120 56 L90 86 Z M120 56 L150 26 L180 56 L150 86 Z M180 56 L210 26 L240 56 L210 86 Z" />
      <path d="M90 -4 L120 26 L150 -4 M150 116 L180 86 L210 116 M30 26 L60 56 L30 86" />
    </>
  ),
};

export function KelasMotif({ motif, className = "" }: { motif: MotifKelas; className?: string }) {
  return (
    <svg
      viewBox="0 0 240 112"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {MOTIF[motif]}
    </svg>
  );
}
