"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { DialogCloseButton } from "@/components/ui/DialogCloseButton";

interface QrLayarPenuhProps {
  value: string;
  kode: string;
  onClose: () => void;
}

export function QrLayarPenuh({ value, kode, onClose }: QrLayarPenuhProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const root = rootRef.current;
    let entered = false;
    const handleChange = () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) closeRef.current();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("fullscreenchange", handleChange);
    document.addEventListener("keydown", handleKeyDown);
    root?.requestFullscreen?.().catch(() => undefined);
    return () => {
      document.removeEventListener("fullscreenchange", handleChange);
      document.removeEventListener("keydown", handleKeyDown);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`QR kelas layar penuh, kode ${kode.split("").join(" ")}`}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-6 bg-white p-6"
    >
      <DialogCloseButton onClick={onClose} autoFocus className="absolute right-4 top-4" />
      <QRCodeSVG value={value} size={1024} level="M" className="h-auto w-[min(70dvh,85vw)]" aria-hidden="true" />
      <p className="font-mono text-5xl font-bold tracking-[0.2em] text-foreground sm:text-7xl">{kode}</p>
    </div>,
    document.body,
  );
}
