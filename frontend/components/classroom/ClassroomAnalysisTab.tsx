import { useState, useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCw } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ClassroomInsight } from "@/lib/quiz/types";

export function ClassroomAnalysisTab({ kuisId }: { kuisId: string }) {
  const [analysis, setAnalysis] = useState<ClassroomInsight | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [locked, setLocked] = useState(false);

  const retry = () => {
    setError(null);
    setLoading(true);
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    async function loadAnalysis() {
      try {
        const res = await fetch("/api/ai/classroom-analysis", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kuisId }),
        });
        const data = await res.json().catch(() => ({}));

        if (data.pending) {
          setPendingMessage(data.message);
          return;
        }

        if (res.status === 403 && data.code === "SUBSCRIPTION_LIMIT") {
          setLocked(true);
          return;
        }

        if (!res.ok) throw new Error(data.error || "Gagal membuat analisis");
        setAnalysis(data.analysis);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal membuat analisis");
      } finally {
        setLoading(false);
      }
    }
    loadAnalysis();
  }, [kuisId, attempt]);

  if (analysis) {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {analysis.topics.length > 0 ? "Materi yang perlu diulang" : "Pemahaman siswa sudah baik"}
          </h2>
          <p className="mt-2 text-base text-muted">{analysis.summary}</p>
        </div>

        <ol className="space-y-4">
          {analysis.topics.map((item, index) => (
            <li key={item.materi} className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold text-foreground">
                  {index + 1}. {item.materi}
                </h3>
                <span className="rounded-md bg-danger-subtle px-3 py-1 text-base font-semibold text-danger-text">
                  {item.error_percentage}% siswa salah
                </span>
              </div>

              <h4 className="mt-5 text-base font-bold text-muted">Kenapa siswa salah</h4>
              <p className="mt-1 max-w-3xl text-lg leading-relaxed text-muted">{item.why_difficult}</p>

              <h4 className="mt-5 text-base font-bold text-primary-strong">Cara menjelaskan ulang</h4>
              <p className="mt-1 max-w-3xl text-lg leading-relaxed text-foreground">{item.strategy}</p>

              {item.students && item.students.length > 0 && (
                <>
                  <h4 className="mt-5 text-base font-bold text-muted">Siswa yang perlu dibantu</h4>
                  <p className="mt-1 max-w-3xl text-lg leading-relaxed text-foreground">
                    {item.students.map((student) => student.nama).join(", ")}
                  </p>
                </>
              )}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div>
      <div className="rounded-xl bg-card p-6 border border-border overflow-hidden">
        {locked && !loading && (
          <div className="text-center py-8">
            <h3 className="text-lg text-foreground font-bold mb-2">AI Insight butuh paket aktif</h3>
            <p className="text-base text-muted max-w-md mx-auto mb-4">
              Pilih paket Starter atau Pro untuk melihat materi yang paling banyak belum dipahami siswa beserta strategi perbaikannya.
            </p>
            <Link
              href="/dashboard/billing"
              className="btn-primary"
            >
              Pilih paket
            </Link>
          </div>
        )}

        {error && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl bg-danger-subtle p-4 text-base font-medium text-danger-text sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={retry}
              className="btn-outline shrink-0"
            >
              <RotateCw className="h-4 w-4" />
              Coba lagi
            </button>
          </div>
        )}

        {pendingMessage && !loading && (
          <div className="text-center py-8">
            <h3 className="text-lg text-foreground font-bold mb-2">Belum Ada Analisis</h3>
            <p className="text-base text-muted max-w-md mx-auto">
              {pendingMessage}
            </p>
          </div>
        )}

        {!analysis && !pendingMessage && !error && !loading && !locked && (
          <div className="text-center py-8">
            <h3 className="text-lg text-foreground font-bold mb-2">Belum Ada Analisis</h3>
            <p className="text-base text-muted max-w-md mx-auto">
              Analisis akan digenerate otomatis ketika seluruh siswa telah menyelesaikan kuis ini.
            </p>
          </div>
        )}

        {loading && (
          <div className="space-y-8" aria-busy="true">
            <div className="space-y-2">
              <p className="text-base text-muted">Smartify menganalisis pola jawaban siswa...</p>
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-4 w-full max-w-lg" />
            </div>
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-5 w-40" />
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/6" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
