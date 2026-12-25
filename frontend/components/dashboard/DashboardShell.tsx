"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/dashboard/AppShell";
import { PlanButton } from "@/components/dashboard/PlanButton";
import { buildBreadcrumbs } from "@/lib/dashboard/breadcrumbs";
import { NAV_GROUPS } from "@/lib/dashboard/nav-items";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AppShell groups={NAV_GROUPS} homeHref="/dashboard" crumbs={buildBreadcrumbs(pathname)} actions={<PlanButton />}>
      {children}
    </AppShell>
  );
}
