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
  const labelClass = collapsed ? "sr-only" : "truncate";
  const rowLayout = collapsed ? "justify-center px-0" : "gap-3 px-3";

  return (
    <div className={`flex flex-col gap-6 ${collapsed ? "px-2" : "px-3"}`}>
      {groups.map((group) => (
        <div key={group.label}>
          <p className={collapsed ? "sr-only" : "px-3 pb-2 text-base font-semibold text-muted-foreground"}>{group.label}</p>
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
                    className={`focus-ring relative flex min-h-12 items-center rounded-md text-base transition-colors ${rowLayout} ${
                      active
                        ? "bg-primary-tint font-semibold text-primary-strong"
                        : "font-medium text-foreground hover:bg-soft"
                    }`}
                  >
                    {active && (
                      <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-sm bg-primary-strong" />
                    )}
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className={labelClass}>{item.name}</span>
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
