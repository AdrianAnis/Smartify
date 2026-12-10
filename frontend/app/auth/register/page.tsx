"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserIcon, MailIcon, LockIcon } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthAlert, AuthDivider, AuthField, AuthFooter, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Password tidak cocok");
      return;
    }

    if (password.length < 8) {
      setError("Password minimal 8 karakter");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: fullName,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      router.push(`/auth/verify?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      formTitle="Buat akun guru"
      formDescription="Satu akun untuk menyusun kuis, menjalankannya di kelas, dan membaca hasilnya."
    >
      {error && <AuthAlert tone="error">{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="fullName"
          label="Nama lengkap"
          icon={UserIcon}
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nama yang tampil untuk siswa"
          autoComplete="name"
          required
        />

        <AuthField
          id="email"
          label="Email"
          icon={MailIcon}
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
          icon={LockIcon}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 8 karakter"
          autoComplete="new-password"
          required
        />

        <PasswordField
          id="confirmPassword"
          label="Konfirmasi password"
          icon={LockIcon}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Ulangi password"
          autoComplete="new-password"
          required
        />

        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
          {loading ? "Memproses..." : "Buat akun"}
        </button>
      </form>

      <AuthDivider label="atau" />

      <GoogleLoginButton href="/api/auth/google?redirect=/dashboard" text="Daftar dengan Google" />

      <AuthFooter>
        Sudah punya akun? <AuthTextLink href="/auth/login">Masuk</AuthTextLink>
      </AuthFooter>
    </AuthLayout>
  );
}
