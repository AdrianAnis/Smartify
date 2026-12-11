"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { usePathname } from "next/navigation";
import { IconAssistant } from "@/components/icons/SmartifyIcons";
import { Sheet } from "@/components/ui/Sheet";
import { quizIdFromPath } from "@/lib/asisten/context";
import {
  ASISTEN_KEYBOARD_STEP,
  ASISTEN_MAX_WIDTH,
  ASISTEN_MIN_WIDTH,
  clampAsistenWidth,
} from "@/lib/asisten/layout";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { AsistenPanel } from "./AsistenPanel";

interface AsistenLauncherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  width: number;
  onWidthChange: (width: number) => void;
  onResizingChange: (resizing: boolean) => void;
}

export function AsistenLauncher({ open, onOpenChange, width, onWidthChange, onResizingChange }: AsistenLauncherProps) {
  const pathname = usePathname();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const kuisId = quizIdFromPath(pathname);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const titleId = useId();

  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    } else if (wasOpen.current) {
      triggerRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open, desktop]);

  const close = () => onOpenChange(false);

  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    onResizingChange(true);
  };
  const resize = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    onWidthChange(clampAsistenWidth(window.innerWidth - event.clientX, window.innerWidth));
  };
  const endResize = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    onResizingChange(false);
  };
  const resizeWithKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowLeft" ? ASISTEN_KEYBOARD_STEP : event.key === "ArrowRight" ? -ASISTEN_KEYBOARD_STEP : 0;
    if (event.key === "Home") onWidthChange(clampAsistenWidth(ASISTEN_MAX_WIDTH, window.innerWidth));
    else if (event.key === "End") onWidthChange(ASISTEN_MIN_WIDTH);
    else if (step !== 0) onWidthChange(clampAsistenWidth(width + step, window.innerWidth));
    else return;
    event.preventDefault();
  };
  const panel = <AsistenPanel key={kuisId ?? "umum"} kuisId={kuisId} onNavigate={close} />;

  return (
    <>
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => onOpenChange(true)}
          aria-haspopup="dialog"
          className="focus-ring fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-md border border-primary-strong bg-primary-strong px-4 text-base font-semibold text-primary-foreground shadow-[0_12px_28px_-12px_rgba(15,74,110,0.6)] transition-colors hover:bg-[#0f4a6e] lg:bottom-6 lg:right-6"
        >
          <IconAssistant className="h-5 w-5" aria-hidden="true" />
          Asisten
        </button>
      )}

      {desktop ? (
        open && (
          <aside
            aria-labelledby={titleId}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
            }}
            className="fixed inset-y-0 right-0 z-50 flex w-[var(--asisten-w)] flex-col border-l border-border bg-card"
          >
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Ubah lebar panel asisten"
              aria-valuemin={ASISTEN_MIN_WIDTH}
              aria-valuemax={ASISTEN_MAX_WIDTH}
              aria-valuenow={width}
              tabIndex={0}
              onPointerDown={startResize}
              onPointerMove={resize}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              onKeyDown={resizeWithKeyboard}
              className="focus-ring absolute inset-y-0 -left-1.5 z-10 w-3 cursor-col-resize touch-none transition-colors hover:bg-primary/20 focus-visible:bg-primary/20"
            />
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
              <h2 id={titleId} className="text-lg font-bold text-foreground">
                Asisten AI
              </h2>
              <button ref={closeRef} type="button" onClick={close} className="btn-outline px-5">
                Tutup
              </button>
            </div>
            <div className="min-h-0 flex-1">{panel}</div>
          </aside>
        )
      ) : (
        <Sheet open={open} title="Asisten AI" onClose={close} tall>
          {panel}
        </Sheet>
      )}
    </>
  );
}
