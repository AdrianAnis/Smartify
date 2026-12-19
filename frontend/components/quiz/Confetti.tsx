"use client";

import { useMediaQuery } from "@/lib/hooks/use-media-query";

const COLORS = ["#FBBF24", "#ffffff", "#7DD3FC", "#F59E0B", "#A7F3D0"];

const PIECES = Array.from({ length: 44 }, (_, index) => ({
  left: (index * 53) % 100,
  size: 6 + (index % 4) * 3,
  color: COLORS[index % COLORS.length],
  delay: (index % 11) * 110,
  duration: 2400 + (index % 7) * 280,
  round: index % 3 === 0,
}));

export function Confetti() {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  if (reduceMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className={`absolute top-0 ${piece.round ? "rounded-full" : "rounded-[2px]"}`}
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.round ? piece.size : piece.size * 1.6,
            backgroundColor: piece.color,
            animation: `confetti-fall ${piece.duration}ms ease-in ${piece.delay}ms both`,
          }}
        />
      ))}
    </div>
  );
}
