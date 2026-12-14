const OPTIONS = [
  { y: 130, width: 150, correct: false },
  { y: 172, width: 188, correct: true },
  { y: 214, width: 124, correct: false },
  { y: 256, width: 166, correct: false },
];

const SPARKLES = [
  { x: 52, y: 96, size: 1 },
  { x: 496, y: 196, size: 0.8 },
  { x: 92, y: 330, size: 0.6 },
  { x: 428, y: 356, size: 1 },
];

function QuizIllustration() {
  return (
    <svg viewBox="0 0 540 390" fill="none" aria-hidden="true" className="mt-10 w-full max-w-[520px]">
      <ellipse cx="268" cy="228" rx="250" ry="92" transform="rotate(-8 268 228)" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />

      <rect x="112" y="34" width="292" height="312" rx="20" fill="#ffffff" />
      <rect x="140" y="64" width="72" height="10" rx="5" fill="var(--primary-light)" />
      <rect x="140" y="88" width="232" height="14" rx="7" fill="var(--foreground)" fillOpacity="0.85" />
      {OPTIONS.map((option) => (
        <g key={option.y}>
          <rect
            x="140"
            y={option.y}
            width="236"
            height="32"
            rx="9"
            fill={option.correct ? "#fef3c7" : "var(--input)"}
            stroke={option.correct ? "var(--secondary)" : "none"}
            strokeWidth="2"
          />
          <circle cx="158" cy={option.y + 16} r="7" fill={option.correct ? "var(--secondary)" : "#ffffff"} />
          <rect x="176" y={option.y + 12} width={option.width} height="8" rx="4" fill="var(--foreground)" fillOpacity="0.22" />
        </g>
      ))}

      <g transform="rotate(8 446 116)">
        <rect x="392" y="60" width="108" height="112" rx="18" fill="var(--primary-light)" />
        <circle cx="446" cy="108" r="28" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="10" />
        <path d="M446 80a28 28 0 1 1-24.2 42" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
        <rect x="418" y="148" width="56" height="8" rx="4" fill="#ffffff" />
      </g>

      <g transform="rotate(-9 78 250)">
        <rect x="30" y="206" width="96" height="88" rx="18" fill="var(--secondary)" />
        <path d="M58 250l14 14 28-30" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {SPARKLES.map((sparkle) => (
        <path
          key={sparkle.x}
          transform={`translate(${sparkle.x} ${sparkle.y}) scale(${sparkle.size})`}
          d="M0-12C1.8-3.6 3.6-1.8 12 0 3.6 1.8 1.8 3.6 0 12-1.8 3.6-3.6 1.8-12 0-3.6-1.8-1.8-3.6 0-12Z"
          fill="#ffffff"
        />
      ))}
    </svg>
  );
}

export function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" className="h-full w-full">
        <defs>
          <radialGradient id="auth-glow">
            <stop offset="0%" stopColor="var(--secondary)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5">
          <path d="M360-40C340 230 700 420 1480 360" />
          <path d="M390-40C380 210 760 370 1480 300" />
          <path d="M420-40C425 185 820 320 1480 240" />
        </g>
        <circle cx="70" cy="330" r="70" fill="url(#auth-glow)" />
        <circle cx="1360" cy="640" r="90" fill="url(#auth-glow)" />
        <circle cx="620" cy="860" r="120" fill="url(#auth-glow)" />
      </svg>
    </div>
  );
}

export function AuthShowcase() {
  return (
    <div className="hidden w-full max-w-[560px] text-white lg:block">
      <p className="text-[34px] font-bold leading-[1.15] tracking-[-0.02em] xl:text-[40px]">
        Soal tersusun otomatis.
        <br />
        <span className="text-secondary">Kelas berjalan lebih cerdas.</span>
      </p>
      <p className="mt-5 max-w-[480px] text-base leading-relaxed text-white/85">
        Buat kuis dari topik atau materi, jalankan langsung di kelas, lalu baca hasil belajar siswa tanpa menghitung manual.
      </p>
      <QuizIllustration />
    </div>
  );
}
