"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { RotateCw } from "lucide-react";
import { DialogCloseButton } from "@/components/ui/DialogCloseButton";
import { previewPhoto } from "@/lib/quiz/compress-photo";
import { FULL_CROP, isFullCrop, moveCrop, nextRotation, resizeCrop, type CropCorner, type CropRect, type Rotation } from "@/lib/quiz/crop";

interface PhotoCropperProps {
  file: File;
  position: number;
  total: number;
  busy: boolean;
  onApply: (crop: CropRect, rotation: Rotation) => void;
  onSkip: () => void;
}

interface Preview {
  url: string;
  width: number;
  height: number;
}

type DragMode = "move" | CropCorner;

interface Drag {
  mode: DragMode;
  startX: number;
  startY: number;
  boxWidth: number;
  boxHeight: number;
  origin: CropRect;
}

const KEY_STEP = 0.02;

const KEY_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

const CORNERS: { corner: CropCorner; label: string; className: string }[] = [
  { corner: "nw", label: "kiri atas", className: "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize" },
  { corner: "ne", label: "kanan atas", className: "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize" },
  { corner: "sw", label: "kiri bawah", className: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize" },
  { corner: "se", label: "kanan bawah", className: "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize" },
];

const percent = (value: number) => `${value * 100}%`;

export function PhotoCropper({ file, position, total, busy, onApply, onSkip }: PhotoCropperProps) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failed, setFailed] = useState(false);
  const [rect, setRect] = useState<CropRect>(FULL_CROP);
  const [rotation, setRotation] = useState<Rotation>(0);

  useEffect(() => {
    let cancelled = false;
    let createdUrl = "";
    previewPhoto(file, rotation)
      .then((result) => {
        createdUrl = result.url;
        if (cancelled) URL.revokeObjectURL(result.url);
        else setPreview(result);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file, rotation]);

  const rotate = () => {
    setRect(FULL_CROP);
    setRotation(nextRotation);
  };

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onSkip();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [busy, onSkip]);

  const beginDrag = (event: PointerEvent<HTMLElement>, mode: DragMode) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      boxWidth: box.width,
      boxHeight: box.height,
      origin: rect,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (event.clientX - drag.startX) / drag.boxWidth;
    const dy = (event.clientY - drag.startY) / drag.boxHeight;
    setRect(drag.mode === "move" ? moveCrop(drag.origin, dx, dy) : resizeCrop(drag.origin, drag.mode, dx, dy));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleKeys = (event: KeyboardEvent<HTMLElement>, mode: DragMode) => {
    const delta = KEY_DELTAS[event.key];
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const [dx, dy] = delta;
    setRect((current) => (mode === "move" ? moveCrop(current, dx, dy) : resizeCrop(current, mode, dx, dy)));
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[94dvh] w-full max-w-2xl flex-col rounded-t-xl border border-border bg-card sm:rounded-xl"
      >
        <div className="flex shrink-0 items-start gap-3 pl-5 pr-3 pt-5 sm:pl-6">
          <div className="min-w-0 flex-1">
            <p className="text-base text-muted">
              Foto {position} dari {total}
            </p>
            <h2 id={titleId} className="mt-1 text-xl font-bold text-foreground">
              Potong foto
            </h2>
            <p className="mt-1 text-base text-muted">Geser kotak atau tarik sudutnya sampai hanya halaman buku yang terlihat.</p>
          </div>
          <DialogCloseButton onClick={onSkip} disabled={busy} />
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-5 py-4 sm:px-6">
          <div className="flex min-h-48 items-center justify-center rounded-xl bg-soft p-4 sm:p-5">
            {failed ? (
              <p role="alert" className="text-base text-danger-text">
                Foto ini tidak bisa dibuka. Buang, lalu pilih foto lain.
              </p>
            ) : !preview ? (
              <p role="status" className="text-base text-muted">
                Menyiapkan foto...
              </p>
            ) : (
              <div ref={boxRef} className="relative inline-block touch-none select-none">
                <Image
                  src={preview.url}
                  alt="Foto yang akan dipotong"
                  width={preview.width}
                  height={preview.height}
                  unoptimized
                  draggable={false}
                  className="block h-auto max-h-[42dvh] w-auto max-w-full sm:max-h-[52dvh]"
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bg-slate-900/60" style={{ height: percent(rect.y) }} />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-900/60"
                  style={{ height: percent(1 - rect.y - rect.height) }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 bg-slate-900/60"
                  style={{ top: percent(rect.y), height: percent(rect.height), width: percent(rect.x) }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bg-slate-900/60"
                  style={{ top: percent(rect.y), height: percent(rect.height), width: percent(1 - rect.x - rect.width) }}
                />
                <div
                  role="group"
                  tabIndex={0}
                  aria-label="Area yang dipakai. Tekan tombol panah untuk menggeser."
                  onPointerDown={(event) => beginDrag(event, "move")}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(event) => handleKeys(event, "move")}
                  className="focus-ring absolute cursor-move border-2 border-white"
                  style={{ left: percent(rect.x), top: percent(rect.y), width: percent(rect.width), height: percent(rect.height) }}
                >
                  {CORNERS.map(({ corner, label, className }) => (
                    <button
                      key={corner}
                      type="button"
                      aria-label={`Tarik sudut ${label}. Tekan tombol panah untuk mengatur.`}
                      onPointerDown={(event) => beginDrag(event, corner)}
                      onKeyDown={(event) => handleKeys(event, corner)}
                      className={`focus-ring absolute flex h-11 w-11 touch-none items-center justify-center ${className}`}
                    >
                      <span className="h-5 w-5 rounded-full border-2 border-primary bg-white" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button type="button" onClick={rotate} disabled={busy || !preview} className="btn-outline mt-3 w-full gap-2 sm:w-auto">
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            Putar foto
          </button>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={() => onApply(rect, rotation)}
            disabled={busy || !preview}
            className="btn-primary w-full sm:order-last sm:w-auto"
          >
            {busy ? "Menyimpan..." : "Pakai foto ini"}
          </button>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button type="button" onClick={onSkip} disabled={busy} className="btn-outline">
              Buang foto
            </button>
            <button type="button" onClick={() => setRect(FULL_CROP)} disabled={busy || isFullCrop(rect)} className="btn-outline">
              Atur ulang
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
