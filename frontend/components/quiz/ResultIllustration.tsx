const SPARKLE = "M0-12C1.8-3.6 3.6-1.8 12 0 3.6 1.8 1.8 3.6 0 12-1.8 3.6-3.6 1.8-12 0-3.6-1.8-1.8-3.6 0-12Z";

const CONFETTI = [
  { x: 30, y: 30, w: 10, h: 5, rotate: 30, fill: "#FBBF24" },
  { x: 62, y: 74, w: 8, h: 8, rotate: 15, fill: "#ffffff" },
  { x: 200, y: 40, w: 10, h: 5, rotate: -25, fill: "#7DD3FC" },
  { x: 182, y: 92, w: 8, h: 8, rotate: 40, fill: "#FBBF24" },
  { x: 22, y: 78, w: 6, h: 12, rotate: -20, fill: "#7DD3FC" },
  { x: 220, y: 78, w: 5, h: 10, rotate: 25, fill: "#ffffff" },
  { x: 92, y: 8, w: 8, h: 4, rotate: -15, fill: "#ffffff" },
  { x: 150, y: 12, w: 7, h: 7, rotate: 20, fill: "#FBBF24" },
  { x: 40, y: 118, w: 6, h: 6, rotate: 10, fill: "#7DD3FC" },
  { x: 206, y: 118, w: 7, h: 7, rotate: -30, fill: "#ffffff" },
];

function Trophy() {
  return (
    <>
      <defs>
        <linearGradient id="trophy-gold" x1="120" y1="20" x2="120" y2="108" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A" />
          <stop offset="0.5" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {CONFETTI.map((piece) => (
        <rect
          key={`${piece.x}-${piece.y}`}
          x={piece.x}
          y={piece.y}
          width={piece.w}
          height={piece.h}
          rx="1.5"
          fill={piece.fill}
          transform={`rotate(${piece.rotate} ${piece.x + piece.w / 2} ${piece.y + piece.h / 2})`}
        />
      ))}
      <path d="M84 32H66c0 20 8 34 22 38M156 32h18c0 20-8 34-22 38" stroke="#F59E0B" strokeWidth="8" strokeLinecap="round" />
      <path d="M84 20h72v44c0 26-16 44-36 44S84 90 84 64V20Z" fill="url(#trophy-gold)" />
      <rect x="84" y="20" width="72" height="8" rx="4" fill="#FDE68A" />
      <path d="M96 38v26c0 14 5 25 13 32" stroke="#FEF3C7" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
      <rect x="112" y="106" width="16" height="18" fill="#D97706" />
      <rect x="92" y="122" width="56" height="14" rx="5" fill="#B45309" />
      <rect x="84" y="134" width="72" height="9" rx="4.5" fill="#92400E" />
      <path transform="translate(120 52) scale(1.5)" d={SPARKLE} fill="#ffffff" />
      <path transform="translate(46 50) scale(0.7)" d={SPARKLE} fill="#ffffff" className="animate-[twinkle_1600ms_ease-in-out_infinite] motion-reduce:animate-none" />
      <path transform="translate(196 22) scale(0.6)" d={SPARKLE} fill="#ffffff" className="animate-[twinkle_1600ms_ease-in-out_700ms_infinite] motion-reduce:animate-none" />
    </>
  );
}

function SadFace() {
  return (
    <>
      <defs>
        <linearGradient id="face-gold" x1="120" y1="19" x2="120" y2="131" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="120" cy="75" r="56" fill="url(#face-gold)" />
      <circle cx="120" cy="75" r="53" stroke="#FEF3C7" strokeOpacity="0.6" strokeWidth="2" />
      <g stroke="#92400E" strokeWidth="5" strokeLinecap="round">
        <path d="M86 58l22-9M154 58l-22-9" />
        <path d="M98 106q22-18 44 0" />
      </g>
      <ellipse cx="100" cy="72" rx="6" ry="8" fill="#92400E" />
      <ellipse cx="140" cy="72" rx="6" ry="8" fill="#92400E" />
      <circle cx="98" cy="69" r="2" fill="#FEF3C7" />
      <circle cx="138" cy="69" r="2" fill="#FEF3C7" />
      <path d="M156 84c4 6 7 10 7 14a7 7 0 0 1-14 0c0-4 3-8 7-14Z" fill="#38BDF8" className="animate-[tear-drop_1800ms_ease-in_1200ms_infinite] motion-reduce:animate-none" />
      <path d="M154 96a3 3 0 0 0 2 3" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

export function ResultIllustration({ passed }: { passed: boolean }) {
  return (
    <svg viewBox="0 0 240 150" fill="none" aria-hidden="true" className="relative z-10 mx-auto -mb-14 h-40 w-auto animate-[trophy-drop_900ms_ease-out_backwards] motion-reduce:animate-none">
      {passed ? <Trophy /> : <SadFace />}
    </svg>
  );
}
