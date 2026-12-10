"use client";

import { useEffect, useState } from "react";
import { requestJson } from "@/lib/api/client";
import type { AttentionEntry } from "./attention";

export type AttentionState = { status: "loading" } | { status: "error" } | { status: "ready"; items: AttentionEntry[] };

export function useAttention() {
  const [state, setState] = useState<AttentionState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    requestJson<{ items: AttentionEntry[] }>("/api/dashboard/perhatian")
      .then(({ items }) => {
        if (!cancelled) setState({ status: "ready", items });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
