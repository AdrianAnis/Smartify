"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, postJson } from "@/lib/api/client";
import { KODE_GABUNG_LENGTH, isKodeGabung, normalizeKodeGabung } from "@/lib/kelas/rules";

interface GabungResult {
  id: string;
  status: "aktif" | "menunggu";
}

interface GabungKelasFormProps {
  initialKode?: string;
  submitLabel?: string;
  onRequested?: () => void;
  onCancel?: () => void;
}

export function GabungKelasForm({ initialKode = "", submitLabel = "Kirim permintaan", onRequested, onCancel }: GabungKelasFormProps) {
  const router = useRouter();
  const inputId = useId();
  const [kode, setKode] = useState(normalizeKodeGabung(initialKode).slice(0, KODE_GABUNG_LENGTH));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeKodeGabung(kode);
    if (!isKodeGabung(normalized)) {
      setError("Kode kelas terdiri dari 6 huruf atau angka, tanpa huruf I dan O.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const result = await postJson<GabungResult>("/api/siswa/kelas/gabung", { kode: normalized }, "Gagal bergabung ke kelas");
      if (result.status === "aktif") {
        router.push(`/siswa/kelas/${result.id}`);
        return;
      }
      setKode("");
      setSubmitting(false);
      if (onRequested) onRequested();
      else router.push("/siswa/kelas");
    } catch (err) {
      setError(errorMessage(err, "Gagal bergabung ke kelas"));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="block text-base font-semibold text-foreground">
        Kode kelas
      </label>
      <div className={`mt-2 flex flex-col gap-3 ${onCancel ? "" : "sm:flex-row"}`}>
        <input
          id={inputId}
          type="text"
          value={kode}
          onChange={(e) => {
            setKode(normalizeKodeGabung(e.target.value).slice(0, KODE_GABUNG_LENGTH));
            if (error) setError("");
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="Contoh: K7MP2Q"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`field-input ${onCancel ? "" : "sm:max-w-xs"}`}
        />
        {!onCancel && (
          <button type="submit" disabled={submitting || kode.length === 0} className="btn-primary w-full sm:w-auto">
            {submitting ? "Mengirim..." : submitLabel}
          </button>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-2 text-base text-danger-text">
          {error}
        </p>
      )}
      {onCancel && (
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={submitting} className="btn-outline w-full sm:w-auto">
            Batal
          </button>
          <button type="submit" disabled={submitting || kode.length === 0} className="btn-primary w-full sm:w-auto">
            {submitting ? "Mengirim..." : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
}
