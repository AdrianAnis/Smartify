"use client";

import { useId, useState, type FormEvent } from "react";
import { errorMessage, requestJson } from "@/lib/api/client";

export interface AkunValues {
  nama: string;
  email: string;
  sekolah: string;
}

const MAX_NAMA = 100;
const MAX_SEKOLAH = 150;

export function AkunForm({ initial }: { initial: AkunValues }) {
  const baseId = useId();
  const [nama, setNama] = useState(initial.nama);
  const [sekolah, setSekolah] = useState(initial.sekolah);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    if (nama.trim().length < 2) {
      setError("Tulis nama minimal 2 huruf.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await requestJson(
        "/api/user/profile",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nama: nama.trim(), sekolah: sekolah.trim() }),
        },
        "Akun belum tersimpan",
      );
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err, "Akun belum tersimpan"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor={`${baseId}-nama`} className="block text-base font-semibold text-foreground">
          Nama lengkap
        </label>
        <p id={`${baseId}-nama-hint`} className="mt-1 text-base text-muted">
          Nama ini dilihat guru saat Anda meminta bergabung ke kelas.
        </p>
        <input
          id={`${baseId}-nama`}
          type="text"
          value={nama}
          onChange={(event) => setNama(event.target.value)}
          maxLength={MAX_NAMA}
          autoComplete="name"
          aria-describedby={`${baseId}-nama-hint`}
          aria-invalid={error ? true : undefined}
          className="field-input mt-2 px-4"
        />
      </div>

      <div>
        <label htmlFor={`${baseId}-sekolah`} className="block text-base font-semibold text-foreground">
          Sekolah <span className="font-normal text-muted">(opsional)</span>
        </label>
        <input
          id={`${baseId}-sekolah`}
          type="text"
          value={sekolah}
          onChange={(event) => setSekolah(event.target.value)}
          maxLength={MAX_SEKOLAH}
          autoComplete="organization"
          className="field-input mt-2 px-4"
        />
      </div>

      <div>
        <p className="text-base font-semibold text-foreground">Email</p>
        <p className="mt-1 break-all text-base text-muted">{initial.email}</p>
      </div>

      {error && (
        <p role="alert" className="text-base text-danger-text">
          {error}
        </p>
      )}
      <p role="status" className="text-base font-semibold text-success-text">
        {saved ? "Akun tersimpan. Nama baru tampil setelah Anda masuk lagi." : ""}
      </p>

      <button type="submit" disabled={saving} className="btn-outline w-full sm:w-auto">
        {saving ? "Menyimpan..." : "Simpan akun"}
      </button>
    </form>
  );
}
