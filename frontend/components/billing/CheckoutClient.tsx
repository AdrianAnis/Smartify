"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatRupiah } from "@/lib/subscription/plan-features";
import { PLANS, formatEndsAt, formatLongDate, resolvePlan, type PlanCode } from "@/lib/subscription/plans";

interface Preview {
  planCode: PlanCode;
  planName: string;
  cadence: "monthly" | "weekly";
  priceAmount: number;
  serviceFee: number;
  totalAmount: number;
  kind: "new" | "extend" | "upgrade";
  startsAt: string;
  endsAt: string;
  replacesTier: "starter" | "pro" | null;
}

interface TransactionView {
  internalRef: string;
  planCode: PlanCode;
  amount: number;
  status: string;
  qrString?: string;
  expiresAt: string | null;
  createdAt: string;
  periodStartsAt?: string | null;
  periodEndsAt?: string | null;
}

const FAST_POLL_MS = 5_000;
const SLOW_POLL_MS = 15_000;
const FAST_POLL_WINDOW_MS = 15 * 60 * 1000;

const STATUS_MESSAGE: Record<string, string> = {
  expired: "QR sudah tidak berlaku.",
  failed: "Kode QRIS gagal dibuat.",
  review: "Pembayaranmu sedang ditinjau tim Smartify. Paket belum aktif sampai selesai ditinjau.",
};

function extractError(body: unknown): string {
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
    return body.error;
  }
  return "Terjadi kesalahan. Silakan coba lagi.";
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error(extractError(body));
  return body as T;
}

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function useCountdown(expiresAt: string | null, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return expiresAt ? new Date(expiresAt).getTime() - now : null;
}

