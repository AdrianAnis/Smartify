"use client";

import { LogOutIcon } from "lucide-react";
import { useLogout } from "@/lib/auth/use-logout";

export function LogoutSection() {
  const { logout, loggingOut } = useLogout();

  return (
    <section aria-labelledby="logout-title" className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div>
        <h2 id="logout-title" className="text-xl font-bold text-foreground">
          Keluar dari akun
        </h2>
        <p className="mt-1 text-base text-muted">Akhiri sesi di perangkat ini. Untuk masuk lagi, guru perlu login ulang.</p>
      </div>
      <button type="button" onClick={logout} disabled={loggingOut} className="btn-outline w-full shrink-0 border-danger-text text-danger-text sm:w-auto">
        <LogOutIcon aria-hidden="true" className="h-5 w-5" />
        {loggingOut ? "Sedang keluar..." : "Keluar"}
      </button>
    </section>
  );
}
