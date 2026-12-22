"use client";

import { useEffect } from "react";

export function useAutoRefresh(refresh: () => void, enabled: boolean, intervalMs = 20_000) {
  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;

    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(refresh, intervalMs);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refresh();
        start();
      } else {
        window.clearInterval(timer);
      }
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refresh, enabled, intervalMs]);
}
