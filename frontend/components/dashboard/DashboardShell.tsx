"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "@/components/dashboard/AppShell";
import { PlanButton } from "@/components/dashboard/PlanButton";
import { AsistenLauncher } from "@/components/asisten/AsistenLauncher";
import { ASISTEN_ENABLED } from "@/lib/asisten/feature";
import { buildBreadcrumbs } from "@/lib/dashboard/breadcrumbs";
import { NAV_GROUPS } from "@/lib/dashboard/nav-items";
import { useLocalStorageNumber } from "@/lib/hooks/use-local-storage-number";
import { ASISTEN_DEFAULT_WIDTH, ASISTEN_MAX_WIDTH, ASISTEN_MIN_WIDTH, ASISTEN_WIDTH_STORAGE_KEY } from "@/lib/asisten/layout";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [asistenOpen, setAsistenOpen] = useState(false);
  const [asistenResizing, setAsistenResizing] = useState(false);
  const [asistenWidth, setAsistenWidth] = useLocalStorageNumber(
    ASISTEN_WIDTH_STORAGE_KEY,
    ASISTEN_DEFAULT_WIDTH,
    ASISTEN_MIN_WIDTH,
    ASISTEN_MAX_WIDTH,
  );

  return (
    <AppShell
      groups={NAV_GROUPS}
      homeHref="/dashboard"
      crumbs={buildBreadcrumbs(pathname)}
      actions={<PlanButton />}
      style={{ "--asisten-w": `min(${asistenWidth}px, 40vw)` } as React.CSSProperties}
      animatePadding={!asistenResizing}
      contentClassName={asistenOpen ? "lg:pr-[var(--asisten-w)]" : ""}
      aside={
        ASISTEN_ENABLED && (
          <AsistenLauncher
            open={asistenOpen}
            onOpenChange={setAsistenOpen}
            width={asistenWidth}
            onWidthChange={setAsistenWidth}
            onResizingChange={setAsistenResizing}
          />
        )
      }
    >
      {children}
    </AppShell>
  );
}
