"use client";

import { useState } from "react";
import { KelasForm, type KelasFormValues } from "@/components/kelas/KelasForm";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import { JENJANG, type Jenjang } from "@/lib/kelas/rules";
import type { KelasSummary } from "@/lib/kelas/types";

function toJenjang(value: string): Jenjang {
  return (JENJANG as readonly string[]).includes(value) ? (value as Jenjang) : "SMA";
}

interface UbahKelasDialogProps {
  kelas: KelasSummary;
  open: boolean;
  onClose: () => void;
  onSaved: (kelas: KelasSummary) => void;
}

export function UbahKelasDialog({ kelas, open, onClose, onSaved }: UbahKelasDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: KelasFormValues) => {
    setSubmitting(true);
    try {
      const result = await requestJson<{ kelas: KelasSummary }>(
        `/api/kelas/${kelas.id}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) },
        "Perubahan belum tersimpan",
      );
      setSubmitting(false);
      onSaved(result.kelas);
      return null;
    } catch (err) {
      setSubmitting(false);
      return errorMessage(err, "Perubahan belum tersimpan");
    }
  };

  return (
    <FormDialog
      open={open}
      title="Ubah data kelas"
      description="Kode kelas dan anggota tidak berubah."
      closeDisabled={submitting}
      onClose={onClose}
    >
      <KelasForm
        initial={{
          nama: kelas.nama,
          jenjang: toJenjang(kelas.jenjang),
          mata_pelajaran: kelas.mataPelajaran ?? "",
          tahun_ajaran: kelas.tahunAjaran,
          max_siswa: kelas.maxSiswa,
        }}
        jumlahSiswaAktif={kelas.jumlahSiswa}
        submitLabel="Simpan perubahan"
        submittingLabel="Menyimpan..."
        onSubmit={handleSubmit}
        onCancel={onClose}
      />
    </FormDialog>
  );
}
