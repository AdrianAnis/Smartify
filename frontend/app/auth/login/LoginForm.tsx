"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthAlert, AuthDivider, AuthField, AuthSubmitButton, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";
import { readJson } from "@/lib/api/client";
import { studentRegisterHref } from "@/lib/auth/roles";

interface LoginFormProps {
  redirectTo: string;
  initialError?: string;
}

function registerHrefFor(redirectTo: string) {
  if (!redirectTo.startsWith("/siswa") && !redirectTo.startsWith("/join/")) return "/auth/register";
  return studentRegisterHref(redirectTo);
}

export default function LoginForm({ redirectTo, initialError = "" }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await readJson(response);

      if (!response.ok) throw new Error(data.error);

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      showcase
      formTitle="Masuk Sekarang"
      footer={
        <>
          Belum punya akun? <AuthTextLink href={registerHrefFor(redirectTo)}>Daftar</AuthTextLink>
        </>
      }
    >
      {error && <AuthAlert tone="error">{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-5">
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
          labelAction={
            <span className="text-sm">
              <AuthTextLink href="/auth/forgot-password">Lupa password?</AuthTextLink>
            </span>
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <AuthSubmitButton loading={loading}>Masuk</AuthSubmitButton>
      </form>

      <AuthDivider label="atau" />

      <GoogleLoginButton href={`/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`} />
    </AuthLayout>
  );
}
