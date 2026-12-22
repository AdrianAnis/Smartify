"use client";

import { useState } from "react";
import { GabungKelasForm } from "@/components/siswa/GabungKelasForm";
import { FormDialog } from "@/components/ui/FormDialog";

export function GabungKelasButton({ onRequested, className = "" }: { onRequested?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`btn-primary ${className}`}>
        Gabung kelas
      </button>
      <FormDialog
        open={open}
        title="Gabung kelas"
        description="Masukkan kode 6 karakter dari guru, atau pindai QR kelas. Guru akan menyetujui permintaan Anda."
        onClose={() => setOpen(false)}
      >
        {open && (
          <GabungKelasForm
            onCancel={() => setOpen(false)}
            onRequested={() => {
              setOpen(false);
              onRequested?.();
            }}
          />
        )}
      </FormDialog>
    </>
  );
}
