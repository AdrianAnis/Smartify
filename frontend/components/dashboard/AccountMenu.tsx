"use client";

import { useId } from "react";
import { ChevronDownIcon, LogOutIcon } from "lucide-react";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useLogout } from "@/lib/auth/use-logout";
import { useDismissable } from "@/lib/hooks/use-dismissable";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.trim().slice(0, 2).toUpperCase();
}

export function AccountMenu() {
  const user = useCurrentUser();
  const { logout, loggingOut } = useLogout();
  const menuId = useId();
  const { open, setOpen, containerRef, buttonRef } = useDismissable();

  if (!user) return null;

  const firstName = user.nama.trim().split(/\s+/)[0];
  const initials = getInitials(user.nama);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Akun ${user.nama}`}
        className="focus-ring flex min-h-12 items-center gap-2 rounded-md py-1 pl-1 pr-1 transition-colors hover:bg-soft md:pr-3"
      >
        <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {initials}
        </span>
        <span aria-hidden="true" className="hidden max-w-[10rem] truncate text-base font-semibold text-foreground md:block">
          {firstName}
        </span>
        <ChevronDownIcon aria-hidden="true" className={`hidden h-4 w-4 text-muted transition-transform md:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="flex items-center gap-3 border-b border-border bg-hero p-4">
            <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-foreground">{user.nama}</p>
              <p className="truncate text-sm text-muted" title={user.email}>
                {user.email}
              </p>
            </div>
          </div>
          <div className="p-2">
            <button type="button" onClick={logout} disabled={loggingOut} className="focus-ring flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-base font-semibold text-danger-text transition-colors hover:bg-danger-subtle">
              <LogOutIcon aria-hidden="true" className="h-5 w-5" />
              {loggingOut ? "Sedang keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
