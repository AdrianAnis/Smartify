"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ProGate } from "@/components/pro/ProGate";
import { FeatureHeader } from "@/components/pro/FeatureHeader";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetupStep } from "@/components/paper/SetupStep";
import { UploadStep } from "@/components/paper/UploadStep";
import { ReviewStep, SavedPanel } from "@/components/paper/ReviewStep";
import { PAPER_STEPS, type PaperDetail, type PaperOverview } from "@/components/paper/types";
import { errorMessage, requestJson } from "@/lib/api/client";

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; overview: PaperOverview };
type View = "auto" | "setup" | "upload";

const POLL_MS = 4000;

function stepFor(detail: PaperDetail | null, view: View) {
  if (!detail || view === "setup") return 0;
  if (view === "upload" || detail.pemeriksaan.status === "disiapkan") return 1;
  return 2;
}

function PaperWorkspace({ quizId }: { quizId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [view, setView] = useState<View>("auto");

  useEffect(() => {
    let cancelled = false;
    requestJson<PaperOverview>(`/api/quiz/${quizId}/pemeriksaan`, undefined, "Data pemeriksaan belum bisa dimuat")
      .then((overview) => {
        if (!cancelled) setState({ status: "ready", overview });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err, "Data pemeriksaan belum bisa dimuat") });
      });
    return () => {
      cancelled = true;
    };
  }, [quizId, reloadKey]);

  const processingId =
    state.status === "ready" && state.overview.detail?.pemeriksaan.status === "diproses" ? state.overview.detail.pemeriksaan.id : null;

  useEffect(() => {
    if (!processingId) return;
    const timer = window.setInterval(() => {
      requestJson<{ detail: PaperDetail }>(`/api/pemeriksaan/${processingId}`)
        .then(({ detail }) =>
          setState((prev) => (prev.status === "ready" ? { status: "ready", overview: { ...prev.overview, detail } } : prev)),
        )
        .catch(() => undefined);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [processingId]);

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4">
        <span className="sr-only" role="status">
          Memuat pemeriksaan
        </span>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <LoadError
        title="Pemeriksaan belum bisa dibuka"
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  const { overview } = state;
  const { detail } = overview;
  const setDetail = (next: PaperDetail) => {
    setState({ status: "ready", overview: { ...overview, detail: next } });
    setView("auto");
  };

  const header = (current: number) => (
    <FeatureHeader
      title="Pemeriksaan kertas"
      steps={PAPER_STEPS}
      current={current}
      quizTitle={overview.kuis.judul}
      changeHref="/dashboard/pemeriksaan-kertas"
    />
  );

  if (detail?.pemeriksaan.status === "disimpan") {
    return (
      <div>
        {header(2)}
        <SavedPanel quizId={overview.kuis.id} />
      </div>
    );
  }

  const step = stepFor(detail, view);

  return (
    <div>
      {header(step)}
      {step === 0 && (
        <SetupStep
          key={detail?.pemeriksaan.id ?? "baru"}
          quizId={quizId}
          soal={overview.soal}
          detail={detail}
          onSaved={(next) => {
            setDetail(next);
            setView("upload");
          }}
        />
      )}
      {step === 1 && detail && (
        <UploadStep detail={detail} quota={overview.kuota} onChange={setDetail} onEditSetup={() => setView("setup")} />
      )}
      {step === 2 && detail && <ReviewStep detail={detail} onChange={setDetail} onAddSheets={() => setView("upload")} />}
    </div>
  );
}

export default function PaperCheckQuizPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ProGate feature="paperCheck">
      <PaperWorkspace quizId={id} />
    </ProGate>
  );
}
