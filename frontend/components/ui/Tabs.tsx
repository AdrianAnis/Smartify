"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  badge?: { count: number; label: string };
}

interface TabsProps<T extends string> {
  label: string;
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  actions?: ReactNode;
  children: ReactNode;
}

export function Tabs<T extends string>({ label, tabs, active, onChange, actions, children }: TabsProps<T>) {
  const baseId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = tabs.findIndex((tab) => tab.id === active);

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    buttonRefs.current[next]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowRight") focusTab(activeIndex + 1);
    else if (event.key === "ArrowLeft") focusTab(activeIndex - 1);
    else if (event.key === "Home") focusTab(0);
    else if (event.key === "End") focusTab(tabs.length - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={label} className="flex overflow-x-auto">
          {tabs.map((tab, index) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  buttonRefs.current[index] = node;
                }}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => onChange(tab.id)}
                onKeyDown={handleKeyDown}
                className={`focus-ring min-h-12 shrink-0 whitespace-nowrap border-b-2 px-5 text-base transition-colors ${
                  selected
                    ? "border-primary-strong font-semibold text-foreground"
                    : "border-transparent font-medium text-muted hover:border-field-border hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.badge && tab.badge.count > 0 && (
                  <span className="ml-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary-strong px-1.5 text-sm font-semibold tabular-nums text-white">
                    {tab.badge.count}
                    <span className="sr-only"> {tab.badge.label}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {actions}
      </div>
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        tabIndex={0}
        className="focus-ring mt-6 rounded-md"
      >
        {children}
      </div>
    </div>
  );
}
