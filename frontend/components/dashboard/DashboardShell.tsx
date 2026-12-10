"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";
import { MobileBottomNav } from "@/components/dashboard/MobileBottomNav";
import { PageContainer } from "@/components/ui/PageContainer";
import { useLocalStorageBoolean } from "@/lib/hooks/use-local-storage-boolean";

const COLLAPSE_STORAGE_KEY = "smartify-sidebar-collapsed";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useLocalStorageBoolean(COLLAPSE_STORAGE_KEY);

  return (
    <div className="min-h-dvh bg-background">
      <Sidebar collapsed={collapsed} />
      <div
        className={`transition-[padding] duration-200 motion-reduce:transition-none ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]"
        }`}
      >
        <Topbar collapsed={collapsed} onToggleCollapsed={() => setCollapsed(!collapsed)} />
        <main className="pb-28 lg:pb-0">
          <PageContainer className="py-6 md:py-8">{children}</PageContainer>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
