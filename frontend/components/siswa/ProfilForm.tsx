"use client";

import { useId, useState, type FormEvent } from "react";
import { PilihanTag } from "@/components/siswa/PilihanTag";
import { TentangDiriField } from "@/components/siswa/TentangDiriField";
import { ChoiceCard } from "@/components/ui/ChoiceCard";
import {
  MAX_HOBI,
  MAX_MAPEL_FAVORIT,
  SARAN_HOBI,
  SARAN_MAPEL,
  TINGKAT_BACAAN,
  TINGKAT_BACAAN_LABELS,
  type ProfilInput,
} from "@/lib/kelas/profil";

interface ProfilFormProps {
  initial: ProfilInput;
  onSubmit: (values: ProfilInput) => Promise<string | null>;
}

export function ProfilForm({ initial, onSubmit }: ProfilFormProps) {
  const baseId = useId();
  const [values, setValues] = useState<ProfilInput>(initial);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);
    const message = await onSubmit({ ...values, tentang_diri: values.tentang_diri.trim() });
    setSubmitting(false);
    if (message) setFormError(message);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-10">
      <section>
        <h3 id={`${baseId}-hobi`} className="text-lg font-semibold text-foreground">
          Hobi
        </h3>
        <p className="mt-1 text-base text-muted">Contoh soal dan penjelasan bisa memakai hobi ini.</p>
        <div className="mt-4">
          <PilihanTag
            id={`${baseId}-hobi-pilihan`}
            labelledBy={`${baseId}-hobi`}
            options={SARAN_HOBI}
            value={values.hobi}
            max={MAX_HOBI}
            onChange={(hobi) => setValues((prev) => ({ ...prev, hobi }))}
            customLabel="Hobi lain"
          />
        </div>
      </section>

      <section>
        <h3 id={`${baseId}-mapel`} className="text-lg font-semibold text-foreground">
          Pelajaran favorit
        </h3>
        <div className="mt-4">
          <PilihanTag
            id={`${baseId}-mapel-pilihan`}
            labelledBy={`${baseId}-mapel`}
            options={SARAN_MAPEL}
            value={values.mapel_favorit}
            max={MAX_MAPEL_FAVORIT}
            onChange={(mapel_favorit) => setValues((prev) => ({ ...prev, mapel_favorit }))}
            customLabel="Pelajaran lain"
          />
        </div>
      </section>

      <section>
        <label htmlFor={`${baseId}-tentang`} className="block text-lg font-semibold text-foreground">
          Tentang Anda
        </label>
        <div className="mt-1">
          <TentangDiriField
            id={`${baseId}-tentang`}
            value={values.tentang_diri}
            onChange={(tentang_diri) => setValues((prev) => ({ ...prev, tentang_diri }))}
          />
        </div>
      </section>

      <fieldset>
        <legend className="text-lg font-semibold text-foreground">Gaya bahasa penjelasan</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {TINGKAT_BACAAN.map((value) => (
            <ChoiceCard
              key={value}
              name={`${baseId}-tingkat-bacaan`}
              value={value}
              checked={values.tingkat_bacaan === value}
              onSelect={() => setValues((prev) => ({ ...prev, tingkat_bacaan: value }))}
              title={TINGKAT_BACAAN_LABELS[value].title}
              description={TINGKAT_BACAAN_LABELS[value].description}
            />
          ))}
        </div>
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
          {formError}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
        {submitting ? "Menyimpan..." : "Simpan profil belajar"}
      </button>
    </form>
  );
}
