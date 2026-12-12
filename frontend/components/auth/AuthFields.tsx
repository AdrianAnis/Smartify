"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { EyeIcon, EyeOffIcon, type LucideIcon } from "lucide-react";

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  label: string;
  icon?: LucideIcon;
  labelAction?: ReactNode;
  hint?: string;
}

interface FieldShellProps {
  id: string;
  label: string;
  labelAction?: ReactNode;
  hint?: string;
  children: ReactNode;
}

function FieldShell({ id, label, labelAction, hint, children }: FieldShellProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">{children}</div>
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function FieldIcon({ icon: Icon }: { icon?: LucideIcon }) {
  if (!Icon) return null;
  return (
    <Icon
      className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
  );
}

const hintId = (id: string, hint?: string) => (hint ? `${id}-hint` : undefined);

export function AuthField({ id, label, icon, labelAction, hint, className = "", ...inputProps }: AuthFieldProps) {
  return (
    <FieldShell id={id} label={label} labelAction={labelAction} hint={hint}>
      <FieldIcon icon={icon} />
      <input
        id={id}
        aria-describedby={hintId(id, hint)}
        className={`field-input ${icon ? "pl-11" : "pl-4"} pr-4 ${className}`}
        {...inputProps}
      />
    </FieldShell>
  );
}

export function PasswordField({ id, label, icon, labelAction, hint, ...inputProps }: AuthFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <FieldShell id={id} label={label} labelAction={labelAction} hint={hint}>
      <FieldIcon icon={icon} />
      <input
        id={id}
        type={visible ? "text" : "password"}
        aria-describedby={hintId(id, hint)}
        className={`field-input ${icon ? "pl-11" : "pl-4"} pr-12`}
        {...inputProps}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={visible}
        aria-controls={id}
        className="focus-ring absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:text-foreground"
      >
        {visible ? <EyeOffIcon className="h-5 w-5" aria-hidden="true" /> : <EyeIcon className="h-5 w-5" aria-hidden="true" />}
      </button>
    </FieldShell>
  );
}

export function AuthSubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={loading} className="btn-primary w-full">
      {loading ? "Memproses..." : children}
    </button>
  );
}

export function AuthAlert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  const styles =
    tone === "error"
      ? "border-danger-border bg-danger-subtle text-danger-text"
      : "border-emerald-200 bg-success-subtle text-success-text";

  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mb-6 rounded-md border px-4 py-3 text-sm font-medium ${styles}`}>
      {children}
    </div>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-muted">
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      {label}
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}

export function AuthTextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="focus-ring rounded-sm font-semibold text-primary-strong underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="mt-7 text-center text-sm text-muted">{children}</p>;
}
