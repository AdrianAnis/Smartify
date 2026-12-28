"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { BackpackIcon, PresentationIcon, type LucideIcon } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthAlert, AuthDivider, AuthField, AuthSubmitButton, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";
import { readJson } from "@/lib/api/client";
import { TEACHER_HOME, studentOnboardingHref, type SelfServiceRole } from "@/lib/auth/roles";

interface RoleOption {
  title: string;
  icon: LucideIcon;
  illustration: string;
  namaPlaceholder: string;
}

const ROLE_OPTIONS: Record<SelfServiceRole, RoleOption> = {
  guru: { title: "Guru", icon: PresentationIcon, illustration: "/images/peran-guru.svg", namaPlaceholder: "Nama yang tampil untuk siswa" },
  siswa: { title: "Siswa", icon: BackpackIcon, illustration: "/images/peran-siswa.svg", namaPlaceholder: "Nama yang tampil untuk guru" },
};

const PERAN: SelfServiceRole[] = ["guru", "siswa"];

interface RegisterFormProps {
  redirectTo: string | null;
  initialPeran: SelfServiceRole | null;
}

function tujuanSetelahDaftar(peran: SelfServiceRole, redirectTo: string | null) {
  return peran === "siswa" ? studentOnboardingHref(redirectTo) : redirectTo ?? TEACHER_HOME;
}

function googleHref(peran: SelfServiceRole, redirectTo: string | null) {
  const params = new URLSearchParams({ redirect: tujuanSetelahDaftar(peran, redirectTo), peran });
  return `/api/auth/google?${params.toString()}`;
}

export function RegisterForm({ redirectTo, initialPeran }: RegisterFormProps) {
  const router = useRouter();
  const [peran, setPeran] = useState<SelfServiceRole | null>(initialPeran);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginHref = redirectTo ? `/auth/login?redirect=${encodeURIComponent(redirectTo)}` : "/auth/login";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!peran) return;
    setError("");

    if (password.length < 8) {
      setError("Password minimal 8 karakter");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, password, peran }),
      });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error);

      const verifyParams = new URLSearchParams({ email, redirect: tujuanSetelahDaftar(peran, redirectTo) });
      router.push(`/auth/verify?${verifyParams.toString()}`);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Gagal mendaftar");
      setLoading(false);
    }
  };

  const pilihan = peran ? ROLE_OPTIONS[peran] : null;

  return (
    <AuthLayout
      showcase
      formTitle="Daftar Sekarang"
      footer={
        <>
          Sudah punya akun? <AuthTextLink href={loginHref}>Masuk</AuthTextLink>
        </>
      }
    >
      {!peran || !pilihan ? (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-foreground">Daftar sebagai</legend>
          <div className="grid grid-cols-2 gap-3">
            {PERAN.map((value) => {
              const { illustration, title } = ROLE_OPTIONS[value];
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPeran(value)}
                  className="focus-ring flex flex-col items-center rounded-md border border-field-line bg-card px-2 pb-5 pt-3 text-center transition-colors hover:border-primary hover:bg-primary-tint active:bg-primary-tint"
                >
                  <Image src={illustration} alt="" width={320} height={240} loading="eager" className="h-auto w-full max-w-56" />
                  <span className="mt-2 text-base font-semibold text-foreground">{title}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <>
          {error && <AuthAlert tone="error">{error}</AuthAlert>}

          <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-field-line bg-soft px-4 py-3 short:mb-3">
            <span className="flex min-w-0 items-center gap-3">
              <pilihan.icon className="h-6 w-6 shrink-0 text-primary-strong" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-sm text-foreground">
                Daftar sebagai <span className="font-semibold">{pilihan.title}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPeran(null);
                setError("");
              }}
              className="focus-ring shrink-0 rounded-md px-2 py-1 text-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              Ganti
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 short:space-y-3">
            <AuthField
              id="fullName"
              label="Nama lengkap"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder={pilihan.namaPlaceholder}
              autoComplete="name"
              required
            />

            <AuthField
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              required
            />

            <PasswordField
              id="password"
              label="Password"
              hint="Minimal 8 karakter."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <AuthSubmitButton loading={loading}>Buat akun {pilihan.title.toLowerCase()}</AuthSubmitButton>
          </form>

          <AuthDivider label="atau" />
          <GoogleLoginButton href={googleHref(peran, redirectTo)} text="Daftar dengan Google" />
        </>
      )}
    </AuthLayout>
  );
}
