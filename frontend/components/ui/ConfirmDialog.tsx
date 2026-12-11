"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";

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
  onConfirm?: () => void;
  onCancel: () => void;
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
  onConfirm,
  onCancel,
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
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-md border border-border bg-card p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]"
      >
        <h2 id={titleId} className="text-xl font-bold text-foreground">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-base leading-6 text-muted">
          {description}
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            autoFocus
            className={`${onConfirm ? "btn-outline" : "btn-primary"} w-full sm:w-auto`}
          >
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`${tone === "danger" ? "btn-danger" : "btn-primary"} w-full sm:w-auto`}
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
