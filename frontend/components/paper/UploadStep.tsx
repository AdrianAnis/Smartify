"use client";

import { useState, type ChangeEvent } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import { CONSENT_TEXT, MAX_PHOTOS_PER_SHEET, MAX_PHOTO_BYTES, MAX_SHEETS_PER_CHECK } from "@/lib/paper/constants";
import { SheetStatusText } from "./SheetStatusText";
import type { PaperDetail, PaperQuota } from "./types";

interface UploadStepProps {
  detail: PaperDetail;
  quota: PaperQuota;
  onChange: (detail: PaperDetail) => void;
  onEditSetup: () => void;
}

export function UploadStep({ detail, quota, onChange, onEditSetup }: UploadStepProps) {
  const pid = detail.pemeriksaan.id;
  const [files, setFiles] = useState<File[]>([]);
  const [siswa, setSiswa] = useState("");
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadNote, setUploadNote] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [processError, setProcessError] = useState("");

  const sheets = detail.lembar;
  const usedNames = new Set(sheets.map((sheet) => sheet.siswa).filter((nama): nama is string => Boolean(nama)));
  const pending = sheets.filter((sheet) => sheet.status === "menunggu" || sheet.status === "gagal");
  const remaining = quota.limit === null ? null : Math.max(quota.limit - quota.used, 0);
  const full = sheets.length >= MAX_SHEETS_PER_CHECK;

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    setUploadError("");
    setUploadNote("");
    if (picked.some((file) => file.size > MAX_PHOTO_BYTES)) {
      setUploadError("Ada foto lebih dari 5 MB. Ambil ulang dengan resolusi kamera lebih kecil.");
      return;
    }
    const merged = [...files, ...picked];
    if (merged.length > MAX_PHOTOS_PER_SHEET) {
      setUploadError(`Satu lembar maksimal ${MAX_PHOTOS_PER_SHEET} foto. Unggah lembar ini dulu, lalu lanjut ke lembar berikutnya.`);
    }
    setFiles(merged.slice(0, MAX_PHOTOS_PER_SHEET));
  };

  const handleUpload = async () => {
    if (files.length === 0) return setUploadError("Ambil atau pilih minimal 1 foto lembar jawaban.");
    if (!consent) return setUploadError("Centang persetujuan pemrosesan foto dulu.");
    setUploading(true);
    setUploadError("");
    const form = new FormData();
    form.set("setuju", "1");
    if (siswa) form.set("siswa", siswa);
    files.forEach((file) => form.append("foto", file));
    try {
      const { detail: next } = await requestJson<{ detail: PaperDetail }>(
        `/api/pemeriksaan/${pid}/lembar`,
        { method: "POST", body: form },
        "Lembar belum berhasil diunggah",
      );
      onChange(next);
      setFiles([]);
      setSiswa("");
      setUploadNote(`Lembar ${siswa ? `milik ${siswa} ` : ""}terunggah. Lanjut ke lembar berikutnya.`);
    } catch (err) {
      setUploadError(errorMessage(err, "Lembar belum berhasil diunggah. Coba lagi."));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const { detail: next } = await requestJson<{ detail: PaperDetail }>(
        `/api/pemeriksaan/${pid}/lembar/${deleteId}`,
        { method: "DELETE" },
        "Lembar belum berhasil dihapus",
      );
      onChange(next);
      setDeleteId(null);
    } catch (err) {
      setDeleteError(errorMessage(err, "Lembar belum berhasil dihapus."));
    } finally {
      setDeleting(false);
    }
  };

  const handleProcess = async () => {
    setProcessing(true);
    setProcessError("");
    try {
      const { detail: next } = await requestJson<{ detail: PaperDetail }>(
        `/api/pemeriksaan/${pid}/proses`,
        { method: "POST" },
        "Pemeriksaan belum bisa dimulai",
      );
      onChange(next);
    } catch (err) {
      setProcessError(errorMessage(err, "Pemeriksaan belum bisa dimulai. Coba lagi sebentar lagi."));
      setProcessing(false);
    }
  };

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section aria-labelledby="upload-title" className="rounded-md border border-border bg-card p-5 sm:p-6">
        <h2 id="upload-title" className="text-xl font-bold text-foreground">
          Unggah satu lembar
        </h2>
        <p className="mt-1 text-base text-muted">
          Satu lembar boleh terdiri dari {MAX_PHOTOS_PER_SHEET} foto jika jawabannya lebih dari satu halaman. Foto tegak lurus, terang, dan
          seluruh kertas terlihat.
        </p>

        <label htmlFor="lembar-siswa" className="mb-2 mt-5 block text-base font-semibold text-foreground">
          Milik siswa
        </label>
        <select
          id="lembar-siswa"
          value={siswa}
          onChange={(event) => setSiswa(event.target.value)}
          aria-describedby="lembar-siswa-hint"
          className="field-input px-4"
        >
          <option value="">Belum tahu</option>
          {detail.pemeriksaan.daftarSiswa.map((nama) => (
            <option key={nama} value={nama} disabled={usedNames.has(nama)}>
              {usedNames.has(nama) ? `${nama} (sudah ada lembarnya)` : nama}
            </option>
          ))}
        </select>
        <p id="lembar-siswa-hint" className="mt-2 text-base text-muted">
          Jika belum tahu, Smartify membaca nama di kertas dan kamu memastikannya di langkah tinjau.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className={`btn-primary w-full sm:w-auto ${full ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
            Ambil foto
            <input type="file" accept="image/*" capture="environment" onChange={addFiles} disabled={full} className="sr-only" />
          </label>
          <label className={`btn-outline w-full sm:w-auto ${full ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
            Pilih dari galeri
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addFiles} disabled={full} className="sr-only" />
          </label>
        </div>

        {files.length > 0 && (
          <ul className="mt-4 space-y-2" aria-label="Foto yang akan diunggah">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 rounded-md border border-border px-4 py-2">
                <span className="min-w-0 truncate text-base text-foreground">
                  Foto {index + 1}: {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => setFiles(files.filter((_, i) => i !== index))}
                  className="focus-ring inline-flex min-h-11 shrink-0 items-center rounded-md px-2 text-base font-semibold text-danger-text hover:underline"
                >
                  Buang
                </button>
              </li>
            ))}
          </ul>
        )}

        <label htmlFor="consent" className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-border bg-soft px-4 py-3">
          <input
            id="consent"
            type="checkbox"
            checked={consent}
            onChange={(event) => {
              setUploadError("");
              setConsent(event.target.checked);
            }}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)]"
          />
          <span className="text-base text-foreground">{CONSENT_TEXT}</span>
        </label>

        {uploadError && (
          <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {uploadError}
          </p>
        )}
        {uploadNote && !uploadError && (
          <p role="status" className="mt-4 text-base text-success-text">
            {uploadNote}
          </p>
        )}

        <button type="button" onClick={handleUpload} disabled={uploading || full} className="btn-primary mt-5 w-full sm:w-auto">
          {uploading ? "Mengunggah..." : "Unggah lembar ini"}
        </button>
        {full && <p className="mt-3 text-base text-muted">Satu pemeriksaan maksimal {MAX_SHEETS_PER_CHECK} lembar.</p>}
      </section>

      <section aria-labelledby="sheets-title" className="rounded-md border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="sheets-title" className="text-xl font-bold text-foreground">
              Lembar terunggah
            </h2>
            <p className="mt-1 text-base text-muted">
              {sheets.length} lembar untuk {detail.pemeriksaan.daftarSiswa.length} siswa
            </p>
          </div>
          <button type="button" onClick={onEditSetup} className="btn-outline w-full sm:w-auto">
            Ubah soal atau siswa
          </button>
        </div>

        {sheets.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-border px-4 py-8 text-center text-base text-muted">
            Belum ada lembar. Unggah lembar pertama di sebelah kiri.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-md border border-border">
            {sheets.map((sheet, index) => (
              <li key={sheet.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-foreground">
                    Lembar {index + 1}: {sheet.siswa ?? "pemilik belum dipilih"}
                  </p>
                  <p className="text-base text-muted">
                    {sheet.jumlahFoto} foto, <SheetStatusText sheet={sheet} />
                  </p>
                </div>
                {sheet.status !== "diproses" && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError("");
                      setDeleteId(sheet.id);
                    }}
                    className="focus-ring inline-flex min-h-11 shrink-0 items-center self-start rounded-md px-2 text-base font-semibold text-danger-text hover:underline sm:self-auto"
                  >
                    Hapus
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 rounded-md bg-hero px-4 py-4">
          <p className="text-base text-foreground">
            {pending.length > 0
              ? `${pending.length} lembar siap diperiksa.`
              : "Unggah lembar dulu, lalu mulai periksa."}{" "}
            {remaining !== null && `Sisa kuota periode ini ${remaining} lembar.`}
          </p>
          {processError && (
            <p role="alert" className="mt-3 text-base font-medium text-danger-text">
              {processError}
            </p>
          )}
          <button
            type="button"
            onClick={handleProcess}
            disabled={processing || pending.length === 0}
            className="btn-primary mt-3 w-full sm:w-auto"
          >
            {processing ? "Memulai pemeriksaan..." : `Periksa ${pending.length} lembar`}
          </button>
          <p className="mt-2 text-base text-muted">Pemeriksaan berjalan di latar. Kamu boleh menutup halaman ini.</p>
        </div>
      </section>

      <ConfirmDialog
        open={deleteId !== null}
        title="Hapus lembar ini?"
        description="Foto lembar ini ikut dihapus dan tidak bisa dikembalikan."
        confirmLabel="Hapus lembar"
        loadingLabel="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
