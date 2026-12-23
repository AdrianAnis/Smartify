"use client";

import { useState } from "react";
import { FotoProfilEditor } from "@/components/profil/FotoProfilEditor";
import { InstallSection } from "@/components/pwa/InstallSection";
import { AkunForm } from "@/components/siswa/AkunForm";
import { ProfilForm } from "@/components/siswa/ProfilForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { errorMessage, requestJson } from "@/lib/api/client";
import { useResource } from "@/lib/api/use-resource";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { withoutTrailingPeriod } from "@/lib/kelas/format";
import { EMPTY_PROFIL, type ProfilInput } from "@/lib/kelas/profil";

interface ProfilResponse {
  profil: (Omit<ProfilInput, "tentang_diri"> & { tentang_diri: string | null; updated_at: string }) | null;
}

interface AkunResponse {
  profile: { nama: string; email: string; sekolah: string | null };
}

function toValues(profil: ProfilResponse["profil"]): ProfilInput {
  if (!profil) return EMPTY_PROFIL;
  return {
    hobi: profil.hobi,
    mapel_favorit: profil.mapel_favorit,
    tentang_diri: profil.tentang_diri ?? "",
    tingkat_bacaan: profil.tingkat_bacaan,
  };
}

function SectionSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-3">
      <span className="sr-only" role="status">
        {label}
      </span>
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export default function ProfilPage() {
  const user = useCurrentUser();
  const akun = useResource<AkunResponse>("/api/user/profile", "Akun belum bisa dimuat");
  const { state, retry, setData } = useResource<ProfilResponse>("/api/siswa/profil", "Profil belum bisa dimuat");
  const [formKey, setFormKey] = useState(0);
  const [saved, setSaved] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const save = async (values: ProfilInput) => {
    setSaved(false);
    try {
      const result = await requestJson<ProfilResponse>(
        "/api/siswa/profil",
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) },
        "Profil belum tersimpan",
      );
      setData(result);
      setSaved(true);
      return null;
    } catch (err) {
      return errorMessage(err, "Profil belum tersimpan");
    }
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await requestJson<ProfilResponse>("/api/siswa/profil", { method: "DELETE" }, "Profil belum bisa dihapus");
      setData(result);
      setFormKey((key) => key + 1);
      setSaved(false);
      setDeleteOpen(false);
    } catch (err) {
      setDeleteError(errorMessage(err, "Profil belum bisa dihapus"));
    } finally {
      setDeleting(false);
    }
  };

  const hasProfil = state.status === "ready" && state.data.profil !== null;

  return (
    <div className="space-y-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Profil</h1>

      <section aria-labelledby="akun-heading" className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <h2 id="akun-heading" className="text-xl font-bold text-foreground">
          Akun
        </h2>
        {user && (
          <div className="mt-5">
            <FotoProfilEditor key={user.user_id} user={user} keterangan="Terlihat oleh Anda dan guru di kelas yang Anda ikuti." />
          </div>
        )}
        <div className="mt-6">
          {akun.state.status === "loading" && <SectionSkeleton label="Memuat akun" />}
          {akun.state.status === "error" && (
            <LoadError title="Akun belum bisa dimuat" message={withoutTrailingPeriod(akun.state.message)} onRetry={akun.retry} />
          )}
          {akun.state.status === "ready" && (
            <AkunForm
              initial={{
                nama: akun.state.data.profile.nama,
                email: akun.state.data.profile.email,
                sekolah: akun.state.data.profile.sekolah ?? "",
              }}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="profil-belajar-heading" className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <h2 id="profil-belajar-heading" className="text-xl font-bold text-foreground">
          Profil belajar
        </h2>
        <p className="mt-1 text-base text-muted">Dipakai untuk menyesuaikan contoh dan penjelasan materi. Guru tidak melihat isian ini.</p>
        <div className="mt-6">
          {state.status === "loading" && <SectionSkeleton label="Memuat profil belajar" />}
          {state.status === "error" && (
            <LoadError title="Profil belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
          )}
          {state.status === "ready" && (
            <>
              <ProfilForm key={formKey} initial={toValues(state.data.profil)} onSubmit={save} />
              <p role="status" className="mt-4 text-base font-semibold text-success-text">
                {saved ? "Profil belajar tersimpan. Perubahan berlaku untuk penjelasan berikutnya." : ""}
              </p>
            </>
          )}
        </div>
      </section>

      <InstallSection />

      {hasProfil && (
        <section aria-labelledby="hapus-profil-heading" className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 id="hapus-profil-heading" className="text-base font-semibold text-foreground">
            Hapus profil belajar
          </h2>
          <p className="mt-1 text-base text-muted">Hobi, pelajaran favorit, dan cerita tentang Anda dihapus dari penyesuaian penjelasan.</p>
          <button type="button" onClick={() => setDeleteOpen(true)} className="btn-outline-danger mt-4 w-full sm:w-auto">
            Hapus profil belajar
          </button>
        </section>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Hapus profil belajar?"
        description="Hobi, pelajaran favorit, cerita tentang Anda, dan gaya bahasa dihapus permanen."
        confirmLabel="Hapus profil"
        loadingLabel="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={remove}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteError("");
        }}
      />
    </div>
  );
}
