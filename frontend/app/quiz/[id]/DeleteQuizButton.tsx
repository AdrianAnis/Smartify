"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface Props {
  id: string;
  judul: string;
  status: string;
}

const UNDELETABLE_STATUSES = ["waiting", "ongoing"];

export function DeleteQuizButton({ id, judul, status }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canDelete = !UNDELETABLE_STATUSES.includes(status);
  if (!canDelete) return null;

  const handleDelete = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/quiz/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.replace("/dashboard/kuis");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kuis");
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="btn-outline w-full border-danger-text text-danger-text hover:border-danger-text hover:bg-danger-subtle sm:w-auto"
      >
        Hapus kuis ini
      </button>

      <ConfirmDialog
        open={open}
        title="Hapus kuis?"
        description={`Kuis "${judul}" beserta semua soal, kunci, dan penjelasannya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus kuis"
        loadingLabel="Menghapus..."
        loading={loading}
        error={error}
        onConfirm={handleDelete}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
