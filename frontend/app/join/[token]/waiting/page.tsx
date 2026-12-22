"use client";

import { use, useEffect, useState, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase/client";
import { Loader2, ShieldAlert } from "lucide-react";
import { AuthBackdrop } from "@/components/auth/AuthShowcase";
import { NameSlides } from "@/components/classroom/NameSlides";
import { Skeleton } from "@/components/ui/Skeleton";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";
import { readJson } from "@/lib/api/client";

interface WaitingQuizInfo {
  judul: string;
  totalSoal: number;
  durasiMenit: number;
}

function Lobby({ children }: { children: ReactNode }) {
  return (
    <main className="brand-night relative flex min-h-dvh w-full flex-col overflow-x-hidden px-4 py-4 text-white sm:px-6 sm:py-6">
      <AuthBackdrop />
      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col">{children}</div>
    </main>
  );
}

const COUNTDOWN_START = 3;

export default function StudentWaitingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const router = useRouter();
  const { token } = use(params);
  const [kuisId, setKuisId] = useState<number | null>(null);
  const [sesiId, setSesiId] = useState<number | null>(null);
  const [nama, setNama] = useState("");
  const [namaPeserta, setNamaPeserta] = useState<string[]>([]);
  const [quizInfo, setQuizInfo] = useState<WaitingQuizInfo | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const redirectToResultWhenReady = useCallback(
    async (t: string) => {
      try {
        const res = await fetch(`/api/join/${t}/result?ready=1`, { cache: "no-store" });
        const data = await readJson(res);
        if (res.ok && data.ready) {
          router.replace(`/join/${t}/result`);
        } else if (!res.ok) {
          console.error(`Failed to verify quiz result before navigation: HTTP ${res.status}`);
        }
      } catch (error) {
        console.error("Failed to verify quiz result before navigation:", error);
      }
    },
    [router],
  );

  useEffect(() => {
    async function initWaiting(t: string) {
      try {
        const res = await fetch(`/api/join/${t}`);
        const data = await readJson(res);
        if (data.status === "ongoing") {
          router.replace(`/join/${t}/play`);
          return;
        }

        if (data.status === "selesai" || data.status === "finished") {
          await redirectToResultWhenReady(t);
          return;
        }

        if (!res.ok) {
          router.replace(`/join/${t}`);
          return;
        }

        setKuisId(data.kuisId);
        setSesiId(data.sesiId);
        setNamaPeserta(data.namaPeserta ?? []);
        setQuizInfo({ judul: data.judul, totalSoal: data.totalSoal, durasiMenit: data.durasiMenit });

        const meRes = await fetch(`/api/join/${t}/me`);
        const meData = await readJson(meRes);
        if (meData.nama) setNama(meData.nama);

        setIsReady(true);
      } catch {
        router.replace(`/join/${t}`);
      }
    }

    void initWaiting(token);
  }, [token, router, redirectToResultWhenReady]);

  const syncQuizStatus = useCallback(
    async (t: string) => {
      try {
        const res = await fetch(`/api/join/${t}`, { cache: "no-store" });
        const data = await readJson(res);

        if (data.isRegistered === false) {
          router.replace(`/join/${t}?kicked=1`);
        } else if (data.status === "ongoing") {
          setCountdown((current) => current ?? COUNTDOWN_START);
        } else if (data.status === "selesai" || data.status === "finished") {
          await redirectToResultWhenReady(t);
        } else if (res.status === 404) {
          router.replace(`/join/${t}`);
        } else if (Array.isArray(data.namaPeserta)) {
          setNamaPeserta(data.namaPeserta);
        }
      } catch (error) {
        console.error("Failed to sync waiting-room quiz status:", error);
      }
    },
    [router, redirectToResultWhenReady],
  );

  useEffect(() => {
    if (!kuisId || !sesiId || !token) return;

    const channel = supabase
      .channel(`quiz-${token}`, { config: { private: false } })
      .on(
        "broadcast",
        { event: "quiz-updated" },
        () => {
          void syncQuizStatus(token);
        },
      )
      .subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          void syncQuizStatus(token);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Waiting-room realtime subscription failed:", error ?? status);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [kuisId, sesiId, token, syncQuizStatus]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      router.replace(`/join/${token}/play`);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, router, token]);

  if (countdown !== null) {
    return (
      <Lobby>
        <div role="status" aria-live="assertive" className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-xl font-semibold">Kuis dimulai</p>
          <p
            key={countdown}
            className="mt-4 animate-[pop-in_600ms_ease-out] text-[10rem] font-bold leading-none tabular-nums motion-reduce:animate-none"
          >
            {countdown}
          </p>
        </div>
      </Lobby>
    );
  }

  if (!isReady || !quizInfo) {
    return (
      <Lobby>
        <div className="flex flex-1 flex-col items-center justify-center gap-4" aria-busy="true">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-6 h-28 w-full max-w-md" />
        </div>
      </Lobby>
    );
  }

  return (
    <Lobby>
      <header className="flex justify-center pt-2">
        <Image src="/logo_smartify_white.svg" alt="Smartify" width={150} height={35} priority />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <p className="break-words text-base text-white/85">{quizInfo.judul}</p>
        <p className="mt-1 text-sm tabular-nums text-white/70">
          {quizInfo.totalSoal} soal, {quizInfo.durasiMenit} menit
        </p>
        <h1 className="mt-2 break-words text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">
          {nama ? `Berhasil masuk, ${nama}!` : "Berhasil masuk!"}
        </h1>
        <p role="status" className="mt-4 flex items-center gap-2 text-base font-semibold">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Menunggu guru memulai kuis
        </p>

        <h2 className="mt-10 text-sm font-semibold text-white/85">{namaPeserta.length} siswa di ruang tunggu</h2>
        <div className="mt-4 w-full">
          <NameSlides names={namaPeserta} selfName={nama} />
        </div>
      </div>

      <p className="flex items-start gap-3 rounded-xl bg-card p-4 text-sm text-foreground">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        Jangan pindah tab atau membuka aplikasi lain. Pada pelanggaran ke-{MAX_TAB_VIOLATIONS}, jawaban langsung dikumpulkan.
      </p>
    </Lobby>
  );
}
