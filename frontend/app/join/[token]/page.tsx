"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { STUDENT_SHOWCASE_COPY } from "@/components/auth/AuthShowcase";
import { QuizFacts } from "@/components/quiz/QuizFacts";
import { Skeleton } from "@/components/ui/Skeleton";
import { AlertCircle, Loader2 } from "lucide-react";
import { readJson } from "@/lib/api/client";
import { studentRegisterHref } from "@/lib/auth/roles";

interface KuisInfo {
  sesiId: number;
  kuisId: number;
  judul: string;
  totalSoal: number;
  durasiMenit: number;
  status: string;
  isRegistered?: boolean;
  kuisKelas?: boolean;
  namaAkun?: string | null;
  namaKelas?: string | null;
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
  const [needsLogin, setNeedsLogin] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    async function fetchKuisInfo(t: string) {
      try {
        const res = await fetch(`/api/join/${t}`);
        const data = await readJson(res);
        if (!res.ok) {
          setError(data.error ?? "Tautan tidak valid.");
          setNeedsLogin(data.perluMasuk === true);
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
          setNotice("Guru mengeluarkan peserta dari ruang tunggu. Isi nama lagi jika ingin bergabung kembali.");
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
        body: JSON.stringify(kuisInfo?.kuisKelas ? {} : { nama: nama.trim() }),
      });
      const data = await readJson(res);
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
          <span className="sr-only" role="status">
            Memuat kuis
          </span>
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="mt-2 h-28 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </AuthLayout>
    );
  }

  if (error && !kuisInfo) {
    const joinPath = `/join/${token}`;
    return (
      <AuthLayout showcase showcaseCopy={STUDENT_SHOWCASE_COPY} formTitle="Tidak bisa bergabung" formDescription={error}>
        {needsLogin ? (
          <div className="space-y-3">
            <Link href={`/auth/login?redirect=${encodeURIComponent(joinPath)}`} className="btn-primary w-full">
              Masuk dengan akun siswa
            </Link>
            <Link
              href={studentRegisterHref(joinPath)}
              className="btn-secondary w-full"
            >
              Buat akun siswa
            </Link>
          </div>
        ) : (
          <p className="text-sm text-muted">Minta guru mengirim tautan atau kode QR yang baru.</p>
        )}
      </AuthLayout>
    );
  }

  const isClassQuiz = Boolean(kuisInfo?.kuisKelas);
  const facts = kuisInfo
    ? [
        ...(isClassQuiz && kuisInfo.namaKelas ? [{ label: "Kelas", value: kuisInfo.namaKelas }] : []),
        { label: "Jumlah soal", value: `${kuisInfo.totalSoal} soal` },
        { label: "Waktu mengerjakan", value: `${kuisInfo.durasiMenit} menit` },
        ...(isClassQuiz && kuisInfo.namaAkun ? [{ label: "Masuk sebagai", value: kuisInfo.namaAkun }] : []),
      ]
    : [];

  return (
    <AuthLayout showcase showcaseCopy={STUDENT_SHOWCASE_COPY}>
      <h1 className="break-words text-2xl font-bold leading-tight tracking-[-0.02em] text-foreground">{kuisInfo?.judul}</h1>
      <p className="mt-2 text-base text-muted">
        {isClassQuiz
          ? "Waktu mulai berjalan saat guru menekan Mulai. Nilai Anda masuk ke rekap kelas."
          : "Tulis nama Anda, lalu tunggu guru memulai kuis."}
      </p>

      <div className="mt-6">
        <QuizFacts items={facts} />
      </div>

      <form onSubmit={handleJoin} className="mt-6 space-y-4">
        {!isClassQuiz && (
          <div>
            <label htmlFor="nama" className="block text-base font-semibold text-foreground">
              Nama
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
              className="field-input mt-2"
              required
            />
          </div>
        )}

        {notice && (
          <p role="status" className="flex items-start gap-2.5 rounded-md border border-warning/40! bg-warning-subtle p-3 text-base text-warning-text">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2.5 rounded-md border border-danger-border! bg-danger-subtle p-3 text-base text-danger-text">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <button type="submit" disabled={isJoining || (!isClassQuiz && !nama.trim())} className="btn-primary w-full">
          {isJoining ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Bergabung...
            </>
          ) : (
            "Masuk ruang tunggu"
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
