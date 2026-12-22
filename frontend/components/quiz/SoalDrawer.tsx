"use client";

import { useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function SoalDrawerTrigger({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="focus-ring -mr-4 flex h-11 w-10 items-center justify-center rounded-l-xl bg-primary text-primary-foreground sm:-mr-6 lg:hidden"
    >
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

export function SoalDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 lg:hidden"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Daftar Soal" className="relative w-[min(20rem,calc(100%-3rem))] bg-card">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup daftar soal"
          className="focus-ring absolute right-full top-1/2 flex h-14 w-10 -translate-y-1/2 items-center justify-center rounded-l-xl bg-primary text-primary-foreground"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="h-full overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
