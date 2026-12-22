"use client";

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { MinusIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import { DialogCloseButton } from "@/components/ui/DialogCloseButton";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import type { GambarPenjelasan } from "@/lib/materi/konten";

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const LANGKAH_ZOOM = 0.5;

interface Titik {
  x: number;
  y: number;
}

function batas(nilai: number, min: number, max: number) {
  return Math.min(max, Math.max(min, nilai));
}

function jarak(a: Titik, b: Titik) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const TOMBOL_CLASS =
  "focus-ring inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-soft active:bg-soft disabled:cursor-not-allowed disabled:opacity-40";

export function GambarSumber({ gambar }: { gambar: GambarPenjelasan }) {
  return (
    <p className="text-muted">
      <a
        href={gambar.sumberUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="focus-ring rounded font-semibold text-primary-strong underline-offset-2 hover:underline"
      >
        {gambar.judulSumber}
      </a>
      , oleh {withoutTrailingPeriod(gambar.penulis)}. Lisensi {gambar.lisensi}, dari Wikimedia Commons.
    </p>
  );
}

export function GambarPreview({ gambar, onClose }: { gambar: GambarPenjelasan; onClose: () => void }) {
  const titleId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Titik>());
  const pinch = useRef<{ jarak: number; zoom: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [geser, setGeser] = useState<Titik>({ x: 0, y: 0 });
  const [menyeret, setMenyeret] = useState(false);

  const batasiGeser = useCallback((titik: Titik, skala: number): Titik => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || skala <= 1) return { x: 0, y: 0 };
    const maxX = ((skala - 1) * rect.width) / 2;
    const maxY = ((skala - 1) * rect.height) / 2;
    return { x: batas(titik.x, -maxX, maxX), y: batas(titik.y, -maxY, maxY) };
  }, []);

  const aturZoom = useCallback(
    (berikut: number) => {
      const skala = batas(berikut, MIN_ZOOM, MAX_ZOOM);
      setZoom(skala);
      setGeser((prev) => batasiGeser(prev, skala));
    },
    [batasiGeser],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "+" || event.key === "=") aturZoom(zoom + LANGKAH_ZOOM);
      else if (event.key === "-") aturZoom(zoom - LANGKAH_ZOOM);
      else if (event.key === "0") aturZoom(1);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, aturZoom, zoom]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      setZoom((prev) => {
        const skala = batas(prev * (event.deltaY < 0 ? 1.15 : 1 / 1.15), MIN_ZOOM, MAX_ZOOM);
        setGeser((titik) => batasiGeser(titik, skala));
        return skala;
      });
    };
    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [batasiGeser]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { jarak: jarak(a, b), zoom };
    }
    setMenyeret(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const sebelumnya = pointers.current.get(event.pointerId);
    if (!sebelumnya) return;
    const sekarang = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, sekarang);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      aturZoom((pinch.current.zoom * jarak(a, b)) / pinch.current.jarak);
      return;
    }
    if (zoom > 1) {
      setGeser((prev) => batasiGeser({ x: prev.x + sekarang.x - sebelumnya.x, y: prev.y + sekarang.y - sebelumnya.y }, zoom));
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setMenyeret(false);
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-[80] flex flex-col bg-card">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 sm:px-5">
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-base font-semibold text-foreground">
          {gambar.judulSumber}
        </h2>
        <div role="group" aria-label="Perbesar atau perkecil gambar" className="flex items-center">
          <button type="button" onClick={() => aturZoom(zoom - LANGKAH_ZOOM)} disabled={zoom <= MIN_ZOOM} aria-label="Perkecil" title="Perkecil" className={TOMBOL_CLASS}>
            <MinusIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <span aria-live="polite" className="w-14 text-center text-sm font-semibold tabular-nums text-foreground">
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" onClick={() => aturZoom(zoom + LANGKAH_ZOOM)} disabled={zoom >= MAX_ZOOM} aria-label="Perbesar" title="Perbesar" className={TOMBOL_CLASS}>
            <PlusIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => aturZoom(1)} disabled={zoom === 1} aria-label="Ukuran awal" title="Ukuran awal" className={TOMBOL_CLASS}>
            <RotateCcwIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <DialogCloseButton onClick={onClose} autoFocus />
      </div>

      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => aturZoom(zoom > 1 ? 1 : 2.5)}
        className={`relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-soft ${zoom > 1 ? (menyeret ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"}`}
      >
        <div
          className={`absolute inset-0 ${menyeret ? "" : "transition-transform duration-150 motion-reduce:transition-none"}`}
          style={{ transform: `translate(${geser.x}px, ${geser.y}px) scale(${zoom})` }}
        >
          <Image src={gambar.url} alt={gambar.keterangan} fill sizes="100vw" draggable={false} className="object-contain p-4" />
        </div>
      </div>

      <div className="max-h-[35dvh] shrink-0 space-y-1 overflow-y-auto border-t border-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-base">
        <p className="text-foreground">{gambar.keterangan}</p>
        <GambarSumber gambar={gambar} />
        <p className="text-sm text-muted">Cubit, gulir, atau ketuk dua kali untuk memperbesar. Seret untuk menggeser gambar.</p>
      </div>
    </div>,
    document.body,
  );
}
