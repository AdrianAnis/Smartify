"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { PlanButton } from "@/components/dashboard/PlanButton";
import { AccountMenu } from "@/components/dashboard/AccountMenu";
import { SIDEBAR_NAV_ID } from "@/components/dashboard/Sidebar";
import { IconSidebarCollapsed, IconSidebarExpanded } from "@/components/icons/SmartifyIcons";
import { buildBreadcrumbs } from "@/lib/dashboard/breadcrumbs";

interface TopbarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function Topbar({ collapsed, onToggleCollapsed }: TopbarProps) {
  const crumbs = buildBreadcrumbs(usePathname());
  const toggleLabel = collapsed ? "Buka sidebar" : "Tutup sidebar";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card px-4 sm:px-6 lg:pl-3 lg:pr-8">
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-expanded={!collapsed}
        aria-controls={SIDEBAR_NAV_ID}
        className="focus-ring hidden h-12 w-12 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-soft hover:text-foreground lg:flex"
      >
        {collapsed ? (
          <IconSidebarCollapsed className="h-5 w-5" aria-hidden="true" />
        ) : (
          <IconSidebarExpanded className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <Link href="/dashboard" className="focus-ring flex min-h-11 items-center rounded-md lg:hidden">
        <Image src="/logo_smartify.svg" alt="Smartify, ke Beranda" width={108} height={25} className="h-[25px] w-auto" />
      </Link>

      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
          <ol className="flex min-w-0 items-center gap-2 text-base">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <li key={crumb.href} className="flex min-w-0 items-center gap-2">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-field-border">
                      /
                    </span>
                  )}
                  {isLast ? (
                    <span aria-current="page" className="truncate font-semibold text-foreground">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="focus-ring truncate rounded-sm font-medium text-muted transition-colors hover:text-primary-strong"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <PlanButton />
        <AccountMenu />
      </div>
    </header>
  );
}
