"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, postJson, requestJson } from "@/lib/api/client";
import {
  MAX_PESAN_LENGTH,
  type AsistenAksi,
  type AsistenPesan,
  type AsistenState,
  type KirimPesanResponse,
} from "@/lib/asisten/types";
import { AksiCard } from "./AksiCard";

const COUNTER_FROM = 1500;

const GENERAL_EXAMPLES = [
  "Kuis mana saja yang sudah selesai?",
  "Kuis mana yang belum dimulai?",
  "Bagaimana cara membuat kuis remedial?",
];

const QUIZ_EXAMPLES = [
  "Siapa saja siswa di bawah KKM?",
  "Topik apa yang paling banyak salah?",
  "Buatkan kisi-kisi untuk kuis ini",
  "Buatkan remedial untuk kuis ini",
];

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; data: AsistenState };

interface AsistenChatProps {
  kuisId: string | null;
  onNavigate: () => void;
}

function MessageItem({
  pesan,
  onAksiChange,
  onNavigate,
}: {
  pesan: AsistenPesan;
  onAksiChange: (aksi: AsistenAksi) => void;
  onNavigate: () => void;
}) {
  if (pesan.peran === "guru") {
    return (
      <li className="ml-auto max-w-[85%] rounded-md bg-primary-tint px-4 py-3 text-base leading-6 text-foreground">
        <span className="sr-only">Guru: </span>
        <span className="whitespace-pre-wrap break-words">{pesan.isi}</span>
      </li>
    );
  }

  return (
    <li className="max-w-full text-base leading-7 text-foreground">
      <span className="sr-only">Asisten: </span>
      <span className="whitespace-pre-wrap break-words">{pesan.isi}</span>
      {pesan.tautan.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {pesan.tautan.map((tautan) => (
            <Link key={tautan.href} href={tautan.href} onClick={onNavigate} className="btn-outline">
              Buka {tautan.label.toLowerCase()}
            </Link>
          ))}
        </div>
      )}
      {pesan.aksi.map((aksi) => (
        <AksiCard key={aksi.id} aksi={aksi} onChange={onAksiChange} onNavigate={onNavigate} />
      ))}
    </li>
  );
}

