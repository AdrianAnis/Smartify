"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon } from "lucide-react";
import { KelasBanner } from "@/components/kelas/KelasCard";
import { KelasMotif } from "@/components/kelas/KelasMotif";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import {
  MOTIF_KELAS,
  MOTIF_LABEL,
  NAMA_WARNA,
  WARNA_KELAS,
  WARNA_LABEL,
  temaKelas,
  temaOtomatis,
  type MotifKelas,
  type PilihanTema,
  type WarnaKelas,
} from "@/lib/kelas/tema";
import type { KelasSummary } from "@/lib/kelas/types";

interface TemaKelasDialogProps {
  kelas: KelasSummary;
  open: boolean;
  onClose: () => void;
  onSaved: (kelas: KelasSummary) => void;
}

const PILIHAN_CLASS =
  "relative flex cursor-pointer flex-col overflow-hidden rounded-md border-2 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";

function Tanda() {
  return (
    <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-card text-primary-strong shadow-sm">
      <CheckIcon className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

interface OpsiProps {
  name: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
  children: ReactNode;
}

function Opsi({ name, checked, onSelect, label, children }: OpsiProps) {
  return (
    <label className={`${PILIHAN_CLASS} ${checked ? "border-primary-strong" : "border-transparent hover:border-field-line"}`}>
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
      <span className="bg-card px-2 py-1.5 text-center text-sm font-semibold text-foreground">{label}</span>
      {checked && <Tanda />}
    </label>
  );
}

export function TemaKelasDialog({ kelas, open, onClose, onSaved }: TemaKelasDialogProps) {
  const [pilihan, setPilihan] = useState<PilihanTema>(kelas.tema);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const otomatis = temaOtomatis(kelas);
  const pratinjau = temaKelas({ ...kelas, isArchived: false, tema: pilihan });
  const warnaAktif = WARNA_KELAS[pilihan.warna ?? otomatis.warna];

  const close = () => {
    if (saving) return;
    setPilihan(kelas.tema);
    setError("");
    onClose();
  };

  const simpan = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await requestJson<{ kelas: KelasSummary }>(
        `/api/kelas/${kelas.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tema_warna: pilihan.warna, tema_motif: pilihan.motif }),
        },
        "Tampilan belum tersimpan",
      );
      onSaved(result.kelas);
    } catch (err) {
      setError(errorMessage(err, "Tampilan belum tersimpan"));
    } finally {
      setSaving(false);
    }
  };

  const pilihWarna = (warna: WarnaKelas | null) => setPilihan((prev) => ({ ...prev, warna }));
  const pilihMotif = (motif: MotifKelas | null) => setPilihan((prev) => ({ ...prev, motif }));

  return (
    <FormDialog
      open={open}
      size="lg"
      title="Ubah tampilan kelas"
      description="Warna dan gambar ini terlihat di kartu kelas, juga oleh siswa."
      closeDisabled={saving}
      onClose={close}
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-6">
          <KelasBanner tema={pratinjau} className="h-36 rounded-xl px-5 py-4">
            <p className="truncate text-xl font-semibold leading-tight">{kelas.nama}</p>
            <p className="mt-1 truncate text-base">{[kelas.jenjang, kelas.mataPelajaran].filter(Boolean).join(", ")}</p>
          </KelasBanner>

          <fieldset>
            <legend className="text-base font-semibold text-foreground">Warna</legend>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-base font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                  pilihan.warna === null
                    ? "border-primary-strong bg-primary-tint text-primary-strong"
                    : "border-field-line text-foreground hover:bg-soft"
                }`}
              >
                <input type="radio" name="tema-warna" checked={pilihan.warna === null} onChange={() => pilihWarna(null)} className="sr-only" />
                <span aria-hidden="true" className="h-4 w-4 rounded-full" style={{ backgroundColor: WARNA_KELAS[otomatis.warna] }} />
                Otomatis
              </label>
              {NAMA_WARNA.map((warna) => {
                const aktif = pilihan.warna === warna;
                return (
                  <label
                    key={warna}
                    title={WARNA_LABEL[warna]}
                    className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                      aktif ? "ring-2 ring-primary-strong ring-offset-2 ring-offset-card" : ""
                    }`}
                    style={{ backgroundColor: WARNA_KELAS[warna] }}
                  >
                    <input type="radio" name="tema-warna" checked={aktif} onChange={() => pilihWarna(warna)} className="sr-only" />
                    <span className="sr-only">{WARNA_LABEL[warna]}</span>
                    {aktif && <CheckIcon className="h-5 w-5" aria-hidden="true" />}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <fieldset>
          <legend className="text-base font-semibold text-foreground">Gambar</legend>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Opsi name="tema-motif" checked={pilihan.motif === null} onSelect={() => pilihMotif(null)} label="Otomatis">
              <span className="relative h-16 text-white" style={{ backgroundColor: warnaAktif }}>
                <KelasMotif motif={otomatis.motif} className="absolute inset-0 h-full w-full text-white/40" />
              </span>
            </Opsi>
            {MOTIF_KELAS.map((motif) => (
              <Opsi key={motif} name="tema-motif" checked={pilihan.motif === motif} onSelect={() => pilihMotif(motif)} label={MOTIF_LABEL[motif]}>
                <span className="relative h-16 text-white" style={{ backgroundColor: warnaAktif }}>
                  <KelasMotif motif={motif} className="absolute inset-0 h-full w-full text-white/40" />
                </span>
              </Opsi>
            ))}
          </div>
        </fieldset>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={close} disabled={saving} className="btn-outline w-full sm:w-auto">
          Batal
        </button>
        <button type="button" onClick={simpan} disabled={saving} className="btn-primary w-full sm:w-auto">
          {saving ? "Menyimpan..." : "Simpan tampilan"}
        </button>
      </div>
    </FormDialog>
  );
}
