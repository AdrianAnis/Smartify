"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { ZoomInIcon } from "lucide-react";
import Link from "next/link";
import { GambarPreview, GambarSumber } from "@/components/siswa/GambarPreview";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { useResource } from "@/lib/api/use-resource";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { GambarPenjelasan, MateriTopik, Penjelasan } from "@/lib/materi/konten";

function GambarReferensi({ gambar }: { gambar: GambarPenjelasan }) {
  const [preview, setPreview] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tutup = useCallback(() => {
    setPreview(false);
    triggerRef.current?.focus();
  }, []);

  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setPreview(true)}
        aria-label={`Buka gambar ${gambar.keterangan}`}
        className="group relative block w-full cursor-zoom-in bg-soft focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring"
      >
        <Image
          src={gambar.url}
          alt=""
          width={gambar.lebar}
          height={gambar.tinggi}
          sizes="(min-width: 1024px) 640px, 100vw"
          className="mx-auto h-auto max-h-[420px] w-auto max-w-full object-contain"
        />
        <span className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-md bg-card px-3 py-2 text-sm font-semibold text-foreground shadow-sm transition-colors group-hover:bg-primary-tint group-hover:text-primary-strong">
          <ZoomInIcon className="h-4 w-4" aria-hidden="true" />
          Perbesar
        </span>
      </button>
      <figcaption className="space-y-1 px-5 py-4 text-base">
        <p className="text-foreground">{gambar.keterangan}</p>
        <GambarSumber gambar={gambar} />
      </figcaption>
      {preview && <GambarPreview gambar={gambar} onClose={tutup} />}
    </figure>
  );
}

function IsiPenjelasan({ penjelasan }: { penjelasan: Penjelasan }) {
  const { konten, gambar } = penjelasan;
  return (
    <div className="space-y-10">
      <p className="text-lg leading-relaxed text-foreground">{konten.ringkasan}</p>

      <ol className="space-y-8">
        {konten.langkah.map((langkah, index) => (
          <li key={index} className="grid grid-cols-[2.5rem_1fr] gap-x-4">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-tint text-base font-bold tabular-nums text-primary-strong"
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-foreground">
                <span className="sr-only">Langkah {index + 1}: </span>
                {langkah.judul}
              </h3>
              <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-foreground">{langkah.isi}</p>
            </div>
          </li>
        ))}
      </ol>

      {gambar.length > 0 && (
        <section aria-labelledby="gambar-heading" className="space-y-4">
          <h3 id="gambar-heading" className="text-lg font-semibold text-foreground">
            Gambar pendukung
          </h3>
          {gambar.map((item) => (
            <GambarReferensi key={item.url} gambar={item} />
          ))}
        </section>
      )}

      <section aria-labelledby="contoh-heading">
        <h3 id="contoh-heading" className="text-lg font-semibold text-foreground">
          Contoh
        </h3>
        <ul className="mt-4 space-y-4">
          {konten.contoh.map((contoh, index) => (
            <li key={index} className="rounded-xl bg-primary-tint px-5 py-4">
              {contoh.umum && <p className="text-base font-semibold text-primary-strong">Contoh umum, bukan dari materi guru</p>}
              <p className="whitespace-pre-line text-base leading-relaxed text-foreground">{contoh.isi}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cek-heading">
        <h3 id="cek-heading" className="text-lg font-semibold text-foreground">
          Cek pemahaman
        </h3>
        <p className="mt-1 text-base text-muted">Jawab dulu di kepala, lalu buka jawabannya.</p>
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {konten.pertanyaan.map((item, index) => (
            <li key={index}>
              <details className="group">
                <summary className="focus-ring flex min-h-12 cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 text-base font-semibold text-foreground hover:bg-soft [&::-webkit-details-marker]:hidden">
                  <span>{item.pertanyaan}</span>
                  <span className="shrink-0 text-primary-strong group-open:hidden">Lihat jawaban</span>
                  <span className="hidden shrink-0 text-primary-strong group-open:inline">Tutup</span>
                </summary>
                <p className="whitespace-pre-line px-5 pb-4 text-base leading-relaxed text-foreground">{item.jawaban}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-base text-muted">
        {penjelasan.mirip
          ? "Penjelasan ini disusun AI dari materi guru untuk siswa dengan profil belajar yang paling mirip dengan Anda. Hasilnya bisa berubah jika "
          : "Penjelasan ini disusun AI dari materi guru dan profil belajar Anda. Hasilnya berubah jika "}
        <Link href="/siswa/profil" className="focus-ring rounded font-semibold text-primary-strong underline-offset-2 hover:underline">
          profil belajar
        </Link>{" "}
        diubah.
      </p>
    </div>
  );
}

interface PenjelasanPanelProps {
  materiId: string;
  index: number;
  topik: MateriTopik;
}

export function PenjelasanPanel({ materiId, index, topik }: PenjelasanPanelProps) {
  const { state, retry } = useResource<{ penjelasan: Penjelasan }>(
    `/api/siswa/materi/${materiId}/penjelasan`,
    "Penjelasan belum bisa disusun",
    JSON.stringify({ topik: index }),
  );

  return (
    <article aria-labelledby="topik-heading" className="min-w-0">
      <p className="text-base font-semibold text-primary-strong">Topik {index + 1}</p>
      <h2 id="topik-heading" className="mt-1 break-words text-2xl font-bold leading-tight tracking-[-0.01em] text-foreground">
        {topik.judul}
      </h2>
      <div className="mt-6">
        {state.status === "loading" && (
          <div aria-busy="true" className="space-y-4">
            <p role="status" className="text-base text-muted">
              Menyiapkan penjelasan sesuai profil Anda. Penjelasan pertama bisa butuh setengah menit.
            </p>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
        {state.status === "error" && (
          <LoadError title="Penjelasan belum bisa disusun" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
        )}
        {state.status === "ready" && <IsiPenjelasan penjelasan={state.data.penjelasan} />}
      </div>
    </article>
  );
}
