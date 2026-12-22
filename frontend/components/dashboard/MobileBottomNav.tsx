"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconMore } from "@/components/icons/SmartifyIcons";
import { Sheet } from "@/components/ui/Sheet";
import { NavList } from "@/components/dashboard/NavList";
import {
  isNavItemActive,
  mobileBarItems,
  mobileMoreGroups,
  type NavGroup,
} from "@/lib/dashboard/nav-items";

const itemClass =
  "focus-ring flex min-h-16 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-md px-1 text-sm leading-tight transition-colors";

export function MobileBottomNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const barItems = mobileBarItems(groups);
  const moreGroups = mobileMoreGroups(groups);
  const moreActive = moreGroups.some((group) =>
    group.items.some((item) => isNavItemActive(item, pathname)),
  );

  return (
    <>
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="flex items-stretch gap-1 px-2 py-1">
          {barItems.map((item) => {
            const active = isNavItemActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`${itemClass} ${active ? "font-semibold text-primary-strong" : "font-medium text-muted"}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                  {item.name}
                </Link>
              </li>
            );
          })}
          {moreGroups.length > 0 && (
            <li className="flex flex-1">
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                className={`${itemClass} ${moreActive ? "font-semibold text-primary-strong" : "font-medium text-muted"}`}
              >
                <IconMore className="h-6 w-6" aria-hidden="true" />
                Lainnya
              </button>
            </li>
          )}
        </ul>
      </nav>

      {moreGroups.length > 0 && (
        <Sheet
          open={moreOpen}
          title="Menu lainnya"
          onClose={() => setMoreOpen(false)}
        >
          <div className="py-4">
            <NavList
              groups={moreGroups}
              pathname={pathname}
              onNavigate={() => setMoreOpen(false)}
            />
          </div>
        </Sheet>
      )}
    </>
  );
}
