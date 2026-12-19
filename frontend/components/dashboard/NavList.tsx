"use client";

import Link from "next/link";
import { isNavItemActive, type NavGroup } from "@/lib/dashboard/nav-items";

interface NavListProps {
  groups: NavGroup[];
  pathname: string | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavList({ groups, pathname, collapsed = false, onNavigate }: NavListProps) {
  return (
    <div className="flex flex-col gap-2 px-3">
      {groups.map((group) => (
        <div key={group.label}>
          <p className={`truncate px-3.5 pb-1 text-sm font-semibold transition-opacity duration-200 motion-reduce:transition-none ${collapsed ? "select-none opacity-0" : "text-muted-foreground opacity-100"}`}>{group.label}</p>
          <ul className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.name : undefined}
                    className={`focus-ring flex min-h-12 items-center gap-3 overflow-hidden rounded-md px-3.5 text-base transition-colors ${
                      active
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "font-medium text-foreground hover:bg-soft"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className={`truncate whitespace-nowrap transition-opacity duration-200 motion-reduce:transition-none ${collapsed ? "opacity-0" : "opacity-100"}`}>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
