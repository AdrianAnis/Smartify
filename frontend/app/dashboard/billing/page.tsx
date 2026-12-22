"use client";

import { useEffect, useState } from "react";
import { ASISTEN_ENABLED } from "@/lib/asisten/feature";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { PlanPickerModal } from "@/components/billing/PlanPickerModal";
import { formatRupiah } from "@/lib/subscription/plan-features";
import { formatEndsAt, formatLongDate, periodUnit, resolvePlan } from "@/lib/subscription/plans";
import { parseNext, type NextPeriod, type QuotaLine } from "@/lib/subscription/use-plan-summary";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";
import { readJson } from "@/lib/api/client";

interface Transaction {
  internalRef: string;
  planId: string;
  planCode: string;
  amount: number;
  status: string;
  createdAt: string;
}

interface BillingData {
  planCode: string | null;
  expiredAt: string | null;
  next: unknown;
  generation: QuotaLine;
  chatbot: QuotaLine;
  paper: QuotaLine;
  transactions: Transaction[];
}

const STATUS_META: Record<string, { label: string; style: string }> = {
  paid: { label: "Berhasil", style: "border-emerald-600 text-emerald-700" },
  pending: { label: "Menunggu", style: "border-amber-600 text-amber-800" },
  review: { label: "Ditinjau", style: "border-amber-600 text-amber-800" },
  expired: { label: "Dibatalkan", style: "border-field-border text-muted" },
  failed: { label: "Gagal", style: "border-red-600 text-red-700" },
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function TransactionStatus({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, style: "border-field-border text-muted" };
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border bg-card px-2 py-0.5 text-xs font-semibold leading-5 ${meta.style}`}
    >
      {meta.label}
    </span>
  );
}

function SummaryCell({
  label,
  value,
  valueTone = "text-foreground",
  children,
}: {
  label: string;
  value: string;
  valueTone?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="px-6 py-6 sm:px-7">
      <dt className="text-base font-medium text-muted">{label}</dt>
      <dd className={`mt-2 text-2xl font-bold leading-tight tracking-[-0.02em] tabular-nums ${valueTone}`}>
        {value}
      </dd>
      {children && <dd className="mt-3 text-base leading-5 text-muted">{children}</dd>}
    </div>
  );
}

function BillingSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat data paket dan tagihan...</span>
      <div className="rounded-xl border border-border bg-hero p-6 sm:p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-5 w-80 max-w-full" />
      </div>
      <div className="mt-6 grid overflow-hidden rounded-xl border border-border bg-card md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="px-6 py-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-4 h-4 w-40" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-10 h-6 w-44" />
      <Skeleton className="mt-4 h-40" />
    </div>
  );
}

export default function BillingPage() {
  const router = useRouter();
  const [data, setData] = useState<BillingData | null>(null);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [planModalOpen, setPlanModalOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/user/billing");
        if (res.status === 401) {
          router.replace("/auth/login");
          return;
        }
        const body = await readJson(res);
        if (!res.ok) throw new Error(body.error);
        setData(body);
        setError("");
        if (body.expiredAt) {
          const msLeft = new Date(body.expiredAt).getTime() - Date.now();
          setDaysRemaining(Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24))));
        }
      } catch (err) {
        setError(err instanceof Error && err.message ? err.message : "Server sedang tidak bisa dihubungi");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [router, reloadKey]);

  const retry = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  if (loading) return <BillingSkeleton />;

  const plan = resolvePlan(data?.planCode);
  const next: NextPeriod | null = parseNext(data?.next);
  const generation = data?.generation;
  const hasQuotaLimit = plan !== null && generation?.limit != null && generation.remaining != null;
  const quotaExhausted = hasQuotaLimit && generation?.remaining === 0;
  const usedPercent =
    hasQuotaLimit && generation && generation.limit
      ? Math.min(100, (generation.used / generation.limit) * 100)
      : 0;

  const summary = !data
    ? "Lihat paket aktif, sisa kuota, dan riwayat pembayaran."
    : plan && data.expiredAt
      ? `Paket ${plan.name} berlaku sampai ${formatEndsAt(new Date(data.expiredAt))}.`
      : "Belum ada paket aktif. Kuis dan hasil yang sudah ada tetap bisa dibuka kapan saja.";

  return (
    <div>
      <section
        aria-labelledby="billing-title"
        className="brand-dots rounded-xl border border-border px-6 py-7 sm:px-8 sm:py-9"
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1
              id="billing-title"
              className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-[32px]"
            >
              Paket & tagihan
            </h1>
            <p className="mt-2 max-w-xl text-base text-muted">{summary}</p>
          </div>
          <button type="button" onClick={() => setPlanModalOpen(true)} className="btn-primary w-full sm:w-auto">
            {plan ? "Perpanjang atau ganti paket" : "Pilih paket"}
          </button>
        </div>
      </section>

      {error || !data || !generation ? (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-4 rounded-xl border border-danger-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-semibold text-danger-text">Data tagihan gagal dimuat</p>
            <p className="mt-1 text-base text-muted">{error || "Server sedang tidak bisa dihubungi"}. Periksa koneksi lalu coba lagi.</p>
          </div>
          <button type="button" onClick={retry} className="btn-outline w-full sm:w-auto">
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          <section aria-labelledby="subscription-title" className="mt-6">
            <h2 id="subscription-title" className="sr-only">
              Ringkasan langganan
            </h2>
            <dl className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
              <SummaryCell label="Paket" value={plan ? plan.name : "Belum berlangganan"}>
                {plan
                  ? plan.priceIdr === null
                    ? "Harga dan kuota sesuai kesepakatan dengan sekolah."
                    : `Paket ${plan.cadence === "weekly" ? "mingguan" : "bulanan"}, ${formatRupiah(plan.priceIdr)} per ${periodUnit(plan)}.`
                  : "Pilih Starter atau Pro untuk mulai membuat soal."}
                {next && (
                  <span className="mt-2 block font-semibold text-foreground">
                    Paket berikutnya: {next.plan.name} mulai {formatLongDate(new Date(next.startsAt))}
                  </span>
                )}
              </SummaryCell>

              <SummaryCell
                label={plan ? `Sisa kuota generate ${periodUnit(plan)} ini` : "Sisa kuota generate"}
                value={
                  !plan
                    ? "Belum tersedia"
                    : hasQuotaLimit
                      ? `${generation.remaining} dari ${generation.limit}`
                      : "Sesuai kesepakatan"
                }
                valueTone={quotaExhausted ? "text-danger-text" : "text-foreground"}
              >
                {!plan ? (
                  "Kuota muncul setelah paket aktif."
                ) : hasQuotaLimit ? (
                  <>
                    <span
                      role="progressbar"
                      aria-label="Kuota generate terpakai"
                      aria-valuemin={0}
                      aria-valuemax={generation.limit ?? 0}
                      aria-valuenow={generation.used}
                      className="mb-3 block h-1.5 w-full overflow-hidden rounded-sm bg-primary-tint"
                    >
                      <span
                        className={`block h-full ${quotaExhausted ? "bg-red-600" : "bg-primary"}`}
                        style={{ width: `${usedPercent}%` }}
                      />
                    </span>
                    {quotaExhausted
                      ? `Kuota habis. ${data.expiredAt ? `Kuota baru tersedia ${formatLongDate(new Date(data.expiredAt))}.` : ""}`
                      : `${generation.used} terpakai.`}
                  </>
                ) : (
                  `${generation.used} generate terpakai periode ini.`
                )}
                {PAPER_CHECK_ENABLED && plan && plan.paperChecksPerPeriod !== 0 && (
                  <span className="mt-2 block">
                    Pemeriksaan kertas: {data.paper.remaining ?? "tanpa batas"} dari {data.paper.limit ?? "tanpa batas"}
                  </span>
                )}
                {ASISTEN_ENABLED && plan && plan.chatbotMessagesPerPeriod !== 0 && (
                  <span className="mt-1 block">
                    Pesan Asisten AI: {data.chatbot.remaining ?? "tanpa batas"} dari {data.chatbot.limit ?? "tanpa batas"}
                  </span>
                )}
              </SummaryCell>

              <SummaryCell
                label="Masa berlaku"
                value={plan && data.expiredAt ? `${daysRemaining} hari lagi` : "Belum dimulai"}
              >
                {plan && data.expiredAt
                  ? `Berlaku sampai ${formatEndsAt(new Date(data.expiredAt))}.`
                  : "Paket berlaku sejak pembayaran berhasil."}
              </SummaryCell>
            </dl>
          </section>

          <section aria-labelledby="transactions-title" className="mt-10">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="transactions-title" className="text-lg font-bold text-foreground">
                Riwayat transaksi
              </h2>
              {data.transactions.length > 0 && (
                <p className="text-base text-muted">{data.transactions.length} transaksi</p>
              )}
            </div>

            {data.transactions.length === 0 ? (
              <div className="mt-4 rounded-xl border border-border bg-card px-6 py-10 text-center">
                <p className="font-semibold text-foreground">Belum ada transaksi</p>
                <p className="mx-auto mt-1 max-w-md text-base text-muted">
                  Setiap pembayaran paket lewat QRIS tercatat di sini lengkap dengan nomor referensi dan statusnya.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
                <div
                  aria-hidden="true"
                  className="hidden grid-cols-[180px_minmax(0,1fr)_minmax(0,1.2fr)_120px_112px] gap-4 border-b border-border bg-soft px-5 py-3 text-base font-semibold text-muted md:grid"
                >
                  <span>Tanggal</span>
                  <span>Paket</span>
                  <span>No. referensi</span>
                  <span className="text-right">Jumlah</span>
                  <span className="text-right">Status</span>
                </div>
                <ul>
                  {data.transactions.map((tx) => {
                    const planName = resolvePlan(tx.planCode)?.name ?? tx.planId;
                    return (
                      <li
                        key={tx.internalRef}
                        className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-border px-5 py-4 last:border-b-0 md:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.2fr)_120px_112px] md:items-center md:gap-4"
                      >
                        <span className="order-3 text-base text-muted md:order-none">
                          <span className="sr-only">Tanggal: </span>
                          {formatDateTime(tx.createdAt)}
                        </span>
                        <span className="order-1 font-semibold text-foreground md:order-none">
                          <span className="sr-only">Paket: </span>
                          {planName}
                        </span>
                        <span className="order-5 col-span-2 break-all text-base tabular-nums text-muted md:order-none md:col-span-1">
                          <span className="sr-only">Nomor referensi: </span>
                          {tx.internalRef}
                        </span>
                        <span className="order-2 text-right font-semibold tabular-nums text-foreground md:order-none">
                          <span className="sr-only">Jumlah: </span>
                          {formatRupiah(tx.amount)}
                        </span>
                        <span className="order-4 flex flex-col items-end gap-1 text-right md:order-none">
                          <TransactionStatus status={tx.status} />
                          {tx.status === "paid" && (
                            <a
                              href={`/api/payment/transactions/${tx.internalRef}/invoice`}
                              className="focus-ring inline-flex min-h-12 items-center rounded-md px-2 text-base font-semibold text-primary-strong underline"
                            >
                              Unduh invoice
                            </a>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </>
      )}

      <PlanPickerModal isOpen={planModalOpen} onClose={() => setPlanModalOpen(false)} currentPlanId={plan?.id ?? null} />
    </div>
  );
}
