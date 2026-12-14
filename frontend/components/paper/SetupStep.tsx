"use client";

import { useState, type ChangeEvent } from "react";
import { QUESTION_TYPE_LABELS } from "@/lib/quiz/labels";
import { dedupeNames } from "@/lib/classroom/names";
import { MAX_STUDENTS_PER_CHECK } from "@/lib/paper/constants";
import { errorMessage, postJson } from "@/lib/api/client";
import type { PaperDetail, PaperSoal } from "./types";

interface SetupStepProps {
  quizId: string;
  soal: PaperSoal[];
  detail: PaperDetail | null;
  onSaved: (detail: PaperDetail) => void;
}

async function readNamesFromSpreadsheet(file: File) {
  const xlsx = await import("xlsx");
  const workbook = xlsx.read(await file.arrayBuffer(), { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return [];
  const rows = xlsx.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false });
  return rows
    .map((row) => (Array.isArray(row) && row.length > 0 ? String(row[0] ?? "").trim() : ""))
    .filter((value, index) => value && !(index === 0 && /^nama/i.test(value)));
}

export function SetupStep({ quizId, soal, detail, onSaved }: SetupStepProps) {
  const locked = detail !== null && detail.pemeriksaan.status !== "disiapkan";
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(detail ? detail.pemeriksaan.soalDipilih : soal.map((item) => item.id)),
  );
  const [namesText, setNamesText] = useState(() => (detail ? detail.pemeriksaan.daftarSiswa.join("\n") : ""));
  const [importNote, setImportNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const names = dedupeNames(namesText.split("\n"));
  const allSelected = selected.size === soal.length;

  const toggle = (id: string) => {
    setError("");
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imported = await readNamesFromSpreadsheet(file);
      if (imported.length === 0) {
        setImportNote("Tidak ada nama di kolom pertama file itu. Pastikan nama siswa ada di kolom A.");
        return;
      }
      const merged = dedupeNames([...names, ...imported]);
      setNamesText(merged.join("\n"));
      setImportNote(`${merged.length - names.length} nama ditambahkan dari ${file.name}.`);
    } catch {
      setImportNote("File belum bisa dibaca. Pakai file Excel (.xlsx) atau CSV dengan nama siswa di kolom A.");
    }
  };

  const handleSave = async () => {
    if (selected.size === 0) return setError("Centang minimal 1 soal yang akan diperiksa.");
    if (names.length === 0) return setError("Isi minimal 1 nama siswa.");
    if (names.length > MAX_STUDENTS_PER_CHECK) return setError(`Daftar siswa maksimal ${MAX_STUDENTS_PER_CHECK} nama.`);
    if (names.some((nama) => nama.length < 2 || nama.length > 50)) {
      return setError("Setiap nama siswa harus 2 sampai 50 huruf.");
    }
    setSaving(true);
    setError("");
    try {
      const { detail: saved } = await postJson<{ detail: PaperDetail }>(
        `/api/quiz/${quizId}/pemeriksaan`,
        { soalDipilih: soal.filter((item) => selected.has(item.id)).map((item) => item.id), siswa: names },
        "Pengaturan belum tersimpan",
      );
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err, "Pengaturan belum tersimpan. Coba lagi sebentar lagi."));
      setSaving(false);
    }
  };

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-2">
      <section aria-labelledby="soal-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="soal-title" className="text-xl font-bold text-foreground">
              Soal yang diperiksa
            </h2>
            <p className="mt-1 text-base text-muted">
              {locked
                ? "Lembar sudah mulai diperiksa, jadi pilihan soal tidak bisa diubah."
                : "Hapus centang soal yang kamu nilai sendiri, misalnya soal uraian."}
            </p>
          </div>
          {!locked && (
            <button
              type="button"
              onClick={() => setSelected(allSelected ? new Set() : new Set(soal.map((item) => item.id)))}
              className="btn-outline w-full sm:w-auto"
            >
              {allSelected ? "Hapus semua centang" : "Centang semua"}
            </button>
          )}
        </div>
        <fieldset className="mt-4" disabled={locked}>
          <legend className="sr-only">Daftar soal</legend>
          <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {soal.map((item) => (
              <li key={item.id}>
                <label htmlFor={`soal-${item.id}`} className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-soft">
                  <input
                    id={`soal-${item.id}`}
                    type="checkbox"
                    checked={selected.has(item.id)}
                    onChange={() => toggle(item.id)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)]"
                  />
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-foreground">
                      Nomor {item.nomor}, {QUESTION_TYPE_LABELS[item.tipe] ?? item.tipe}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-base text-muted">{item.teks}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <p className="mt-3 text-base text-muted">
          {selected.size} dari {soal.length} soal dipilih
        </p>
      </section>

      <section aria-labelledby="siswa-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 id="siswa-title" className="text-xl font-bold text-foreground">
          Daftar siswa
        </h2>
        <p className="mt-1 text-base text-muted">Daftar ini dipakai untuk memasangkan setiap lembar dengan siswa yang benar.</p>
        <label htmlFor="daftar-siswa" className="mb-2 mt-4 block text-base font-semibold text-foreground">
          Nama siswa, satu nama per baris
        </label>
        <textarea
          id="daftar-siswa"
          value={namesText}
          onChange={(event) => {
            setError("");
            setNamesText(event.target.value);
          }}
          rows={10}
          placeholder={"Tulis nama siswa\nSatu nama di setiap baris"}
          className="field-input min-h-48 px-4 py-3 leading-7"
        />
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base text-muted">{names.length} nama</p>
          <label className="btn-outline w-full cursor-pointer sm:w-auto">
            Impor dari Excel
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImport} className="sr-only" />
          </label>
        </div>
        {importNote && (
          <p role="status" className="mt-3 text-base text-foreground">
            {importNote}
          </p>
        )}
      </section>

      <div className="xl:col-span-2">
        {error && (
          <p role="alert" className="mb-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {error}
          </p>
        )}
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary w-full sm:w-auto">
          {saving ? "Menyimpan..." : "Simpan dan lanjut unggah lembar"}
        </button>
      </div>
    </div>
  );
}
