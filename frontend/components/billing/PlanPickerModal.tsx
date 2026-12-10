"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { IconCheck, IconClose, IconExcluded } from "@/components/icons/SmartifyIcons";
import { ENTERPRISE_CONTACT_URL, PLANS, PLAN_IDS, type PlanId } from "@/lib/subscription/plans";
import { describePlanFeatures, formatPlanPrice } from "@/lib/subscription/plan-features";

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
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-muted">
              Starter dan Pro berlaku 30 hari sejak pembayaran berhasil, dan kuotanya dihitung ulang setiap periode.
              Enterprise disusun sesuai kebutuhan sekolah.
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

        <div className="grid gap-4 p-5 sm:p-8 md:grid-cols-2 lg:grid-cols-3">
          {PLAN_IDS.map((planId) => {
            const plan = PLANS[planId];
            const isCurrent = currentPlanId === plan.id;
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-md border p-6 ${
                  isCurrent ? "border-primary bg-primary-tint/40" : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-primary-strong">{plan.name}</h3>
                  {isCurrent && (
                    <span className="rounded-[4px] border border-primary bg-card px-2 py-0.5 text-xs font-semibold leading-5 text-primary-strong">
                      Paket saat ini
                    </span>
                  )}
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
                  {formatPlanPrice(plan)}
                  {plan.priceIdr !== null && (
                    <span className="ml-1 text-base font-medium text-muted-foreground">/ 30 hari</span>
                  )}
                </p>

                <ul className="mt-6 flex-1 space-y-3">
                  {describePlanFeatures(plan).map((feature) => (
                    <li
                      key={feature.label}
                      className={`flex items-start gap-3 text-sm leading-5 ${
                        feature.included ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {feature.included ? (
                        <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      ) : (
                        <IconExcluded className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span>
                        {!feature.included && <span className="sr-only">Tidak termasuk: </span>}
                        {feature.label}
                      </span>
                    </li>
                  ))}
                </ul>

                {plan.checkout ? (
                  <Link
                    href={`/payment/checkout?paket=${plan.id}`}
                    onClick={onClose}
                    className={`mt-8 w-full justify-center ${isCurrent ? "btn-outline" : "btn-primary"}`}
                  >
                    {isCurrent ? `Perpanjang ${plan.name}` : `Pilih ${plan.name}`}
                  </Link>
                ) : (
                  <a
                    href={ENTERPRISE_CONTACT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline mt-8 w-full justify-center"
                  >
                    Hubungi via WhatsApp
                    <span className="sr-only"> (membuka tab baru)</span>
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}
