"use client";

import { useEffect, useState } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

const MESSAGES = ["Memeriksa jawabanmu", "Menghitung skor", "Hampir selesai"];
const RING_LENGTH = 440;
const FLICKER_MS = 70;

export function ScoreCalculating({ durationMs }: { durationMs: number }) {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [digits, setDigits] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const flicker = setInterval(() => setDigits(Math.floor(Math.random() * 100)), FLICKER_MS);
    const message = setInterval(
      () => setMessageIndex((current) => Math.min(current + 1, MESSAGES.length - 1)),
      durationMs / MESSAGES.length,
    );
    return () => {
      clearInterval(flicker);
      clearInterval(message);
    };
  }, [durationMs, reduceMotion]);

  return (
    <main
      role="status"
      aria-busy="true"
      className="brand-night flex min-h-dvh flex-col items-center justify-center gap-8 px-4 text-center text-white"
    >
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 160 160" fill="none" aria-hidden="true" className="h-full w-full">
          <circle cx="80" cy="80" r="70" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="8" />
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            transform="rotate(-90 80 80)"
            style={reduceMotion ? undefined : { animation: `ring-fill ${durationMs}ms ease-in-out both` }}
          />
        </svg>
        <p aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-6xl font-bold tabular-nums">
          {reduceMotion ? "..." : digits}
        </p>
      </div>
      <div>
        <p className="text-2xl font-bold">Menghitung nilaimu</p>
        <p className="mt-2 text-base text-white/85">{MESSAGES[messageIndex]}</p>
      </div>
    </main>
  );
}
