"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Check, Loader2, QrCode, RefreshCw, X } from "lucide-react";
import { PLANS, type CheckoutPlanId } from "@/lib/subscription/plans";
import { describePlanFeatures, formatPlanPrice } from "@/lib/subscription/plan-features";

interface TransactionView {
  internalRef: string;
  status: string;
  checkoutUrl: string | null;
  expiresAt: string | null;
}

const STATUS_MESSAGE: Record<string, string> = {
  pending: "Menunggu pembayaran. Setelah membayar, tekan Muat ulang status.",
  expired: "Tagihan sudah kedaluwarsa. Buat tagihan baru untuk melanjutkan.",
  failed: "Tagihan gagal dibuat. Silakan coba lagi.",
  review: "Pembayaran ditinjau oleh tim Smartify. Paket belum diaktifkan.",
};

function extractError(body: unknown): string {
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
    return body.error;
  }
  return "Terjadi kesalahan. Silakan coba lagi.";
}

export function CheckoutClient({ planId }: { planId: CheckoutPlanId | null }) {
  const router = useRouter();
  const [transaction, setTransaction] = useState<TransactionView | null>(null);
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!planId) {
    return (
      <div className="mx-auto mt-10 max-w-xl">
        <div className="rounded-xl bg-white p-6 text-center">
          <h1 className="mb-2 text-xl font-bold text-foreground">Pilih paket terlebih dahulu</h1>
          <p className="mb-6 text-sm text-muted-foreground">Paket belum dipilih atau tidak dikenali.</p>
          <Link href="/dashboard/billing" className="font-bold text-primary underline underline-offset-2">
            Kembali ke halaman billing
          </Link>
        </div>
      </div>
    );
  }

  const plan = PLANS[planId];

  const createInvoice = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/payment/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const body: unknown = await res.json();
      if (!res.ok) throw new Error(extractError(body));
      setTransaction((body as { transaction: TransactionView }).transaction);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal membuat tagihan");
    } finally {
      setBusy(false);
    }
  };

  const refreshStatus = async () => {
    if (!transaction) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/payment/transactions/${transaction.internalRef}`);
      const body: unknown = await res.json();
      if (!res.ok) throw new Error(extractError(body));
      const latest = (body as { transaction: TransactionView }).transaction;
      setTransaction(latest);
      if (latest.status === "paid") {
        setPaid(true);
        setTimeout(() => {
          router.replace("/dashboard/billing");
          router.refresh();
        }, 2000);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat status");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-4xl items-start gap-6 md:grid-cols-2">
      <section className="rounded-xl bg-white p-6 md:p-8">
        <h1 className="mb-2 text-2xl font-bold text-foreground">Rincian Pembayaran</h1>
        <p className="mb-8 text-sm text-muted-foreground">Paket {plan.name} berlaku 30 hari sejak pembayaran berhasil.</p>

        <div className="mb-6 rounded-xl bg-gray-50 p-4">
          <div className="mb-4 flex items-start justify-between">
            <h2 className="font-bold text-foreground">Smartify {plan.name}</h2>
            <span className="font-bold text-foreground">{formatPlanPrice(plan)}</span>
          </div>
          <ul className="space-y-2 text-sm">
            {describePlanFeatures(plan).map((feature) => (
              <li
                key={feature.label}
                className={`flex items-start gap-2 ${feature.included ? "text-foreground" : "text-muted-foreground"}`}
              >
                {feature.included ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                )}
                <span>
                  {!feature.included && <span className="sr-only">Tidak termasuk:</span>}
                  {feature.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between pt-4">
          <span className="font-bold text-foreground">Total tagihan</span>
          <span className="text-xl font-bold text-primary">{formatPlanPrice(plan)}</span>
        </div>
      </section>

      <section className="flex h-full flex-col rounded-xl bg-white p-6 md:p-8">
        <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-foreground">
          <QrCode className="h-5 w-5 text-gray-400" aria-hidden="true" />
          Pembayaran via QRIS
        </h2>

        {paid ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <CheckCircle2 className="mb-4 h-12 w-12 text-primary" aria-hidden="true" />
            <h3 className="mb-2 text-xl font-bold text-foreground">Pembayaran berhasil</h3>
            <p className="text-sm text-muted-foreground">Paket {plan.name} sudah aktif. Mengarahkan ke billing...</p>
          </div>
        ) : !transaction ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">
              Tagihan dibuat dari server dengan nominal {formatPlanPrice(plan)}. Pembayaran diproses oleh Mayar.
            </p>
            <button
              type="button"
              onClick={createInvoice}
              disabled={busy}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Buat tagihan QRIS
            </button>
            {errorMsg && <p className="text-sm text-danger-text">{errorMsg}</p>}
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              {STATUS_MESSAGE[transaction.status] ?? "Status transaksi tidak dikenal."}
            </p>

            {transaction.status === "pending" && transaction.checkoutUrl && (
              <a
                href={transaction.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-primary px-5 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-primary/90"
              >
                Buka halaman QRIS
              </a>
            )}

            {transaction.status === "pending" && (
              <button
                type="button"
                onClick={refreshStatus}
                disabled={busy}
                className="flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-gray-50 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
                Muat ulang status
              </button>
            )}

            {transaction.status !== "pending" && transaction.status !== "review" && (
              <button
                type="button"
                onClick={() => setTransaction(null)}
                className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary/90"
              >
                Buat tagihan baru
              </button>
            )}

            {errorMsg && (
              <p className="flex items-center gap-2 text-sm text-danger-text">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                {errorMsg}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
