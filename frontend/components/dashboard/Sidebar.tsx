"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { NavGroup } from "@/lib/dashboard/nav-items";
import { NavList } from "@/components/dashboard/NavList";

export const SIDEBAR_NAV_ID = "dashboard-navigation";

const PEEK_DELAY_MS = 150;

interface SidebarProps {
  collapsed: boolean;
  groups: NavGroup[];
  homeHref: string;
}

export function Sidebar({ collapsed, groups, homeHref }: SidebarProps) {
  const pathname = usePathname();
  const [peeking, setPeeking] = useState(false);
  const [peekCollapsed, setPeekCollapsed] = useState(collapsed);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (peekCollapsed !== collapsed) {
    setPeekCollapsed(collapsed);
    setPeeking(false);
  }
  const expanded = !collapsed || peeking;
  const overlay = collapsed && peeking;

  const cancelPeekTimer = () => {
    if (peekTimer.current) clearTimeout(peekTimer.current);
    peekTimer.current = null;
  };

  const openPeek = () => {
    cancelPeekTimer();
    if (collapsed) setPeeking(true);
  };

  const closePeek = () => {
    cancelPeekTimer();
    setPeeking(false);
  };

  useEffect(() => {
    const timer = peekTimer;
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <aside
      onMouseEnter={() => {
        if (!collapsed) return;
        cancelPeekTimer();
        peekTimer.current = setTimeout(openPeek, PEEK_DELAY_MS);
      }}
      onMouseLeave={closePeek}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) openPeek();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closePeek();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && overlay) closePeek();
      }}
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-card transition-[width,box-shadow] duration-200 motion-reduce:transition-none lg:flex ${
        expanded ? "w-[264px]" : "w-[72px]"
      } ${overlay ? "shadow-xl" : ""}`}
    >
      <div className={`flex h-16 shrink-0 items-center ${expanded ? "pl-6" : "justify-center"}`}>
        <Link href={homeHref} className="focus-ring flex items-center rounded-md">
          {expanded ? (
            <Image src="/logo_smartify.svg" alt="Smartify, ke Beranda" width={116} height={27} priority className="h-[27px] w-auto" />
          ) : (
            <Image src="/icon_smartify.svg" alt="Smartify, ke Beranda" width={32} height={32} priority className="h-8 w-8" />
          )}
        </Link>
      </div>
      <nav id={SIDEBAR_NAV_ID} aria-label="Navigasi utama" className="scrollbar-none flex-1 overflow-y-auto py-2">
        <NavList groups={groups} pathname={pathname} collapsed={!expanded} />
      </nav>
    </aside>
  );
}
