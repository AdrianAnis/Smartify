"use client";

import { useEffect, useId, useRef } from "react";
import { usePathname } from "next/navigation";
import { IconAssistant } from "@/components/icons/SmartifyIcons";
import { Sheet } from "@/components/ui/Sheet";
import { quizIdFromPath } from "@/lib/asisten/context";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { AsistenPanel } from "./AsistenPanel";

interface AsistenLauncherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AsistenLauncher({ open, onOpenChange }: AsistenLauncherProps) {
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
            className="fixed inset-y-0 right-0 z-50 flex w-[400px] flex-col border-l border-border bg-card shadow-[-16px_0_40px_-24px_rgba(15,23,42,0.35)]"
          >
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
