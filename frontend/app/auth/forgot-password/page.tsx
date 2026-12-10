"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MailIcon } from "lucide-react";
import { onPasswordResetComplete } from "@/lib/auth/password-reset-broadcast";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthAlert, AuthField, AuthFooter, AuthTextLink } from "@/components/auth/AuthFields";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    return onPasswordResetComplete(() => {
      router.replace("/auth/login");
    });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      formTitle={sent ? undefined : "Atur ulang password"}
      formDescription={
        sent ? undefined : "Masukkan email yang terdaftar. Kami kirimkan tautan aman untuk membuat password baru."
      }
    >
      {!sent ? (
        <>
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

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Mengirim..." : "Kirim tautan reset"}
            </button>
          </form>

          <AuthFooter>
            Ingat password kamu? <AuthTextLink href="/auth/login">Masuk</AuthTextLink>
          </AuthFooter>
        </>
      ) : (
        <div role="status">
          <span className="flex h-12 w-12 items-center justify-center rounded-md bg-primary-tint text-primary-strong">
            <MailIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-[26px] font-bold leading-tight tracking-[-0.02em] text-foreground">
            Periksa email kamu
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Jika alamat ini terhubung dengan akun Smartify, email berisi tautan atur ulang password sudah dikirim.
            Buka pesannya, ketuk <span className="font-semibold text-foreground">Atur password baru</span>, lalu buat
            password yang kuat.
          </p>
          <p className="mt-4 rounded-md border border-border bg-soft px-4 py-3 text-sm leading-relaxed text-muted">
            Tidak melihat email? Periksa folder spam atau promosi. Tautan biasanya berlaku satu jam demi keamanan
            akun kamu.
          </p>
          <Link href="/auth/login" className="btn-primary mt-6 w-full">
            Kembali ke halaman masuk
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
