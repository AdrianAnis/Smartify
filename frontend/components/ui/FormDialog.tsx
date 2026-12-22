"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DialogCloseButton } from "@/components/ui/DialogCloseButton";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface FormDialogProps {
  open: boolean;
  title: string;
  description?: string;
  closeDisabled?: boolean;
  onClose: () => void;
  size?: "md" | "lg";
  children: ReactNode;
}

export function FormDialog({ open, title, description, closeDisabled = false, onClose, size = "md", children }: FormDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef({ onClose, closeDisabled });

  useEffect(() => {
    closeRef.current = { onClose, closeDisabled };
  }, [onClose, closeDisabled]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>("input, select, textarea") ?? panel?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closeRef.current.closeDisabled) {
        closeRef.current.onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={`flex max-h-[92dvh] w-full ${size === "lg" ? "max-w-4xl" : "max-w-xl"} flex-col rounded-t-xl border border-border bg-card pb-[env(safe-area-inset-bottom)] sm:rounded-xl`}
      >
        <div className="flex shrink-0 items-start gap-3 py-4 pl-5 pr-3 sm:py-6 sm:pl-8 sm:pr-5">
          <div className="min-w-0 flex-1 pt-2">
            <h2 id={titleId} className="text-xl font-bold text-foreground">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-2 text-base text-muted">
                {description}
              </p>
            )}
          </div>
          <DialogCloseButton onClick={onClose} disabled={closeDisabled} />
        </div>
        <div className="overflow-y-auto px-5 pb-6 pt-2 sm:px-8 sm:pb-8">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
