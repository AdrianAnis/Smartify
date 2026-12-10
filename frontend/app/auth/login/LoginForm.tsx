"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailIcon, LockIcon } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { AuthAlert, AuthDivider, AuthField, AuthFooter, AuthTextLink, PasswordField } from "@/components/auth/AuthFields";

interface LoginFormProps {
  redirectTo: string;
  initialError?: string;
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

      const data = await response.json();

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
      formTitle="Masuk ke Smartify"
      formDescription="Lanjutkan menyusun dan menjalankan kuis untuk kelasmu."
    >
      {error && <AuthAlert tone="error">{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-5">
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
          labelAction={
            <span className="text-sm">
              <AuthTextLink href="/auth/forgot-password">Lupa password?</AuthTextLink>
            </span>
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password akun kamu"
          autoComplete="current-password"
          required
        />

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>

      <AuthDivider label="atau" />

      <GoogleLoginButton href={`/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`} />

      <AuthFooter>
        Belum punya akun? <AuthTextLink href="/auth/register">Daftar</AuthTextLink>
      </AuthFooter>
    </AuthLayout>
  );
}
