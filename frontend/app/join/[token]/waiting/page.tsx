"use client";

import { use, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { Clock, Loader2, Save, ShieldAlert } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { QuizFacts } from "@/components/quiz/QuizFacts";
import { Skeleton } from "@/components/ui/Skeleton";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";

interface WaitingQuizInfo {
  judul: string;
  totalSoal: number;
  durasiMenit: number;
}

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
  const [jumlahPeserta, setJumlahPeserta] = useState(0);
  const [quizInfo, setQuizInfo] = useState<WaitingQuizInfo | null>(null);
  const [isReady, setIsReady] = useState(false);

  const redirectToResultWhenReady = useCallback(
    async (t: string) => {
      try {
        const res = await fetch(`/api/join/${t}/result?ready=1`, { cache: "no-store" });
        const data = await res.json();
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
        const data = await res.json();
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
        setJumlahPeserta(data.jumlahPeserta ?? 0);
        setQuizInfo({ judul: data.judul, totalSoal: data.totalSoal, durasiMenit: data.durasiMenit });

        const meRes = await fetch(`/api/join/${t}/me`);
        const meData = await meRes.json();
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
        const data = await res.json();

        if (data.isRegistered === false) {
          router.replace(`/join/${t}?kicked=1`);
        } else if (data.status === "ongoing") {
          router.replace(`/join/${t}/play`);
        } else if (data.status === "selesai" || data.status === "finished") {
          await redirectToResultWhenReady(t);
        } else if (res.status === 404) {
          router.replace(`/join/${t}`);
        } else if (typeof data.jumlahPeserta === "number") {
          setJumlahPeserta(data.jumlahPeserta);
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

  if (!isReady || !quizInfo) {
    return (
      <AuthLayout>
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="mx-auto h-8 w-44" />
          <Skeleton className="mx-auto h-4 w-56" />
          <Skeleton className="mt-6 h-36 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </AuthLayout>
    );
  }

  const rules = [
    {
      icon: ShieldAlert,
      text: `Jangan pindah tab atau membuka aplikasi lain. Pada pelanggaran ke-${MAX_TAB_VIOLATIONS}, jawabanmu langsung dikumpulkan.`,
    },
    { icon: Save, text: "Jawabanmu tersimpan otomatis setiap kali dipilih atau diketik." },
    { icon: Clock, text: "Kalau waktu habis, jawaban dikumpulkan sendiri." },
  ];

  return (
    <AuthLayout formTitle={nama ? `Halo, ${nama}!` : "Halo!"} formDescription={quizInfo.judul}>
      <div className="space-y-5">
        <QuizFacts
          totalSoal={quizInfo.totalSoal}
          durasiMenit={quizInfo.durasiMenit}
          jumlahPeserta={jumlahPeserta}
        />

        <div role="status" className="flex items-start gap-3 rounded-md border border-primary! p-4">
          <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-base font-semibold text-foreground">Menunggu guru memulai kuis</p>
            <p className="mt-0.5 text-sm text-muted">Soal akan terbuka sendiri, tidak perlu dimuat ulang.</p>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold text-foreground">Sebelum mulai</h2>
          <ul className="mt-3 space-y-3">
            {rules.map((rule) => (
              <li key={rule.text} className="flex items-start gap-3 text-sm text-muted">
                <rule.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {rule.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AuthLayout>
  );
}
