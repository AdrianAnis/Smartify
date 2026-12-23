"use client";

import type { CSSProperties, ReactNode } from "react";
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
  aside?: ReactNode;
  contentClassName?: string;
  animatePadding?: boolean;
  style?: CSSProperties;
  children: ReactNode;
}

export function AppShell({
  groups,
  homeHref,
  crumbs,
  actions,
  aside,
  contentClassName = "",
  animatePadding = true,
  style,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useLocalStorageBoolean(COLLAPSE_STORAGE_KEY);

  return (
    <div className="min-h-dvh bg-background" style={style}>
      <Sidebar collapsed={collapsed} groups={groups} homeHref={homeHref} />
      <div
        className={`motion-reduce:transition-none ${animatePadding ? "transition-[padding] duration-200" : ""} ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]"
        } ${contentClassName}`}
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
      {aside}
      {pathname === homeHref && <InstallOverlay />}
    </div>
  );
}
