"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "@/lib/dashboard/nav-items";
import { NavList } from "@/components/dashboard/NavList";

export const SIDEBAR_NAV_ID = "dashboard-navigation";

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const [peeking, setPeeking] = useState(false);
  const compact = collapsed && !peeking;

  return (
    <aside
      onMouseEnter={() => setPeeking(true)}
      onMouseLeave={() => setPeeking(false)}
      onFocus={() => setPeeking(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPeeking(false);
      }}
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col overflow-x-hidden border-r border-border bg-card transition-[width,box-shadow] duration-300 ease-out motion-reduce:transition-none lg:flex ${
        compact ? "w-[72px]" : "w-[264px]"
      } ${collapsed && peeking ? "shadow-xl" : ""}`}
    >
      <div className="flex h-16 shrink-0 items-center">
        <Link href="/dashboard" className="focus-ring relative block h-10 w-[264px] rounded-md" aria-label="Smartify, ke Beranda">
          <Image
            src="/icon_smartify.svg"
            alt=""
            width={32}
            height={32}
            priority
            className={`absolute left-5 top-1 h-8 w-8 transition-opacity duration-200 motion-reduce:transition-none ${compact ? "opacity-100" : "opacity-0"}`}
          />
          <Image
            src="/logo_smartify.svg"
            alt=""
            width={155}
            height={36}
            priority
            className={`absolute left-5 top-[3px] h-[36px] w-auto transition-opacity duration-200 motion-reduce:transition-none ${compact ? "opacity-0" : "opacity-100"}`}
          />
        </Link>
      </div>
      <nav id={SIDEBAR_NAV_ID} aria-label="Navigasi utama" className="flex-1 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <NavList groups={NAV_GROUPS} pathname={pathname} collapsed={compact} />
      </nav>
    </aside>
  );
}
