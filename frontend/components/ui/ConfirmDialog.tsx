"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DialogCloseButton } from "@/components/ui/DialogCloseButton";
import type { LucideIcon } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
  loading?: boolean;
  error?: string;
  tone?: "danger" | "primary";
  icon?: LucideIcon;
  onConfirm?: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  loadingLabel = "Memproses...",
  loading = false,
  error,
  tone = "danger",
  icon: Icon,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={`relative w-full max-w-md rounded-xl border border-border bg-card p-8 ${Icon ? "text-center" : ""}`}
      >
        <DialogCloseButton onClick={onCancel} disabled={loading} className="absolute right-3 top-3" />
        {Icon && (
          <span
            className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${
              tone === "danger" ? "bg-danger text-white" : "bg-primary text-white"
            }`}
          >
            <Icon className="h-9 w-9" aria-hidden="true" />
          </span>
        )}
        <h2 id={titleId} className={`text-xl font-bold text-foreground ${Icon ? "px-8" : "pr-8"}`}>
          {title}
        </h2>
        <p id={descriptionId} className="mt-3 text-base leading-6 text-muted">
          {description}
        </p>
        {children}
        {error && (
          <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {error}
          </p>
        )}
        <div className={`mt-8 flex flex-col-reverse gap-3 sm:flex-row ${Icon ? "sm:justify-center" : "sm:justify-end"}`}>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            autoFocus={!children}
            className={`${onConfirm ? "btn-outline" : "btn-primary"} w-full ${Icon ? "sm:flex-1" : "sm:w-auto"}`}
          >
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`${tone === "danger" ? "btn-danger" : "btn-primary"} w-full ${Icon ? "sm:flex-1" : "sm:w-auto"}`}
            >
              {loading ? loadingLabel : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
