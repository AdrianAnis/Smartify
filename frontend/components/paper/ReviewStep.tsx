"use client";

import { useState } from "react";
import Link from "next/link";
import { errorMessage, postJson } from "@/lib/api/client";
import { normalizeName } from "@/lib/classroom/names";
import { PHOTO_RETENTION_DAYS } from "@/lib/paper/constants";
import { SheetReview } from "./SheetReview";
import { SheetStatusText } from "./SheetStatusText";
import type { PaperDetail } from "./types";

interface ReviewStepProps {
  detail: PaperDetail;
  onChange: (detail: PaperDetail) => void;
  onAddSheets: () => void;
}

function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function saveBlockers(detail: PaperDetail) {
  const blockers: string[] = [];
  const sheets = detail.lembar;
  if (sheets.length === 0) blockers.push("Belum ada lembar yang diunggah.");
  const unfinished = sheets.filter((sheet) => sheet.status !== "selesai").length;
  if (unfinished > 0) blockers.push(`${unfinished} lembar belum selesai dibaca atau gagal dibaca.`);
  const unnamed = sheets.filter((sheet) => sheet.status === "selesai" && !sheet.siswa).length;
  if (unnamed > 0) blockers.push(`${unnamed} lembar belum dipilih pemiliknya.`);
  const names = sheets.map((sheet) => sheet.siswa).filter((nama): nama is string => Boolean(nama)).map(normalizeName);
  if (new Set(names).size !== names.length) blockers.push("Ada dua lembar dengan pemilik yang sama.");
  const unclear = sheets.reduce((sum, sheet) => sum + sheet.nomor.filter((item) => item.status === "perlu_dicek").length, 0);
  if (unclear > 0) blockers.push(`${unclear} nomor masih berstatus Perlu dicek. Pilih Benar atau Salah.`);
  return blockers;
}

