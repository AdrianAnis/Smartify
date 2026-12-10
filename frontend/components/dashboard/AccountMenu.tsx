"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useLogout } from "@/lib/auth/use-logout";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.trim().slice(0, 2).toUpperCase();
}

export function AccountMenu() {
  const user = useCurrentUser();
  const { logout, loggingOut } = useLogout();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) return null;

  const firstName = user.nama.trim().split(/\s+/)[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Akun ${user.nama}`}
        className="focus-ring flex min-h-12 items-center gap-2 rounded-md px-1.5 transition-colors hover:bg-soft md:pr-3"
      >
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-primary-tint text-base font-bold text-primary-strong"
        >
          {getInitials(user.nama)}
        </span>
        <span aria-hidden="true" className="hidden max-w-[10rem] truncate text-base font-semibold text-foreground md:block">
          {firstName}
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,.06),0_16px_40px_-16px_rgba(15,23,42,.22)]"
        >
          <p className="truncate text-base font-semibold text-foreground">{user.nama}</p>
          <p className="truncate text-base text-muted">{user.email}</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/dashboard/pengaturan" onClick={() => setOpen(false)} className="btn-outline w-full">
              Pengaturan akun
            </Link>
            <button type="button" onClick={logout} disabled={loggingOut} className="btn-danger w-full">
              {loggingOut ? "Sedang keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
