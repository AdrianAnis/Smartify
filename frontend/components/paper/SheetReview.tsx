"use client";

import { useState } from "react";
import Image from "next/image";
import { errorMessage, requestJson } from "@/lib/api/client";
import { NOMOR_STATUS_LABELS, type NomorStatus } from "@/lib/paper/constants";
import type { PaperDetail, PaperSheet } from "./types";

interface SheetReviewProps {
  detail: PaperDetail;
  sheet: PaperSheet;
  onChange: (detail: PaperDetail) => void;
}

const STATUS_TEXT: Record<NomorStatus, string> = {
  benar: "text-success-text",
  salah: "text-danger-text",
  perlu_dicek: "text-warning-text",
};

export function SheetReview({ detail, sheet, onChange }: SheetReviewProps) {
  const pid = detail.pemeriksaan.id;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<string[] | null>(null);
  const [photoState, setPhotoState] = useState<"idle" | "loading" | "error">("idle");

  const soalById = new Map(detail.soal.map((item) => [item.id, item]));
  const takenByOthers = new Set(
    detail.lembar.filter((other) => other.id !== sheet.id && other.siswa).map((other) => other.siswa as string),
  );

  const patch = async (body: { siswa?: string | null; nomor?: { soalId: string; status: "benar" | "salah" }[] }) => {
    setSaving(true);
    setError("");
    try {
      const { detail: next } = await requestJson<{ detail: PaperDetail }>(
        `/api/pemeriksaan/${pid}/lembar/${sheet.id}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
        "Perubahan belum tersimpan",
      );
      onChange(next);
    } catch (err) {
      setError(errorMessage(err, "Perubahan belum tersimpan. Coba lagi."));
    } finally {
      setSaving(false);
    }
  };

  const loadPhotos = async () => {
    setPhotoState("loading");
    try {
      const { urls } = await requestJson<{ urls: string[] }>(`/api/pemeriksaan/${pid}/lembar/${sheet.id}/foto`, undefined, "Foto belum bisa dimuat");
      setPhotos(urls);
      setPhotoState("idle");
    } catch {
      setPhotoState("error");
    }
  };

  const suggestion = !sheet.siswa && sheet.saranSiswa && !takenByOthers.has(sheet.saranSiswa) ? sheet.saranSiswa : null;

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={`pemilik-${sheet.id}`} className="mb-2 block text-base font-semibold text-foreground">
          Pemilik lembar
        </label>
        <select
          id={`pemilik-${sheet.id}`}
          value={sheet.siswa ?? ""}
          disabled={saving}
          onChange={(event) => void patch({ siswa: event.target.value || null })}
          className="field-input px-4"
        >
          <option value="">Pilih siswa</option>
          {detail.pemeriksaan.daftarSiswa.map((nama) => (
            <option key={nama} value={nama} disabled={takenByOthers.has(nama)}>
              {takenByOthers.has(nama) ? `${nama} (sudah dipakai lembar lain)` : nama}
            </option>
          ))}
        </select>
        {sheet.namaTerbaca && <p className="mt-2 text-base text-muted">Nama yang terbaca di kertas: {sheet.namaTerbaca}</p>}
        {suggestion && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void patch({ siswa: suggestion })}
            className="btn-outline mt-3 w-full sm:w-auto"
          >
            Pakai {suggestion}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
          {error}
        </p>
      )}

      <ol className="divide-y divide-border rounded-md border border-border" aria-label="Jawaban per nomor">
        {sheet.nomor.map((item) => {
          const soal = soalById.get(item.soalId);
          return (
            <li key={item.soalId} className="px-4 py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-base font-semibold text-foreground">
                    Nomor {item.nomor}
                    <span className={`ml-2 font-semibold ${STATUS_TEXT[item.status]}`}>{NOMOR_STATUS_LABELS[item.status]}</span>
                  </p>
                  {soal && <p className="line-clamp-2 text-base text-muted">{soal.teks}</p>}
                  <p className="text-base text-foreground">
                    Jawaban siswa: <span className="font-semibold">{item.jawaban || "kosong atau tidak terbaca"}</span>
                  </p>
                  {soal?.kunci && <p className="text-base text-foreground">Kunci: {soal.kunci}</p>}
                  {item.keterangan && <p className="text-base text-muted">{item.keterangan}</p>}
                </div>
                <div className="flex shrink-0 gap-2" role="group" aria-label={`Keputusan nomor ${item.nomor}`}>
                  {(["benar", "salah"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={item.status === status}
                      disabled={saving}
                      onClick={() => void patch({ nomor: [{ soalId: item.soalId, status }] })}
                      className={`${item.status === status ? "btn-primary" : "btn-outline"} min-w-24 flex-1 lg:flex-none`}
                    >
                      {NOMOR_STATUS_LABELS[status]}
                    </button>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div>
        {photos === null ? (
          <button type="button" onClick={loadPhotos} disabled={photoState === "loading"} className="btn-outline w-full sm:w-auto">
            {photoState === "loading" ? "Memuat foto..." : "Lihat foto lembar"}
          </button>
        ) : photos.length === 0 ? (
          <p className="text-base text-muted">Foto lembar ini sudah dihapus.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {photos.map((url, index) => (
              <a key={url} href={url} target="_blank" rel="noreferrer" className="focus-ring block rounded-md border border-border">
                <Image
                  unoptimized
                  src={url}
                  alt={`Foto ${index + 1} lembar ${sheet.siswa ?? "tanpa nama"}`}
                  width={600}
                  height={800}
                  className="aspect-[3/4] h-auto w-full rounded-md bg-soft object-contain"
                />
              </a>
            ))}
          </div>
        )}
        {photoState === "error" && (
          <p role="alert" className="mt-2 text-base text-danger-text">
            Foto belum bisa dimuat. Coba lagi.
          </p>
        )}
      </div>
    </div>
  );
}
