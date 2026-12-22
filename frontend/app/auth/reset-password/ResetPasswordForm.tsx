"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { broadcastPasswordResetComplete } from "@/lib/auth/password-reset-broadcast";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthAlert, AuthSubmitButton, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";
import { readJson } from "@/lib/api/client";

interface ResetPasswordFormProps {
  token: string;
}

export default function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });

      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error);

      broadcastPasswordResetComplete();

      setSuccess("Password berhasil diubah. Mengarahkan ke halaman masuk...");
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      showcase
      formTitle="Atur password baru"
      formDescription="Setelah diubah, akun akan keluar dari semua perangkat."
      footer={
        <>
          Sudah ingat password? <AuthTextLink href="/auth/login">Masuk</AuthTextLink>
        </>
      }
    >
      {!token ? (
        <>
          <AuthAlert tone="error">Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru untuk melanjutkan.</AuthAlert>
          <Link href="/auth/forgot-password" className="btn-primary w-full">
            Minta tautan baru
          </Link>
        </>
      ) : (
        <>
          {error && <AuthAlert tone="error">{error}</AuthAlert>}
          {success && <AuthAlert tone="success">{success}</AuthAlert>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <PasswordField
              id="password"
              label="Password baru"
              hint="Minimal 8 karakter."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <PasswordField
              id="confirmPassword"
              label="Konfirmasi password baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />

            <AuthSubmitButton loading={loading} disabled={!!success}>
              Simpan password baru
            </AuthSubmitButton>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
