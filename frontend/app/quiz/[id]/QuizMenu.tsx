"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { EllipsisVerticalIcon, Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useDismissable } from "@/lib/hooks/use-dismissable";
import { QUIZ_TITLE_MAX_LENGTH } from "@/lib/quiz/editable";
import { readJson } from "@/lib/api/client";

interface Props {
  id: string;
  judul: string;
  status: string;
  onRenamed: (judul: string) => void;
}

const UNDELETABLE_STATUSES = ["waiting", "ongoing"];

const ITEM_CLASS = "focus-ring flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-base font-semibold transition-colors";

export function QuizMenu({ id, judul, status, onRenamed }: Props) {
  const router = useRouter();
  const menuId = useId();
  const inputId = useId();
  const { open, setOpen, containerRef, buttonRef } = useDismissable();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [name, setName] = useState(judul);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canDelete = !UNDELETABLE_STATUSES.includes(status);

  const openDialog = (next: "rename" | "delete") => {
    setOpen(false);
    setError("");
    setName(judul);
    setDialog(next);
  };

  const request = async (init: RequestInit, fallback: string, onSuccess: () => void) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/quiz/${id}`, init);
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setLoading(false);
    }
  };

  const handleRename = () => {
    const next = name.trim();
    if (!next) {
      setError("Judul kuis tidak boleh kosong.");
      return;
    }
    void request(
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ judul: next }) },
      "Gagal mengganti nama kuis",
      () => {
        onRenamed(next);
        setDialog(null);
      },
    );
  };

  const handleDelete = () => void request({ method: "DELETE" }, "Gagal menghapus kuis", () => router.replace("/dashboard/kuis"));

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Pengaturan kuis"
        className="focus-ring flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-input hover:text-foreground"
      >
        <EllipsisVerticalIcon className="h-6 w-6" aria-hidden="true" />
      </button>

      {open && (
        <div id={menuId} className="absolute right-0 top-full z-30 mt-2 w-56 rounded-xl border border-border bg-card p-2 sm:left-0 sm:right-auto">
          <button type="button" onClick={() => openDialog("rename")} className={`${ITEM_CLASS} text-foreground hover:bg-soft`}>
            <Pencil className="h-5 w-5" aria-hidden="true" />
            Ganti nama kuis
          </button>
          {canDelete && (
            <button type="button" onClick={() => openDialog("delete")} className={`${ITEM_CLASS} text-danger-text hover:bg-danger-subtle`}>
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              Hapus kuis
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={dialog === "rename"}
        tone="primary"
        title="Ganti nama kuis"
        description="Nama ini tampil di daftar kuis, ruang tunggu, dan naskah soal."
        confirmLabel="Simpan"
        loadingLabel="Menyimpan..."
        loading={loading}
        error={error}
        onConfirm={handleRename}
        onCancel={() => setDialog(null)}
      >
        <label htmlFor={inputId} className="sr-only">
          Nama kuis
        </label>
        <input
          id={inputId}
          value={name}
          autoFocus
          maxLength={QUIZ_TITLE_MAX_LENGTH}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !loading) handleRename();
          }}
          className="field-input mt-5"
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "delete"}
        title="Hapus kuis?"
        description={`Kuis "${judul}" beserta semua soal, kunci, penjelasan, dan hasil siswa akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus kuis"
        loadingLabel="Menghapus..."
        loading={loading}
        error={error}
        onConfirm={handleDelete}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}
