"use client";

import { MAX_TENTANG_DIRI } from "@/lib/kelas/profil";

interface TentangDiriFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  labelledBy?: string;
}

export function TentangDiriField({ id, value, onChange, labelledBy }: TentangDiriFieldProps) {
  return (
    <div>
      <p id={`${id}-hint`} className="text-base text-muted">
        Misalnya cita-cita, tempat tinggal, kegiatan sehari-hari, atau cara belajar yang paling cocok untuk Anda.
      </p>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_TENTANG_DIRI}
        rows={5}
        aria-labelledby={labelledBy}
        aria-describedby={`${id}-hint ${id}-count`}
        className="field-input mt-3 min-h-36 resize-y px-4 py-3"
      />
      <p id={`${id}-count`} className="mt-2 text-right text-sm tabular-nums text-muted">
        {value.length}/{MAX_TENTANG_DIRI}
      </p>
    </div>
  );
}