function PageHeading({ title, headingRef }: { title: string; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  return (
    <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-foreground outline-none sm:text-[28px]">
      {title}
    </h1>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className={strong ? "text-lg font-bold text-foreground" : "text-base text-muted"}>{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? "text-2xl font-bold text-primary-strong" : "text-base font-semibold text-foreground"}`}>
        {value}
      </dd>
    </div>
  );
}

function OrderSummary({ preview }: { preview: Preview }) {
  const plan = resolvePlan(preview.planCode);
  const newTier = plan ? PLANS[plan.id].name : preview.planName;
  const oldTier = preview.replacesTier ? PLANS[preview.replacesTier].name : null;
  const startsLater = preview.kind === "extend";

  return (
    <section aria-label="Ringkasan pesanan">
      <dl className="divide-y divide-border rounded-md border border-border bg-card px-5">
        <Row label="Paket" value={preview.planName} />
        <Row label="Jenis" value={preview.cadence === "weekly" ? "Mingguan, 7 hari" : "Bulanan, 30 hari"} />
        {startsLater && <Row label="Mulai berlaku" value={formatLongDate(new Date(preview.startsAt))} />}
        <Row label="Berlaku sampai" value={formatEndsAt(new Date(preview.endsAt))} />
        <Row label="Harga paket" value={formatRupiah(preview.priceAmount)} />
        <Row label="Biaya layanan" value={formatRupiah(preview.serviceFee)} />
        <Row label="Total bayar" value={formatRupiah(preview.totalAmount)} strong />
      </dl>

      {preview.kind === "upgrade" && oldTier && (
        <p role="note" className="mt-4 rounded-md border border-primary bg-primary-tint/40 px-4 py-3 text-base text-foreground">
          Sisa masa paket {oldTier} kamu akan diganti dengan paket {newTier} ini.
        </p>
      )}
      {startsLater && (
        <p className="mt-4 text-base text-muted">Paket ini mulai setelah paket kamu yang sekarang berakhir, jadi tidak ada hari yang terbuang.</p>
      )}

      <Link href="/dashboard/billing" className="btn-outline mt-4 w-full">
        Ganti paket
      </Link>
    </section>
  );
}

function QrPanel({
  transaction,
  error,
  busy,
  onRefresh,
  onRestart,
}: {
  transaction: TransactionView | null;
  error: string | null;
  busy: boolean;
  onRefresh: () => void;
  onRestart: () => void;
}) {
  const pending = transaction?.status === "pending";
  const remainingMs = useCountdown(transaction?.expiresAt ?? null, pending);
  const timedOut = pending && remainingMs !== null && remainingMs <= 0;
  const payable = pending && !timedOut;
  const closed = transaction !== null && (timedOut || !pending);
  const canRestart = closed ? transaction.status !== "review" : !transaction && error !== null;

  return (
    <section aria-label="Kode QRIS" className="rounded-xl border border-border bg-card px-5 py-6 text-center">
      {!transaction && !error && (
        <div aria-busy="true">
          <span className="sr-only">Membuat kode QRIS...</span>
          <Skeleton className="mx-auto aspect-square w-full max-w-[280px]" />
        </div>
      )}

      {payable && transaction.qrString && (
        <>
          <p className="text-3xl font-bold tabular-nums text-primary-strong">{formatRupiah(transaction.amount)}</p>
          <div className="mx-auto mt-4 w-full max-w-[280px] rounded-xl bg-white p-3">
            <QRCodeSVG value={transaction.qrString} size={256} level="M" title="Kode QRIS pembayaran" className="h-auto w-full" />
          </div>
          <p className="mt-4 text-base text-foreground">Scan dengan aplikasi bank atau e-wallet kamu.</p>
          {remainingMs !== null && (
            <p className="mt-2 text-base text-muted">
              Berlaku <span className="font-semibold tabular-nums text-foreground">{formatCountdown(remainingMs)}</span> lagi
            </p>
          )}
          <p role="status" className="mt-2 text-base text-muted">
            Halaman ini otomatis berubah setelah pembayaranmu masuk.
          </p>
          <button type="button" onClick={onRefresh} disabled={busy} className="btn-outline mt-4 w-full">
            Saya sudah bayar, cek status
          </button>
        </>
      )}

      {closed && (
        <p role="alert" className="text-base font-semibold text-foreground">
          {STATUS_MESSAGE[timedOut ? "expired" : transaction.status] ?? "Status pembayaran tidak dikenal."}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-base font-semibold text-danger-text">
          {error}
        </p>
      )}

      {canRestart && (
        <button type="button" onClick={onRestart} className="btn-primary mt-4 w-full">
          Buat QR baru
        </button>
      )}
    </section>
  );
}

function DoneStep({ transaction, headingRef }: { transaction: TransactionView; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const plan = resolvePlan(transaction.planCode);
  return (
    <section aria-labelledby="done-title">
      <PageHeading title="Pembayaran berhasil" headingRef={headingRef} />
      <dl id="done-title" className="mt-6 divide-y divide-border rounded-md border border-border bg-card px-5">
        <Row label="Paket aktif" value={plan?.name ?? ""} />
        {transaction.periodEndsAt && <Row label="Berlaku sampai" value={formatEndsAt(new Date(transaction.periodEndsAt))} />}
        <Row label="Total dibayar" value={formatRupiah(transaction.amount)} />
      </dl>
      <a href={`/api/payment/transactions/${transaction.internalRef}/invoice`} className="btn-outline mt-6 w-full">
        Unduh invoice
      </a>
      <Link href="/dashboard" className="btn-primary mt-3 w-full">
        Kembali ke beranda
      </Link>
    </section>
  );
}

export function CheckoutClient({ planCode }: { planCode: PlanCode | null }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [transaction, setTransaction] = useState<TransactionView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const chargedAttemptRef = useRef<number | null>(null);

  const paid = transaction?.status === "paid";
  const pendingRef = transaction?.status === "pending" ? transaction.internalRef : null;
  const pendingCreatedAt = transaction?.createdAt ?? null;

  const applyTransaction = useCallback((next: TransactionView) => {
    setTransaction((current) => ({ ...current, ...next }));
  }, []);

  useEffect(() => {
    if (!planCode) return;
    let cancelled = false;
    requestJson<{ preview: Preview }>(`/api/payment/preview?plan_code=${planCode}`)
      .then((body) => {
        if (!cancelled) {
          setPreview(body.preview);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Gagal memuat rincian paket");
      });
    return () => {
      cancelled = true;
    };
  }, [planCode, attempt]);

  useEffect(() => {
    if (!planCode || chargedAttemptRef.current === attempt) return;
    chargedAttemptRef.current = attempt;
    requestJson<{ transaction: TransactionView }>("/api/payment/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code: planCode }),
    })
      .then((body) => applyTransaction(body.transaction))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Gagal membuat kode QRIS"));
  }, [planCode, attempt, applyTransaction]);

  useEffect(() => {
    if (!pendingRef || !pendingCreatedAt) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const age = Date.now() - new Date(pendingCreatedAt).getTime();
      timer = setTimeout(tick, age < FAST_POLL_WINDOW_MS ? FAST_POLL_MS : SLOW_POLL_MS);
    };
    const tick = async () => {
      try {
        const body = await requestJson<{ transaction: TransactionView }>(`/api/payment/transactions/${pendingRef}`);
        if (stopped) return;
        applyTransaction(body.transaction);
        if (body.transaction.status !== "pending") return;
      } catch {
        if (stopped) return;
      }
      schedule();
    };
    schedule();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [pendingRef, pendingCreatedAt, applyTransaction]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [paid, preview?.planCode]);

  const refreshStatus = async () => {
    if (!transaction) return;
    setBusy(true);
    setError(null);
    try {
      const body = await requestJson<{ transaction: TransactionView }>(`/api/payment/transactions/${transaction.internalRef}`);
      applyTransaction(body.transaction);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat status");
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setTransaction(null);
    setError(null);
    setLoadError(null);
    setAttempt((value) => value + 1);
  };

  let content: React.ReactNode;
  if (!planCode) {
    content = (
      <div className="text-center">
        <h1 className="text-xl font-bold text-foreground">Pilih paket terlebih dahulu</h1>
        <p className="mt-2 text-base text-muted">Paket belum dipilih atau tidak dikenali.</p>
        <Link href="/dashboard/billing" className="btn-primary mt-6 w-full">
          Lihat pilihan paket
        </Link>
      </div>
    );
  } else if (paid) {
    content = <DoneStep transaction={transaction} headingRef={headingRef} />;
  } else if (preview) {
    content = (
      <>
        <PageHeading title="Bayar dengan QRIS" headingRef={headingRef} />
        <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
          <OrderSummary preview={preview} />
          <QrPanel transaction={transaction} error={error} busy={busy} onRefresh={refreshStatus} onRestart={restart} />
        </div>
      </>
    );
  } else if (loadError) {
    content = (
      <div role="alert">
        <p className="text-base font-semibold text-danger-text">{loadError}</p>
        <button type="button" onClick={restart} className="btn-outline mt-4 w-full">
          Coba lagi
        </button>
      </div>
    );
  } else {
    content = (
      <div aria-busy="true">
        <span className="sr-only">Memuat rincian pesanan...</span>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    );
  }

  return <div>{content}</div>;
}
