"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "@/lib/dashboard/nav-items";
import { NavList } from "@/components/dashboard/NavList";

export const SIDEBAR_NAV_ID = "dashboard-navigation";

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-card transition-[width] duration-200 motion-reduce:transition-none lg:flex ${
        collapsed ? "w-[72px]" : "w-[264px]"
      }`}
    >
      <div className={`flex h-16 shrink-0 items-center ${collapsed ? "justify-center" : "pl-6"}`}>
        <Link href="/dashboard" className="focus-ring flex items-center rounded-md">
          {collapsed ? (
            <Image src="/icon_smartify.svg" alt="Smartify, ke Beranda" width={32} height={32} priority className="h-8 w-8" />
          ) : (
            <Image src="/logo_smartify.svg" alt="Smartify, ke Beranda" width={116} height={27} priority className="h-[27px] w-auto" />
          )}
        </Link>
      </div>
      <nav id={SIDEBAR_NAV_ID} aria-label="Navigasi utama" className="flex-1 overflow-y-auto py-2">
        <NavList groups={NAV_GROUPS} pathname={pathname} collapsed={collapsed} />
      </nav>
    </aside>
  );
}
