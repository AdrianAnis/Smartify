"use client";

import { useId, useState, type FormEvent } from "react";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import { MAX_PDF_BYTES } from "@/lib/ai/pdf-file";
import { MATERI_JUDUL_MAX, type MateriGuruResponse } from "@/lib/materi/konten";

interface UnggahMateriDialogProps {
  kelasId: string;
  open: boolean;
  onClose: () => void;
  onUploaded: (data: MateriGuruResponse) => void;
}

type FieldErrors = Partial<Record<"judul" | "file" | "setuju", string>>;

function judulDariFile(name: string) {
  return name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim().slice(0, MATERI_JUDUL_MAX);
}

export function UnggahMateriDialog({ kelasId, open, onClose, onUploaded }: UnggahMateriDialogProps) {
  const baseId = useId();
  const [judul, setJudul] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [setuju, setSetuju] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setJudul("");
    setFile(null);
    setSetuju(false);
    setErrors({});
    setFormError("");
  };

  const close = () => {
    if (submitting) return;
    reset();
    onClose();
  };

  const pilihFile = (selected: File | null) => {
    setErrors((prev) => ({ ...prev, file: undefined }));
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.type !== "application/pdf" && !selected.name.toLowerCase().endsWith(".pdf")) {
      setFile(null);
      setErrors((prev) => ({ ...prev, file: "File harus berformat PDF." }));
      return;
    }
    if (selected.size > MAX_PDF_BYTES) {
      setFile(null);
      setErrors((prev) => ({ ...prev, file: "Ukuran file maksimal 10 MB." }));
      return;
    }
    setFile(selected);
    if (!judul.trim()) setJudul(judulDariFile(selected.name));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found: FieldErrors = {};
    if (!judul.trim()) found.judul = "Tulis judul materi.";
    if (!file) found.file = "Pilih file PDF materi.";
    if (!setuju) found.setuju = "Centang pernyataan ini sebelum mengunggah.";
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0 || !file) return;

    const body = new FormData();
    body.set("judul", judul.trim());
    body.set("file", file);
    body.set("tanpaDataPribadi", "ya");
    setSubmitting(true);
    try {
      const data = await requestJson<MateriGuruResponse>(`/api/kelas/${kelasId}/materi`, { method: "POST", body }, "Materi belum bisa diunggah");
      reset();
      onUploaded(data);
    } catch (err) {
      setFormError(errorMessage(err, "Materi belum bisa diunggah"));
    } finally {
      setSubmitting(false);
    }
  };

  const fieldId = (name: keyof FieldErrors) => `${baseId}-${name}`;
  const fieldError = (name: keyof FieldErrors) =>
    errors[name] ? (
      <p id={`${fieldId(name)}-error`} className="mt-2 text-base text-danger-text">
        {errors[name]}
      </p>
    ) : null;

  return (
    <FormDialog
      open={open}
      title="Unggah materi"
      description="Smartify membaca teks PDF, membaginya menjadi topik, lalu menjelaskan ulang untuk tiap siswa sesuai profil belajarnya."
      closeDisabled={submitting}
      onClose={close}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <label htmlFor={fieldId("file")} className="block text-base font-semibold text-foreground">
            File PDF
          </label>
          <p id={`${fieldId("file")}-hint`} className="mt-1 text-base text-muted">
            Maksimal 10 MB. PDF hasil scan belum bisa dibaca.
          </p>
          <input
            id={fieldId("file")}
            type="file"
            accept="application/pdf,.pdf"
            disabled={submitting}
            onChange={(e) => pilihFile(e.target.files?.[0] ?? null)}
            aria-invalid={Boolean(errors.file)}
            aria-describedby={[`${fieldId("file")}-hint`, errors.file ? `${fieldId("file")}-error` : ""].filter(Boolean).join(" ")}
            className="focus-ring mt-2 block w-full cursor-pointer rounded-md border border-field-line bg-card text-base text-foreground file:mr-4 file:min-h-12 file:cursor-pointer file:border-0 file:bg-primary-tint file:px-4 file:font-semibold file:text-primary-strong hover:border-primary disabled:cursor-not-allowed"
          />
          {fieldError("file")}
        </div>

        <div>
          <label htmlFor={fieldId("judul")} className="block text-base font-semibold text-foreground">
            Judul materi
          </label>
          <input
            id={fieldId("judul")}
            type="text"
            value={judul}
            disabled={submitting}
            onChange={(e) => {
              setJudul(e.target.value);
              if (errors.judul) setErrors((prev) => ({ ...prev, judul: undefined }));
            }}
            maxLength={MATERI_JUDUL_MAX}
            autoComplete="off"
            placeholder="Contoh: Sistem Peredaran Darah"
            aria-invalid={Boolean(errors.judul)}
            aria-describedby={errors.judul ? `${fieldId("judul")}-error` : undefined}
            className="field-input mt-2 px-4"
          />
          {fieldError("judul")}
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-base text-foreground">
            <input
              type="checkbox"
              checked={setuju}
              disabled={submitting}
              onChange={(e) => {
                setSetuju(e.target.checked);
                if (errors.setuju) setErrors((prev) => ({ ...prev, setuju: undefined }));
              }}
              aria-invalid={Boolean(errors.setuju)}
              aria-describedby={errors.setuju ? `${fieldId("setuju")}-error` : undefined}
              className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-primary-strong"
            />
            <span>Materi ini tidak berisi data pribadi siswa, seperti nama, nilai, atau nomor kontak.</span>
          </label>
          {fieldError("setuju")}
        </div>

        {formError && (
          <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} disabled={submitting} className="btn-outline w-full sm:w-auto">
            Batal
          </button>
          <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
            {submitting ? "Membaca materi..." : "Unggah materi"}
          </button>
        </div>
        {submitting && (
          <p role="status" className="text-base text-muted">
            Menyusun topik dari materi. Biasanya selesai dalam setengah menit.
          </p>
        )}
      </form>
    </FormDialog>
  );
}
