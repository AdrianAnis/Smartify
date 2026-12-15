"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { STUDENT_SHOWCASE_COPY } from "@/components/auth/AuthShowcase";
import { QuizFacts } from "@/components/quiz/QuizFacts";
import { Skeleton } from "@/components/ui/Skeleton";
import { AlertCircle, Loader2, ArrowRight } from "lucide-react";

interface KuisInfo {
  sesiId: number;
  kuisId: number;
  judul: string;
  totalSoal: number;
  durasiMenit: number;
  status: string;
  isRegistered?: boolean;
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const router = useRouter();
  const { token } = use(params);
  const [kuisInfo, setKuisInfo] = useState<KuisInfo | null>(null);
  const [nama, setNama] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    async function fetchKuisInfo(t: string) {
      try {
        const res = await fetch(`/api/join/${t}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Tautan tidak valid.");
          return;
        }

        if (data.isRegistered) {
          if (data.status === "ongoing") {
            router.replace(`/join/${t}/play`);
            return;
          }
          if (data.status === "waiting") {
            router.replace(`/join/${t}/waiting`);
            return;
          }
          if (data.status === "selesai") {
            router.replace(`/join/${t}/result`);
            return;
          }
        }

        setKuisInfo(data);
        if (new URLSearchParams(window.location.search).get("kicked") === "1") {
          setNotice("Kamu dikeluarkan dari ruang tunggu oleh guru. Isi nama lagi jika ingin bergabung kembali.");
        }
      } catch {
        setError("Tidak dapat memuat informasi kuis.");
      } finally {
        setIsLoading(false);
      }
    }

    void fetchKuisInfo(token);
  }, [token, router]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setIsJoining(true);

    try {
      const res = await fetch(`/api/join/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: nama.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal bergabung.");
        return;
      }
      router.push(`/join/${token}/waiting`);
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setIsJoining(false);
    }
  }

  if (isLoading) {
    return (
      <AuthLayout showcase showcaseCopy={STUDENT_SHOWCASE_COPY}>
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="mx-auto h-8 w-52" />
          <Skeleton className="mx-auto h-4 w-64" />
          <div className="pt-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-12 w-full" />
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </AuthLayout>
    );
  }

  if (error && !kuisInfo) {
    return (
      <AuthLayout showcase showcaseCopy={STUDENT_SHOWCASE_COPY} formTitle="Tidak bisa bergabung" formDescription={error}>
        <p className="text-sm text-muted">Minta gurumu mengirim tautan atau kode QR yang baru.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      showcase
      showcaseCopy={STUDENT_SHOWCASE_COPY}
      formTitle={kuisInfo?.judul}
      formDescription="Tulis namamu, lalu tunggu guru memulai kuis."
    >
      {kuisInfo && <QuizFacts totalSoal={kuisInfo.totalSoal} durasiMenit={kuisInfo.durasiMenit} />}

      <form onSubmit={handleJoin} className="mt-6 space-y-4">
        <div>
          <label htmlFor="nama" className="block text-sm font-medium text-label">
            Nama kamu
          </label>
          <input
            id="nama"
            type="text"
            autoComplete="off"
            autoFocus
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama lengkap"
            maxLength={50}
            className="field-input mt-2 px-4"
            required
          />
        </div>

        {notice && (
          <p role="status" className="flex items-start gap-2.5 rounded-md border border-warning/40! bg-warning-subtle p-3 text-sm text-warning-text">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2.5 rounded-md border border-danger-border! bg-danger-subtle p-3 text-sm text-danger-text">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <button type="submit" disabled={isJoining || !nama.trim()} className="btn-primary w-full">
          {isJoining ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Bergabung...
            </>
          ) : (
            <>
              Masuk ruang tunggu
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
