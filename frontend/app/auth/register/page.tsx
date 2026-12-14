"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthAlert, AuthDivider, AuthField, AuthSubmitButton, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      showcase
      formTitle="Buat akun guru"
      formDescription="Satu akun untuk menyusun kuis, menjalankannya di kelas, dan membaca hasilnya."
      footer={
        <>
          Sudah punya akun? <AuthTextLink href="/auth/login">Masuk</AuthTextLink>
        </>
      }
    >
      {error && <AuthAlert tone="error">{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="fullName"
          label="Nama lengkap"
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

        <AuthSubmitButton loading={loading}>Buat akun</AuthSubmitButton>
      </form>

      <AuthDivider label="atau" />

      <GoogleLoginButton href="/api/auth/google?redirect=/dashboard" text="Daftar dengan Google" />
    </AuthLayout>
  );
}
