"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FormDialog } from "@/components/ui/FormDialog";
import { errorMessage, requestJson } from "@/lib/api/client";
import { notifyUserChanged, type CurrentUser } from "@/lib/auth/use-current-user";
import { TIPE_FOTO, cekFileFoto } from "@/lib/profil/foto";

interface FotoProfilEditorProps {
  user: CurrentUser;
  keterangan: string;
}

function usePratinjau(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

export function FotoProfilEditor({ user, keterangan }: FotoProfilEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<string | null>(user.avatar_url ?? null);
  const [pilihan, setPilihan] = useState<File | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [hapusOpen, setHapusOpen] = useState(false);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const pratinjau = usePratinjau(pilihan);

  const pilihFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const masalah = cekFileFoto(file);
    if (masalah) {
      setError(masalah);
      return;
    }
    setError("");
    setDialogError("");
    setPilihan(file);
  };

  const tutupPratinjau = () => {
    if (menyimpan) return;
    setPilihan(null);
  };

  const simpan = async () => {
    if (!pilihan) return;
    setMenyimpan(true);
    setDialogError("");
    const body = new FormData();
    body.append("file", pilihan);
    try {
      const result = await requestJson<{ avatarUrl: string }>("/api/foto-profil", { method: "POST", body }, "Foto belum tersimpan");
      setFoto(result.avatarUrl);
      setPilihan(null);
      notifyUserChanged();
    } catch (err) {
      setDialogError(errorMessage(err, "Foto belum tersimpan"));
    } finally {
      setMenyimpan(false);
    }
  };

  const hapus = async () => {
    setMenyimpan(true);
    setDialogError("");
    try {
      await requestJson("/api/foto-profil", { method: "DELETE" }, "Foto belum bisa dihapus");
      setFoto(null);
      setHapusOpen(false);
      notifyUserChanged();
    } catch (err) {
      setDialogError(errorMessage(err, "Foto belum bisa dihapus"));
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <Avatar nama={user.nama} foto={foto} tone="tint" className="h-24 w-24 text-2xl" />
      <div className="min-w-0">
        <p className="text-base font-semibold text-foreground">Foto profil</p>
        <p className="mt-1 text-base text-muted">{keterangan}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={() => inputRef.current?.click()} className="btn-outline">
            {foto ? "Ganti foto" : "Unggah foto"}
          </button>
          {foto && (
            <button
              type="button"
              onClick={() => {
                setDialogError("");
                setHapusOpen(true);
              }}
              className="focus-ring inline-flex min-h-12 cursor-pointer items-center rounded-md px-3 text-base font-semibold text-danger-text transition-colors hover:bg-danger-subtle active:bg-danger-subtle"
            >
              Hapus foto
            </button>
          )}
        </div>
        <input ref={inputRef} type="file" accept={TIPE_FOTO.join(",")} onChange={pilihFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
        {error && (
          <p role="alert" className="mt-2 text-base text-danger-text">
            {error}
          </p>
        )}
      </div>

      <FormDialog
        open={pilihan !== null}
        title="Pratinjau foto profil"
        description="Foto dipotong otomatis menjadi persegi dan tampil dalam lingkaran."
        closeDisabled={menyimpan}
        onClose={tutupPratinjau}
      >
        <div className="flex justify-center">
          <span className="relative block h-48 w-48 overflow-hidden rounded-full border border-border bg-soft">
            {pratinjau && <Image src={pratinjau} alt="Pratinjau foto profil" fill sizes="192px" unoptimized className="object-cover" />}
          </span>
        </div>
        {dialogError && (
          <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
            {dialogError}
          </p>
        )}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={tutupPratinjau} disabled={menyimpan} className="btn-outline w-full sm:w-auto">
            Batal
          </button>
          <button type="button" onClick={simpan} disabled={menyimpan} className="btn-primary w-full sm:w-auto">
            {menyimpan ? "Menyimpan..." : "Simpan foto"}
          </button>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={hapusOpen}
        title="Hapus foto profil?"
        description="Inisial nama Anda akan tampil sebagai gantinya."
        confirmLabel="Hapus foto"
        loadingLabel="Menghapus..."
        tone="danger"
        loading={menyimpan}
        error={dialogError}
        onConfirm={hapus}
        onCancel={() => setHapusOpen(false)}
      />
    </div>
  );
}
