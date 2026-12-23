"use client";

import { useEffect } from "react";
import "@/lib/pwa/install-prompt";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((error: unknown) => {
      console.error("Service worker gagal didaftarkan", error);
    });
  }, []);

  return null;
}
