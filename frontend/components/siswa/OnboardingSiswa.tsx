"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthSubmitButton } from "@/components/auth/AuthFields";
import { PilihanTag } from "@/components/siswa/PilihanTag";
import { TentangDiriField } from "@/components/siswa/TentangDiriField";
import { WizardProgress } from "@/components/ui/WizardProgress";
import { readJson } from "@/lib/api/client";
import { EMPTY_PROFIL, MAX_HOBI, MAX_MAPEL_FAVORIT, SARAN_HOBI, SARAN_MAPEL, type ProfilInput } from "@/lib/kelas/profil";

const LANGKAH = ["Hobi", "Pelajaran favorit", "Tentang Anda"];
const LANGKAH_TERAKHIR = LANGKAH.length - 1;

const JUDUL: { title: string; description: string }[] = [
  { title: "Apa hobi Anda?", description: "Pilih sampai 5." },
  { title: "Pelajaran apa yang paling Anda sukai?", description: "Pilih sampai 3." },
  { title: "Ceritakan sedikit tentang diri Anda", description: "Boleh dikosongkan. Isian ini bisa diubah nanti di halaman Profil." },
];

interface OnboardingSiswaProps {
  redirectTo: string;
}

export function OnboardingSiswa({ redirectTo }: OnboardingSiswaProps) {
  const router = useRouter();
  const baseId = useId();
  const headingId = `${baseId}-judul`;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const [memeriksa, setMemeriksa] = useState(true);
  const [step, setStep] = useState(0);
  const [profil, setProfil] = useState<ProfilInput>(EMPTY_PROFIL);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let aktif = true;
    fetch("/api/siswa/profil", { cache: "no-store" })
      .then((response) => (response.ok ? readJson(response) : null))
      .then((data) => {
        if (!aktif) return;
        if (data?.profil) router.replace(redirectTo);
        else setMemeriksa(false);
      })
      .catch(() => {
        if (aktif) setMemeriksa(false);
      });
    return () => {
      aktif = false;
    };
  }, [redirectTo, router]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const validasiLangkah = () => {
    if (step === 0 && profil.hobi.length === 0) return "Pilih minimal satu hobi.";
    if (step === 1 && profil.mapel_favorit.length === 0) return "Pilih minimal satu pelajaran.";
    return "";
  };

  const simpan = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/siswa/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profil, tentang_diri: profil.tentang_diri.trim() }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error);
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Profil belum tersimpan. Coba lagi.");
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const message = validasiLangkah();
    setError(message);
    if (message) return;
    if (step < LANGKAH_TERAKHIR) setStep(step + 1);
    else void simpan();
  };

  const kembali = () => {
    setError("");
    setStep(step - 1);
  };

  const logo = (
    <Link href="/" className="focus-ring flex w-fit rounded-md">
      <Image src="/logo_smartify.svg" alt="Smartify, kembali ke beranda" width={132} height={31} priority className="h-[31px] w-auto" />
    </Link>
  );

  return (
    <main className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(320px,420px)_1fr]">
      <aside className="brand-dots hidden border-r border-border px-10 py-12 lg:sticky lg:top-0 lg:block lg:h-dvh">
        {logo}
        <h2 className="mt-20 text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground">Kenalan dulu sebelum belajar</h2>
        <p className="mt-4 text-base leading-7 text-muted">
          Jawaban Anda dipakai untuk memilih contoh yang dekat dengan keseharian Anda. Guru tidak melihat jawaban ini.
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 shrink-0 items-center border-b border-border bg-card px-5 lg:hidden">{logo}</header>

        {memeriksa ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-8 sm:px-8 sm:py-12 lg:justify-center" aria-busy="true">
            <span className="sr-only">Memuat profil</span>
            <div className="h-6 w-48 animate-pulse rounded-md bg-soft" />
            <div className="mt-4 h-1.5 w-full animate-pulse rounded-sm bg-soft" />
            <div className="mt-10 h-9 w-72 max-w-full animate-pulse rounded-md bg-soft" />
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-12 animate-pulse rounded-md bg-soft" />
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-8 sm:px-8 sm:py-12 lg:justify-center">
            <WizardProgress steps={LANGKAH} current={step} />

            <h1
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="mt-10 text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground focus:outline-none sm:text-[32px]"
            >
              {JUDUL[step].title}
            </h1>
            <p className="mt-2 text-base text-muted">{JUDUL[step].description}</p>

            <div className="mt-8">
              {step === 0 && (
                <PilihanTag
                  id={`${baseId}-hobi`}
                  labelledBy={headingId}
                  options={SARAN_HOBI}
                  value={profil.hobi}
                  max={MAX_HOBI}
                  onChange={(hobi) => setProfil((prev) => ({ ...prev, hobi }))}
                  customLabel="Hobi lain"
                />
              )}
              {step === 1 && (
                <PilihanTag
                  id={`${baseId}-mapel`}
                  labelledBy={headingId}
                  options={SARAN_MAPEL}
                  value={profil.mapel_favorit}
                  max={MAX_MAPEL_FAVORIT}
                  onChange={(mapel_favorit) => setProfil((prev) => ({ ...prev, mapel_favorit }))}
                  customLabel="Pelajaran lain"
                />
              )}
              {step === 2 && (
                <TentangDiriField
                  id={`${baseId}-tentang`}
                  labelledBy={headingId}
                  value={profil.tentang_diri}
                  onChange={(tentang_diri) => setProfil((prev) => ({ ...prev, tentang_diri }))}
                />
              )}
            </div>

            {error && (
              <p role="alert" className="mt-6 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
                {error}
              </p>
            )}

            <div className={`mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center ${step > 0 ? "sm:justify-between" : "sm:justify-end"}`}>
              {step > 0 && (
                <button type="button" onClick={kembali} disabled={loading} className="btn-outline w-full sm:w-auto">
                  Kembali
                </button>
              )}
              {step === LANGKAH_TERAKHIR ? (
                <div className="w-full sm:w-56">
                  <AuthSubmitButton loading={loading}>Simpan dan mulai</AuthSubmitButton>
                </div>
              ) : (
                <button type="submit" className="btn-primary w-full sm:w-auto">
                  Lanjut
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
