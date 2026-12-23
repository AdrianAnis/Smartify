"use client";

import { useState } from "react";
import { InstallDialog } from "@/components/pwa/InstallDialog";
import { showInstallPrompt } from "@/lib/pwa/install-prompt";
import { useInstallMethod } from "@/lib/pwa/use-install-method";

export function InstallSection({ className = "" }: { className?: string }) {
  const method = useInstallMethod();
  const [guideOpen, setGuideOpen] = useState(false);

  if (!method) return null;

  const install = () => {
    if (method === "ios") setGuideOpen(true);
    else void showInstallPrompt();
  };

  return (
    <section
      aria-labelledby="install-title"
      className={`flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8 ${className}`}
    >
      <div>
        <h2 id="install-title" className="text-xl font-bold text-foreground">
          Aplikasi Smartify
        </h2>
        <p className="mt-1 text-base text-muted">Pasang di perangkat ini supaya bisa dibuka langsung dari ikonnya.</p>
      </div>
      <button type="button" onClick={install} className="btn-outline w-full shrink-0 sm:w-auto">
        Pasang aplikasi
      </button>
      <InstallDialog open={guideOpen} method={method} onClose={() => setGuideOpen(false)} />
    </section>
  );
}
