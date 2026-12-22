"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KelasForm, type KelasFormValues } from "@/components/kelas/KelasForm";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, postJson } from "@/lib/api/client";

export function BuatKelasDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: KelasFormValues) => {
    setSubmitting(true);
    try {
      const created = await postJson<{ id: string }>("/api/kelas", values, "Kelas belum bisa dibuat");
      router.push(`/dashboard/kelas/${created.id}`);
      return null;
    } catch (err) {
      setSubmitting(false);
      return errorMessage(err, "Kelas belum bisa dibuat");
    }
  };

  return (
    <FormDialog
      open={open}
      title="Buat kelas"
      closeDisabled={submitting}
      onClose={onClose}
    >
      <KelasForm submitLabel="Buat kelas" submittingLabel="Membuat kelas..." onSubmit={handleSubmit} onCancel={onClose} />
    </FormDialog>
  );
}
