import type { ReactNode } from "react";

interface ChoiceCardProps {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  disabled?: boolean;
  lockedNote?: string;
  icon?: ReactNode;
}

export function ChoiceCard({ name, value, checked, onSelect, title, description, disabled = false, lockedNote, icon }: ChoiceCardProps) {
  return (
    <label
      className={`flex min-h-12 items-start gap-3 rounded-md border bg-card p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
        disabled
          ? "cursor-not-allowed border-border bg-soft"
          : checked
            ? "cursor-pointer border-primary-strong bg-primary-tint"
            : "cursor-pointer border-field-border hover:border-primary"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary-strong)]"
      />
      {icon && <span className={`mt-0.5 shrink-0 ${disabled ? "text-muted" : "text-primary-strong"}`}>{icon}</span>}
      <span className="min-w-0">
        <span className={`block text-base font-semibold ${disabled ? "text-muted" : "text-foreground"}`}>{title}</span>
        {description && <span className="mt-0.5 block text-base text-muted">{description}</span>}
        {disabled && lockedNote && <span className="mt-0.5 block text-base font-medium text-muted">{lockedNote}</span>}
      </span>
    </label>
  );
}
