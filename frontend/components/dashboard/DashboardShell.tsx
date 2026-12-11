"use client";

import { useState } from "react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";
import { MobileBottomNav } from "@/components/dashboard/MobileBottomNav";
import { PageContainer } from "@/components/ui/PageContainer";
import { AsistenLauncher } from "@/components/asisten/AsistenLauncher";
import { ASISTEN_ENABLED } from "@/lib/asisten/feature";
import { useLocalStorageBoolean } from "@/lib/hooks/use-local-storage-boolean";
import { useLocalStorageNumber } from "@/lib/hooks/use-local-storage-number";
import { ASISTEN_DEFAULT_WIDTH, ASISTEN_MAX_WIDTH, ASISTEN_MIN_WIDTH, ASISTEN_WIDTH_STORAGE_KEY } from "@/lib/asisten/layout";

const COLLAPSE_STORAGE_KEY = "smartify-sidebar-collapsed";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useLocalStorageBoolean(COLLAPSE_STORAGE_KEY);
  const [asistenOpen, setAsistenOpen] = useState(false);
  const [asistenResizing, setAsistenResizing] = useState(false);
  const [asistenWidth, setAsistenWidth] = useLocalStorageNumber(
    ASISTEN_WIDTH_STORAGE_KEY,
    ASISTEN_DEFAULT_WIDTH,
    ASISTEN_MIN_WIDTH,
    ASISTEN_MAX_WIDTH,
  );

  return (
    <div className="min-h-dvh bg-background" style={{ "--asisten-w": `min(${asistenWidth}px, 40vw)` } as React.CSSProperties}>
      <Sidebar collapsed={collapsed} />
      <div
        className={`motion-reduce:transition-none ${asistenResizing ? "" : "transition-[padding] duration-200"} ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]"
        } ${asistenOpen ? "lg:pr-[var(--asisten-w)]" : ""}`}
      >
        <Topbar collapsed={collapsed} onToggleCollapsed={() => setCollapsed(!collapsed)} />
        <main className="pb-44 lg:pb-24">
          <PageContainer className="py-6 md:py-8">{children}</PageContainer>
        </main>
      </div>
      <MobileBottomNav />
      {ASISTEN_ENABLED && (
        <AsistenLauncher
          open={asistenOpen}
          onOpenChange={setAsistenOpen}
          width={asistenWidth}
          onWidthChange={setAsistenWidth}
          onResizingChange={setAsistenResizing}
        />
      )}
    </div>
  );
}