export function ReviewStep({ detail, onChange, onAddSheets }: ReviewStepProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteNow, setDeleteNow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const sheets = detail.lembar;
  const processing = detail.pemeriksaan.status === "diproses";
  const done = sheets.filter((sheet) => sheet.status === "selesai" || sheet.status === "gagal").length;
  const blockers = saveBlockers(detail);
  const openSheet = sheets.find((sheet) => sheet.id === openId) ?? null;

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    try {
      await postJson(`/api/pemeriksaan/${detail.pemeriksaan.id}/simpan`, { hapusFotoSekarang: deleteNow }, "Hasil belum tersimpan");
      onChange({ ...detail, pemeriksaan: { ...detail.pemeriksaan, status: "disimpan" } });
    } catch (err) {
      setSaveError(errorMessage(err, "Hasil belum tersimpan. Coba lagi."));
      setSaving(false);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {processing && (
        <section aria-labelledby="progress-title" className="rounded-xl border border-border bg-hero p-5 sm:p-6">
          <h2 id="progress-title" className="text-xl font-bold text-foreground">
            Smartify sedang membaca lembar jawaban
          </h2>
          <p className="mt-1 text-base text-foreground" role="status">
            {done} dari {sheets.length} lembar selesai. Halaman ini diperbarui sendiri, kamu juga boleh menutupnya dan kembali nanti dari
            Beranda.
          </p>
          <div
            role="progressbar"
            aria-label="Progres pemeriksaan"
            aria-valuemin={0}
            aria-valuemax={sheets.length}
            aria-valuenow={done}
            className="mt-4 h-3 overflow-hidden rounded-full bg-card"
          >
            <div className="h-full rounded-full bg-primary-strong transition-[width] duration-300" style={{ width: `${sheets.length ? (done / sheets.length) * 100 : 0}%` }} />
          </div>
        </section>
      )}

      <section aria-labelledby="results-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="results-title" className="text-xl font-bold text-foreground">
              Hasil per siswa
            </h2>
            <p className="mt-1 text-base text-muted">KKM {detail.kuis.kkm}. Pilih siswa untuk melihat jawaban per nomor dan mengubah penilaiannya.</p>
          </div>
          {!processing && (
            <button type="button" onClick={onAddSheets} className="btn-outline w-full sm:w-auto">
              Tambah atau ulang lembar
            </button>
          )}
        </div>

        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {sheets.map((sheet, index) => {
            const open = openId === sheet.id;
            return (
              <li key={sheet.id}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`review-${sheet.id}`}
                  disabled={sheet.status !== "selesai"}
                  onClick={() => setOpenId(open ? null : sheet.id)}
                  className="focus-ring grid w-full gap-1 px-5 py-4 text-left hover:bg-soft disabled:cursor-default disabled:hover:bg-transparent md:grid-cols-[minmax(0,1fr)_200px_minmax(0,1fr)_96px] md:items-center md:gap-4"
                >
                  <span className="text-lg font-semibold text-foreground md:text-base">{sheet.siswa ?? `Lembar ${index + 1}, pemilik belum dipilih`}</span>
                  <span className="text-base tabular-nums">
                    {sheet.nilai === null ? (
                      <span className="text-muted">Nilai belum ada</span>
                    ) : (
                      <>
                        <span className={sheet.nilai < detail.kuis.kkm ? "font-semibold text-danger-text" : "font-semibold text-foreground"}>
                          Nilai {formatScore(sheet.nilai)}
                        </span>
                        {sheet.nilai < detail.kuis.kkm && <span className="text-muted">, di bawah KKM</span>}
                      </>
                    )}
                  </span>
                  <span className="text-base text-muted">
                    <SheetStatusText sheet={sheet} />
                  </span>
                  {sheet.status === "selesai" && (
                    <span className="text-base font-semibold text-primary-strong md:text-right">{open ? "Tutup" : "Periksa"}</span>
                  )}
                </button>
                {open && openSheet && (
                  <div id={`review-${sheet.id}`} className="border-t border-border bg-background px-5 py-5">
                    <SheetReview detail={detail} sheet={openSheet} onChange={onChange} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {!processing && (
        <section aria-labelledby="save-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 id="save-title" className="text-xl font-bold text-foreground">
            Simpan hasil ke kuis
          </h2>
          {blockers.length > 0 ? (
            <div className="mt-2">
              <p className="text-base text-foreground">Selesaikan dulu sebelum menyimpan:</p>
              <ul className="mt-2 list-disc space-y-1 pl-6 text-base text-warning-text">
                {blockers.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-1 text-base text-muted">Nilai masuk ke hasil kuis dan bisa diunduh dari halaman hasil seperti kuis digital.</p>
          )}

          <label htmlFor="hapus-foto" className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              id="hapus-foto"
              type="checkbox"
              checked={deleteNow}
              onChange={(event) => setDeleteNow(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)]"
            />
            <span className="text-base text-foreground">
              Hapus semua foto lembar sekarang. Jika tidak dicentang, foto dihapus otomatis {PHOTO_RETENTION_DAYS} hari setelah disimpan.
            </span>
          </label>

          {saveError && (
            <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
              {saveError}
            </p>
          )}

          <button type="button" onClick={handleSave} disabled={saving || blockers.length > 0} className="btn-primary mt-5 w-full sm:w-auto">
            {saving ? "Menyimpan..." : "Simpan hasil"}
          </button>
        </section>
      )}
    </div>
  );
}

export function SavedPanel({ quizId }: { quizId: string }) {
  return (
    <section aria-labelledby="saved-title" className="mt-8 rounded-xl border border-border bg-card px-6 py-10 text-center">
      <h2 id="saved-title" className="text-xl font-bold text-foreground">
        Hasil pemeriksaan sudah tersimpan
      </h2>
      <p className="mx-auto mt-2 max-w-md text-base text-muted">Nilai siswa sudah masuk ke hasil kuis.</p>
      <Link href={`/quiz/${quizId}/result`} className="btn-primary mt-6">
        Lihat hasil kuis
      </Link>
    </section>
  );
}
