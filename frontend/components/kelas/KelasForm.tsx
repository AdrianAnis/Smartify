"use client";

import { useId, useState, type FormEvent } from "react";
import { NumberField } from "@/components/ui/NumberField";
import { JENJANG, MAX_SISWA_PER_KELAS, defaultTahunAjaran, isTahunAjaran, type Jenjang } from "@/lib/kelas/rules";

export interface KelasFormValues {
  nama: string;
  jenjang: Jenjang;
  mata_pelajaran: string;
  tahun_ajaran: string;
  max_siswa: number;
}

interface KelasFormProps {
  initial?: KelasFormValues;
  jumlahSiswaAktif?: number;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (values: KelasFormValues) => Promise<string | null>;
  onCancel: () => void;
}

type FormState = Omit<KelasFormValues, "max_siswa"> & { max_siswa: number | null };
type FieldErrors = Partial<Record<keyof KelasFormValues, string>>;

function validate(values: FormState, minKapasitas: number): FieldErrors {
  const errors: FieldErrors = {};
  const nama = values.nama.trim();
  if (nama.length < 2) errors.nama = "Nama kelas minimal 2 karakter.";
  else if (nama.length > 100) errors.nama = "Nama kelas maksimal 100 karakter.";
  if (values.mata_pelajaran.trim().length > 100) errors.mata_pelajaran = "Mata pelajaran maksimal 100 karakter.";
  if (!isTahunAjaran(values.tahun_ajaran.trim())) errors.tahun_ajaran = "Tulis seperti 2026/2027, dengan tahun kedua satu tahun setelah tahun pertama.";
  if (values.max_siswa === null || values.max_siswa < 1 || values.max_siswa > MAX_SISWA_PER_KELAS) {
    errors.max_siswa = `Isi angka 1 sampai ${MAX_SISWA_PER_KELAS}.`;
  } else if (values.max_siswa < minKapasitas) {
    errors.max_siswa = `Kelas sudah punya ${minKapasitas} siswa aktif. Kapasitas tidak boleh lebih kecil.`;
  }
  return errors;
}

export function KelasForm({ initial, jumlahSiswaAktif = 0, submitLabel, submittingLabel, onSubmit, onCancel }: KelasFormProps) {
  const baseId = useId();
  const [values, setValues] = useState<FormState>(
    initial ?? { nama: "", jenjang: "SMA", mata_pelajaran: "", tahun_ajaran: defaultTahunAjaran(), max_siswa: MAX_SISWA_PER_KELAS },
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate(values, jumlahSiswaAktif);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0 || values.max_siswa === null) return;
    setSubmitting(true);
    const message = await onSubmit({
      ...values,
      max_siswa: values.max_siswa,
      nama: values.nama.trim(),
      mata_pelajaran: values.mata_pelajaran.trim(),
      tahun_ajaran: values.tahun_ajaran.trim(),
    });
    if (message) {
      setFormError(message);
      setSubmitting(false);
    }
  };

  const fieldId = (key: keyof KelasFormValues) => `${baseId}-${key}`;
  const describedBy = (key: keyof KelasFormValues, hint?: boolean) =>
    [hint ? `${fieldId(key)}-hint` : "", errors[key] ? `${fieldId(key)}-error` : ""].filter(Boolean).join(" ") || undefined;

  const fieldError = (name: keyof KelasFormValues) =>
    errors[name] ? (
      <p id={`${fieldId(name)}-error`} className="mt-2 text-base text-danger-text">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <label htmlFor={fieldId("nama")} className="block text-base font-semibold text-foreground">
          Nama kelas
        </label>
        <p id={`${fieldId("nama")}-hint`} className="mt-1 text-base text-muted">
          Nama yang dilihat siswa, misalnya XI IPA 2.
        </p>
        <input
          id={fieldId("nama")}
          type="text"
          value={values.nama}
          onChange={(e) => update("nama", e.target.value)}
          maxLength={100}
          autoComplete="off"
          aria-invalid={Boolean(errors.nama)}
          aria-describedby={describedBy("nama", true)}
          className="field-input mt-2 px-4"
        />
        {fieldError("nama")}
      </div>

      <fieldset>
        <legend className="text-base font-semibold text-foreground">Jenjang</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {JENJANG.map((jenjang) => {
            const checked = values.jenjang === jenjang;
            return (
              <label
                key={jenjang}
                className={`flex min-h-12 cursor-pointer items-center justify-center rounded-md border text-base font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                  checked ? "border-primary-strong bg-primary-tint text-primary-strong" : "border-field-line text-foreground hover:border-primary"
                }`}
              >
                <input
                  type="radio"
                  name={`${baseId}-jenjang`}
                  value={jenjang}
                  checked={checked}
                  onChange={() => update("jenjang", jenjang)}
                  className="sr-only"
                />
                {jenjang}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={fieldId("mata_pelajaran")} className="block text-base font-semibold text-foreground">
            Mata pelajaran <span className="font-normal text-muted">(opsional)</span>
          </label>
          <input
            id={fieldId("mata_pelajaran")}
            type="text"
            value={values.mata_pelajaran}
            onChange={(e) => update("mata_pelajaran", e.target.value)}
            maxLength={100}
            autoComplete="off"
            aria-invalid={Boolean(errors.mata_pelajaran)}
            aria-describedby={describedBy("mata_pelajaran")}
            className="field-input mt-2 px-4"
          />
          {fieldError("mata_pelajaran")}
        </div>
        <div>
          <label htmlFor={fieldId("tahun_ajaran")} className="block text-base font-semibold text-foreground">
            Tahun ajaran
          </label>
          <input
            id={fieldId("tahun_ajaran")}
            type="text"
            inputMode="numeric"
            value={values.tahun_ajaran}
            onChange={(e) => update("tahun_ajaran", e.target.value)}
            maxLength={9}
            placeholder="2026/2027"
            autoComplete="off"
            aria-invalid={Boolean(errors.tahun_ajaran)}
            aria-describedby={describedBy("tahun_ajaran")}
            className="field-input mt-2 px-4"
          />
          {fieldError("tahun_ajaran")}
        </div>
      </div>

      <div>
        <NumberField
          id={fieldId("max_siswa")}
          label="Kapasitas kelas"
          hint={
            jumlahSiswaAktif > 0
              ? `Saat ini ${jumlahSiswaAktif} siswa aktif. Isi ${jumlahSiswaAktif} sampai ${MAX_SISWA_PER_KELAS}.`
              : `Maksimal ${MAX_SISWA_PER_KELAS}. Siswa baru ditolak saat kelas penuh.`
          }
          value={values.max_siswa}
          onChange={(value) => update("max_siswa", value)}
          suffix="siswa"
          error={errors.max_siswa}
        />
      </div>

      {formError && (
        <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-outline w-full sm:w-auto">
          Batal
        </button>
        <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
