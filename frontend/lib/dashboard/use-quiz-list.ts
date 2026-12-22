"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toAnswerMode, type AnswerMode, type QuizStatus } from "@/lib/quiz/labels";
import { readJson } from "@/lib/api/client";

export interface QuizListItem {
  public_id: string;
  judul: string;
  total_soal: number;
  status: QuizStatus;
  mode_jawaban: AnswerMode;
  created_at: string;
}

type QuizListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; quizzes: QuizListItem[] };

function toQuizListItem(raw: unknown): QuizListItem | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.public_id !== "string" || typeof row.judul !== "string") return null;
  return {
    public_id: row.public_id,
    judul: row.judul,
    total_soal: typeof row.total_soal === "number" ? row.total_soal : 0,
    status: (typeof row.status === "string" ? row.status : "draft") as QuizStatus,
    mode_jawaban: toAnswerMode(row.mode_jawaban),
    created_at: typeof row.created_at === "string" ? row.created_at : "",
  };
}

export function isRunningStatus(status: QuizStatus) {
  return status === "waiting" || status === "ongoing";
}

export function formatQuizDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function useQuizList() {
  const router = useRouter();
  const [state, setState] = useState<QuizListState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (res.status === 401) {
          router.replace("/auth/login");
          return;
        }
        const data: unknown = await readJson(res);
        const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
        if (!res.ok) {
          throw new Error(typeof record.error === "string" ? record.error : "Daftar kuis belum bisa dimuat");
        }
        const rows = Array.isArray(record.quizzes) ? record.quizzes : [];
        const quizzes = rows.map(toQuizListItem).filter((quiz): quiz is QuizListItem => quiz !== null);
        if (!cancelled) setState({ status: "ready", quizzes });
      } catch (err) {
        if (!cancelled) {
          setState({
            status: "error",
            message: err instanceof Error && err.message ? err.message : "Daftar kuis belum bisa dimuat",
          });
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [router, reloadKey]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }, []);

  return { state, retry };
}
