"use client";

import type { KelasSummary } from "@/lib/kelas/types";

interface KelasPickerProps {
  id: string;
  kelas: KelasSummary[];
  value: string;
  onChange: (value: string) => void;
}

export function KelasPicker({ id, kelas, value, onChange }: KelasPickerProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-base font-semibold text-foreground">
        Untuk kelas
      </label>
      <p id={`${id}-hint`} className="-mt-1 mb-2 text-base text-muted">
        {value
          ? "Kuis muncul di halaman kelas siswa. Anda tidak perlu mengirim tautan."
          : "Tanpa kelas, Anda membagikan tautan atau QR kuis sendiri seperti biasa."}
      </p>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={`${id}-hint`}
        className="field-input cursor-pointer px-4"
      >
        <option value="">Tanpa kelas, bagikan tautan sendiri</option>
        {kelas.map((item) => (
          <option key={item.id} value={item.id}>
            {item.nama} ({item.jumlahSiswa} siswa)
          </option>
        ))}
      </select>
    </div>
  );
}
