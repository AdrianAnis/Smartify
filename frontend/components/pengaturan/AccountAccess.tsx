"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { LoadError } from "@/components/ui/LoadError";
import { errorMessage, postJson, requestJson } from "@/lib/api/client";

interface AccountInfo {
  googleTerhubung: boolean;
  punyaPassword: boolean;
}

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; info: AccountInfo };

function loginMethodText({ googleTerhubung, punyaPassword }: AccountInfo) {
  if (googleTerhubung && punyaPassword) return "Email dan kata sandi. Akun Google juga terhubung, jadi bisa masuk dengan tombol Google.";
  if (googleTerhubung) return "Google. Akun ini dibuat lewat tombol Masuk dengan Google.";
  return "Email dan kata sandi.";
}

export function AccountAccess({ email }: { email: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    requestJson<AccountInfo>("/api/user/akun", undefined, "Info akun belum bisa dimuat")
      .then((info) => {
        if (!cancelled) setState({ status: "ready", info });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Info akun belum bisa dimuat") });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleReset = async () => {
    setSending(true);
    setError("");
    try {
      await postJson("/api/auth/forgot-password", { email }, "Tautan belum terkirim");
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, "Tautan belum terkirim. Coba lagi sebentar lagi."));
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-labelledby="access-title" className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-8">
      <h2 id="access-title" className="text-xl font-bold text-foreground">
        Cara masuk dan kata sandi
      </h2>

      {state.status === "loading" && (
        <div className="mt-6" aria-busy="true">
          <span className="sr-only" role="status">
            Memuat info akun
          </span>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-3 h-5 w-full max-w-md" />
          <Skeleton className="mt-6 h-12 w-64 max-w-full" />
        </div>
      )}

      {state.status === "error" && (
        <div className="mt-6">
          <LoadError
            title="Info akun belum bisa dimuat"
            message={state.message}
            onRetry={() => {
              setState({ status: "loading" });
              setReloadKey((key) => key + 1);
            }}
          />
        </div>
      )}

      {state.status === "ready" && (
        <>
          <dl className="mt-6">
            <dt className="text-base font-semibold text-foreground">Akun ini masuk dengan</dt>
            <dd className="mt-1 max-w-2xl text-base text-muted">{loginMethodText(state.info)}</dd>
          </dl>

          {state.info.punyaPassword ? (
            <div className="mt-6">
              <p className="max-w-2xl text-base text-muted">
                Untuk mengganti kata sandi, kami kirim tautan ke <span className="break-all font-semibold text-foreground">{email}</span>. Setelah
                kata sandi diganti, guru perlu masuk lagi di semua perangkat.
              </p>
              {error && (
                <p role="alert" className="mt-4 rounded-md border border-danger-border bg-danger-subtle px-4 py-3 text-base text-danger-text">
                  {error}
                </p>
              )}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="button" onClick={handleReset} disabled={sending} className="btn-outline w-full sm:w-auto">
                  {sending ? "Mengirim tautan..." : sent ? "Kirim ulang tautan" : "Kirim tautan atur ulang password"}
                </button>
                <p role="status" className="text-base font-medium text-emerald-800">
                  {sent ? "Tautan terkirim. Cek kotak masuk, dan folder spam bila belum ada." : ""}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-6 max-w-2xl text-base text-muted">
              Akun ini belum punya kata sandi Smartify, jadi tidak ada yang perlu diatur ulang. Untuk mengganti kata sandi, ubah lewat akun Google.
            </p>
          )}
        </>
      )}
    </section>
  );
}