export function AsistenChat({ kuisId, onNavigate }: AsistenChatProps) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const counterId = useId();

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const query = kuisId ? `?kuisId=${encodeURIComponent(kuisId)}` : "";
    requestJson<AsistenState>(`/api/asisten${query}`, undefined, "Riwayat asisten belum bisa dimuat")
      .then((data) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((err: unknown) => {
        console.error("Load asisten error:", err);
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [kuisId, reloadKey]);

  const retry = () => {
    setState({ status: "loading" });
    setReloadKey((key) => key + 1);
  };

  const messageCount = state.status === "ready" ? state.data.pesan.length : 0;
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messageCount, sending]);

  const updateData = (update: (data: AsistenState) => AsistenState) => {
    setState((current) => (current.status === "ready" ? { status: "ready", data: update(current.data) } : current));
  };

  const updateAksi = (aksi: AsistenAksi) => {
    updateData((data) => ({
      ...data,
      pesan: data.pesan.map((pesan) => ({
        ...pesan,
        aksi: pesan.aksi.map((item) => (item.id === aksi.id ? aksi : item)),
      })),
    }));
  };

  const send = async (text: string) => {
    const pesan = text.trim();
    if (!pesan || sending || state.status !== "ready") return;
    setSending(pesan);
    setDraft("");
    setError("");
    try {
      const result = await postJson<KirimPesanResponse>(
        "/api/asisten",
        { pesan, kuisId: state.data.konteks?.id ?? null },
        "Pesan belum terkirim",
      );
      updateData((data) => ({ ...data, pesan: [...data.pesan, ...result.pesan], kuota: result.kuota }));
    } catch (err) {
      setDraft(pesan);
      setError(errorMessage(err, "Pesan belum terkirim"));
    } finally {
      setSending(null);
      inputRef.current?.focus();
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  };

  const clearHistory = async () => {
    setClearing(true);
    setClearError("");
    try {
      await requestJson("/api/asisten", { method: "DELETE" }, "Riwayat belum berhasil dihapus");
      updateData((data) => ({ ...data, pesan: [] }));
      setConfirmClear(false);
    } catch (err) {
      setClearError(errorMessage(err, "Riwayat belum berhasil dihapus"));
    } finally {
      setClearing(false);
    }
  };

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4 p-5">
        <span className="sr-only" role="status">
          Memuat riwayat asisten
        </span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-12 w-3/4" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="p-5">
        <LoadError title="Riwayat belum bisa dimuat" message="Riwayat asisten belum bisa dimuat" onRetry={retry} />
      </div>
    );
  }

  const { pesan, kuota, konteks } = state.data;
  const sisa = kuota.limit === null ? null : Math.max(0, kuota.limit - kuota.used);
  const examples = konteks ? QUIZ_EXAMPLES : GENERAL_EXAMPLES;
  const disabled = sending !== null || sisa === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="min-w-0 text-base">
          {konteks ? (
            <p className="truncate text-foreground">
              <span className="text-muted">Membahas </span>
              <span className="font-semibold">{konteks.judul}</span>
            </p>
          ) : (
            <p className="text-muted">Semua kuis</p>
          )}
          {sisa !== null && (
            <p className="text-muted">
              Sisa {sisa} dari {kuota.limit} pesan
            </p>
          )}
        </div>
        {pesan.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="focus-ring min-h-12 shrink-0 rounded-md px-3 text-base font-semibold text-primary-strong hover:bg-soft"
          >
            Hapus riwayat
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {pesan.length === 0 && !sending ? (
          <div>
            <p className="text-base leading-7 text-foreground">
              Tanya tentang kuis, soal, dan nilai siswa. Asisten hanya membaca data milik akun guru, dan tindakan seperti
              membuat kisi-kisi atau remedial selalu menunggu persetujuan guru.
            </p>
            <p className="mt-5 text-base font-semibold text-foreground">Coba tanyakan</p>
            <ul className="mt-3 space-y-2">
              {examples.map((example) => (
                <li key={example}>
                  <button
                    type="button"
                    onClick={() => void send(example)}
                    disabled={disabled}
                    className="focus-ring min-h-12 w-full rounded-md border border-border px-4 py-2 text-left text-base text-foreground transition-colors hover:border-primary hover:bg-primary-tint disabled:opacity-50"
                  >
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol aria-label="Percakapan dengan asisten" className="space-y-5">
            {pesan.map((item) => (
              <MessageItem key={item.id} pesan={item} onAksiChange={updateAksi} onNavigate={onNavigate} />
            ))}
            {sending && (
              <li className="ml-auto max-w-[85%] rounded-md bg-primary-tint px-4 py-3 text-base leading-6 text-foreground">
                <span className="sr-only">Guru: </span>
                <span className="whitespace-pre-wrap break-words">{sending}</span>
              </li>
            )}
          </ol>
        )}
        {sending && (
          <p role="status" className="mt-5 text-base text-muted">
            Asisten sedang menyiapkan jawaban...
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="shrink-0 border-t border-border px-5 pb-4 pt-3">
        {error && (
          <p role="alert" className="mb-3 text-base text-danger-text">
            {error}
          </p>
        )}
        {sisa === 0 && (
          <p className="mb-3 text-base text-foreground">
            Kuota pesan periode ini sudah habis.{" "}
            <Link href="/dashboard/billing" onClick={onNavigate} className="font-semibold text-primary-strong underline">
              Lihat paket
            </Link>
          </p>
        )}
        <label htmlFor={inputId} className="text-base font-semibold text-foreground">
          Pertanyaan untuk asisten
        </label>
        <textarea
          id={inputId}
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MAX_PESAN_LENGTH}
          rows={2}
          enterKeyHint="send"
          disabled={sisa === 0}
          aria-describedby={draft.length >= COUNTER_FROM ? counterId : undefined}
          placeholder="Misalnya: topik apa yang paling sulit?"
          className="focus-ring mt-2 block max-h-40 w-full resize-y rounded-md border border-field-border bg-card px-3 py-2 text-base text-foreground placeholder:text-muted"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p id={counterId} className="text-sm text-muted">
            {draft.length >= COUNTER_FROM ? `${draft.length} dari ${MAX_PESAN_LENGTH} karakter` : (
              <span className="hidden lg:inline">Enter kirim, Shift+Enter baris baru</span>
            )}
          </p>
          <button type="submit" className="btn-primary shrink-0" disabled={disabled || draft.trim().length === 0}>
            {sending ? "Mengirim..." : "Kirim"}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClear}
        title="Hapus riwayat percakapan?"
        description="Semua pesan dengan asisten akan dihapus dan usulan yang belum dijawab dibatalkan. Kuota pesan yang sudah terpakai tidak kembali."
        confirmLabel="Hapus riwayat"
        loadingLabel="Menghapus..."
        loading={clearing}
        error={clearError}
        onConfirm={() => void clearHistory()}
        onCancel={() => {
          setConfirmClear(false);
          setClearError("");
        }}
      />
    </div>
  );
}
