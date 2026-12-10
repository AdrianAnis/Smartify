"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthAlert, AuthTextLink } from "@/components/auth/AuthFields";

interface VerifyFormProps {
  emailParam: string;
}

export default function VerifyForm({ emailParam: email }: VerifyFormProps) {
  const router = useRouter();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpChange = (index: number, value: string) => {
    const val = value.replace(/\D/g, "");
    
    if (val.length > 1) {
      const chars = val.split("").slice(0, 6);
      const pasteOtp = [...otp];
      chars.forEach((char, i) => {
        if (index + i < 6) pasteOtp[index + i] = char;
      });
      setOtp(pasteOtp);
      const nextIndex = Math.min(index + chars.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);

    if (val && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCode = otp.join("");
    if (finalCode.length < 6) {
      setError("Masukkan 6 digit kode verifikasi");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: finalCode }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setSuccess("Email berhasil diverifikasi! Mengarahkan ke halaman login...");
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email) {
      setError("Masukkan email terlebih dahulu");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess("Kode verifikasi baru telah dikirim ke email Anda");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      formTitle="Verifikasi email"
      formDescription={
        <>
          Kode 6 digit sudah dikirim ke <span className="font-semibold text-foreground">{email}</span>. Periksa kotak
          masuk atau folder spam.
        </>
      }
    >
      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {success && <AuthAlert tone="success">{success}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-foreground">Kode verifikasi</legend>
          <div className="flex justify-between gap-2 sm:gap-3">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label={`Digit ${index + 1} dari ${otp.length}`}
                maxLength={6}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="field-input h-14 min-w-0 flex-1 px-0 text-center text-2xl font-semibold tabular-nums sm:h-16"
                required
              />
            ))}
          </div>
        </fieldset>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Memproses..." : "Verifikasi email"}
        </button>
      </form>

      <div className="mt-7 flex flex-col items-center gap-2 text-sm text-muted">
        <button
          type="button"
          onClick={handleResendCode}
          disabled={loading}
          className="focus-ring min-h-11 rounded-md px-3 font-semibold text-primary-strong underline-offset-4 hover:underline disabled:opacity-50"
        >
          Kirim ulang kode
        </button>
        <p>
          <AuthTextLink href="/auth/login">Kembali ke halaman masuk</AuthTextLink>
        </p>
      </div>
    </AuthLayout>
  );
}
