"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";
import { MobileBottomNav } from "@/components/dashboard/MobileBottomNav";
import { InstallOverlay } from "@/components/pwa/InstallOverlay";
import { PageContainer } from "@/components/ui/PageContainer";
import { useLocalStorageBoolean } from "@/lib/hooks/use-local-storage-boolean";
import type { Crumb } from "@/lib/dashboard/breadcrumbs";
import type { NavGroup } from "@/lib/dashboard/nav-items";

const COLLAPSE_STORAGE_KEY = "smartify-sidebar-collapsed";

interface AppShellProps {
  groups: NavGroup[];
  homeHref: string;
  crumbs: Crumb[];
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  groups,
  homeHref,
  crumbs,
  actions,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useLocalStorageBoolean(COLLAPSE_STORAGE_KEY);

  return (
    <div className="min-h-dvh bg-background">
      <Sidebar collapsed={collapsed} groups={groups} homeHref={homeHref} />
      <div
        className={`transition-[padding] duration-200 motion-reduce:transition-none ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]"
        }`}
      >
        <Topbar
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed(!collapsed)}
          homeHref={homeHref}
          crumbs={crumbs}
          actions={actions}
        />
        <main className="pb-44 lg:pb-24">
          <PageContainer className="py-6 md:py-8">{children}</PageContainer>
        </main>
      </div>
      <MobileBottomNav groups={groups} />
      {pathname === homeHref && <InstallOverlay />}
    </div>
  );
}
