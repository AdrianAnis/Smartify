"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PlanCatalog } from "@/components/billing/PlanCatalog";
import { IconClose } from "@/components/icons/SmartifyIcons";
import type { PlanId } from "@/lib/subscription/plans";

interface PlanPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlanId: PlanId | null;
}

export function PlanPickerModal({ isOpen, onClose, currentPlanId }: PlanPickerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Tutup"
        tabIndex={-1}
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-picker-title"
        className="relative max-h-[90dvh] w-full max-w-6xl overflow-y-auto rounded-md border border-border bg-card shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]"
      >
        <div className="brand-dots flex items-start justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">
          <div>
            <h2 id="plan-picker-title" className="text-2xl font-bold text-foreground md:text-[28px]">
              Pilih paket Smartify
            </h2>
            <p className="mt-2 max-w-xl text-base leading-6 text-muted">
              Pilih bulanan atau mingguan. Paket berlaku sejak pembayaran berhasil dan kuotanya dihitung ulang setiap
              periode. Enterprise disusun sesuai kebutuhan sekolah.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan paket"
            autoFocus
            className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-card/70 hover:text-foreground"
          >
            <IconClose className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-8">
          <PlanCatalog currentTier={currentPlanId} onNavigate={onClose} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
