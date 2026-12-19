"use client";

import { useId } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useDismissable } from "@/lib/hooks/use-dismissable";

interface DropdownProps<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}

export function Dropdown<T extends string>({ label, options, value, onChange }: DropdownProps<T>) {
  const menuId = useId();
  const { open, setOpen, containerRef, buttonRef } = useDismissable();
  const selected = options.find((option) => option.id === value);

  return (
    <div ref={containerRef} className="relative w-full sm:w-48">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${label}: ${selected?.label ?? ""}`}
        className="focus-ring flex min-h-12 w-full items-center justify-between gap-3 rounded-md border border-border bg-card px-4 text-base font-semibold text-foreground transition-colors hover:bg-soft"
      >
        {selected?.label}
        <ChevronDownIcon className={`h-5 w-5 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div id={menuId} role="group" aria-label={label} className="absolute right-0 top-full z-30 mt-2 w-full rounded-xl border border-border bg-card p-2">
          {options.map((option) => {
            const active = option.id === value;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChange(option.id);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={`focus-ring flex min-h-12 w-full items-center justify-between gap-3 rounded-md px-3 text-base transition-colors ${
                  active ? "bg-primary-tint font-semibold text-primary-strong" : "text-foreground hover:bg-soft"
                }`}
              >
                {option.label}
                {active && <CheckIcon className="h-5 w-5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
