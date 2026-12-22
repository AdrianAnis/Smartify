"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/dashboard/AppShell";
import { buildSiswaBreadcrumbs } from "@/lib/dashboard/breadcrumbs";
import { STUDENT_HOME } from "@/lib/auth/roles";
import { SISWA_NAV_GROUPS } from "@/lib/siswa/nav-items";

export function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AppShell groups={SISWA_NAV_GROUPS} homeHref={STUDENT_HOME} crumbs={buildSiswaBreadcrumbs(pathname)}>
      {children}
    </AppShell>
  );
}
