"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";
import { LoadError } from "@/components/ui/LoadError";
import { FotoProfilEditor } from "@/components/profil/FotoProfilEditor";
import { AccountAccess } from "@/components/pengaturan/AccountAccess";
import { LogoutSection } from "@/components/pengaturan/LogoutSection";
import { InstallSection } from "@/components/pwa/InstallSection";
import { WhatsAppSupportLink } from "@/components/support/WhatsAppSupportLink";
import { readJson } from "@/lib/api/client";
import { useCurrentUser } from "@/lib/auth/use-current-user";

interface ProfileForm {
  nama: string;
  email: string;
  sekolah: string;
  mataPelajaran: string;
  lamaMengajar: string;
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready" };

const EMPTY_FORM: ProfileForm = { nama: "", email: "", sekolah: "", mataPelajaran: "", lamaMengajar: "" };

function readText(record: Record<string, unknown>, key: string) {
  return typeof record[key] === "string" ? (record[key] as string) : "";
}

function toForm(data: unknown): ProfileForm {
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const profile = root.profile && typeof root.profile === "object" ? (root.profile as Record<string, unknown>) : {};
  const years = profile.lama_mengajar_tahun;
  return {
    nama: readText(profile, "nama"),
    email: readText(profile, "email"),
    sekolah: readText(profile, "sekolah"),
    mataPelajaran: readText(profile, "mata_pelajaran"),
    lamaMengajar: typeof years === "number" ? String(years) : "",
  };
}

function readError(data: unknown, fallback: string) {
  const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  return typeof record.error === "string" ? record.error : fallback;
}

function validate(form: ProfileForm) {
  const errors: Partial<Record<keyof ProfileForm, string>> = {};
  if (form.nama.trim().length < 2) errors.nama = "Tulis nama minimal 2 huruf.";
  if (form.lamaMengajar !== "") {
    const years = Number(form.lamaMengajar);
    if (!Number.isInteger(years) || years < 0 || years > 60) errors.lamaMengajar = "Isi angka 0 sampai 60.";
  }
  return errors;
}

function TextField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  placeholder,
  maxLength,
  inputMode,
  suffix,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  maxLength?: number;
  inputMode?: "numeric";
  suffix?: string;
}) {
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-base font-semibold text-foreground">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1 mb-2 text-base text-muted">
          {hint}
        </p>
      )}
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`field-input px-4 ${suffix ? "pr-20" : ""} ${error ? "border-danger-text" : ""}`}
        />
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base text-muted">{suffix}</span>}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-base font-medium text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const user = useCurrentUser();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/user/profile");
        const data: unknown = await readJson(res);
        if (!res.ok) throw new Error(readError(data, "Profil belum bisa dimuat"));
        if (cancelled) return;
        setForm(toForm(data));
        setLoadState({ status: "ready" });
      } catch (err) {
        if (!cancelled) {
          setLoadState({ status: "error", message: err instanceof Error && err.message ? err.message : "Profil belum bisa dimuat" });
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const errors = validate(form);
  const fieldError = (key: keyof ProfileForm) => (showErrors ? errors[key] : undefined);

  const update = (key: keyof ProfileForm) => (value: string) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, [key]: key === "lamaMengajar" ? value.replace(/\D/g, "") : value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowErrors(true);
    setSaveError("");
    setSaved(false);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: form.nama.trim(),
          sekolah: form.sekolah.trim(),
          mata_pelajaran: form.mataPelajaran.trim(),
          lama_mengajar_tahun: form.lamaMengajar === "" ? null : Number(form.lamaMengajar),
        }),
      });
      const data: unknown = await readJson(res);
      if (!res.ok) throw new Error(readError(data, "Profil belum tersimpan"));
      setForm(toForm(data));
      setShowErrors(false);
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error && err.message ? err.message : "Profil belum tersimpan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Pengaturan</h1>
      <p className="mt-2 text-base text-muted">Data diri ini membantu Smartify menyesuaikan soal dengan kelas yang diajar.</p>

      <section aria-labelledby="profile-title" className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-8">
        <h2 id="profile-title" className="text-xl font-bold text-foreground">
          Profil guru
        </h2>
        {user && (
          <div className="mt-6">
            <FotoProfilEditor key={user.user_id} user={user} keterangan="Terlihat oleh siswa di kelas Anda." />
          </div>
        )}

        {loadState.status === "loading" && (
          <div className="mt-6 grid gap-6 md:grid-cols-2" aria-busy="true">
            <span className="sr-only" role="status">
              Memuat profil
            </span>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="mt-2 h-12 w-full" />
              </div>
            ))}
          </div>
        )}

        {loadState.status === "error" && (
          <div className="mt-6">
            <LoadError
              title="Profil belum bisa dimuat"
              message={loadState.message}
              onRetry={() => {
                setLoadState({ status: "loading" });
                setReloadKey((key) => key + 1);
              }}
            />
          </div>
        )}

        {loadState.status === "ready" && (
          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <TextField id="nama" label="Nama lengkap" value={form.nama} onChange={update("nama")} maxLength={100} error={fieldError("nama")} />
              <div>
                <p className="mb-2 text-base font-semibold text-foreground">Email</p>
                <p className="flex min-h-12 items-center break-all rounded-md border border-border bg-soft px-4 text-base text-foreground">
                  {form.email}
                </p>
              </div>
              <TextField
                id="sekolah"
                label="Asal sekolah"
                value={form.sekolah}
                onChange={update("sekolah")}
                maxLength={150}
                placeholder="Contoh: SMA Negeri 1 Bandung"
              />
              <TextField
                id="mapel"
                label="Mata pelajaran yang diajar"
                value={form.mataPelajaran}
                onChange={update("mataPelajaran")}
                maxLength={100}
                placeholder="Contoh: Biologi, Matematika"
              />
              <TextField
                id="lama-mengajar"
                label="Lama mengajar"
                value={form.lamaMengajar}
                onChange={update("lamaMengajar")}
                inputMode="numeric"
                maxLength={2}
                suffix="tahun"
                error={fieldError("lamaMengajar")}
              />
            </div>

            {saveError && (
              <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
                {saveError}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
                {saving ? "Menyimpan..." : "Simpan profil"}
              </button>
              <p role="status" className="text-base font-medium text-emerald-800">
                {saved ? "Profil tersimpan." : ""}
              </p>
            </div>
          </form>
        )}
      </section>

      {loadState.status === "ready" && <AccountAccess email={form.email} />}

      <section aria-labelledby="plan-settings-title" className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 id="plan-settings-title" className="text-xl font-bold text-foreground">
            Paket
          </h2>
          <p className="mt-1 text-base text-muted">Lihat sisa kuota, masa berlaku, dan riwayat pembayaran.</p>
        </div>
        <Link href="/dashboard/billing" className="btn-outline w-full shrink-0 sm:w-auto">
          Buka paket dan tagihan
        </Link>
      </section>

      <section aria-labelledby="support-title" className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 id="support-title" className="text-xl font-bold text-foreground">
            Butuh bantuan
          </h2>
          <p className="mt-1 text-base text-muted">Kendala akun, pembayaran, atau fitur? Tim Smartify menjawab lewat WhatsApp.</p>
        </div>
        <WhatsAppSupportLink message="Halo Smartify, saya butuh bantuan tentang: " className="btn-outline w-full shrink-0 sm:w-auto">
          Hubungi lewat WhatsApp
        </WhatsAppSupportLink>
      </section>

      <InstallSection className="mt-6" />

      <LogoutSection />
    </div>
  );
}
