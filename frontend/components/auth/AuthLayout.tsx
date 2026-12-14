import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import { AuthBackdrop, AuthShowcase } from "./AuthShowcase";

export interface AuthLayoutProps {
  children: ReactNode;
  formTitle?: string;
  formDescription?: ReactNode;
  footer?: ReactNode;
  showcase?: boolean;
}

export function AuthLayout({ children, formTitle, formDescription, footer, showcase = false }: AuthLayoutProps) {
  const logo = (
    <Link href="/" className={`focus-ring mx-auto flex w-fit rounded-md ${showcase ? "mb-7" : "mb-8"}`}>
      <Image src="/logo_smartify.svg" alt="Smartify, kembali ke beranda" width={150} height={35} priority />
    </Link>
  );

  const card = (
    <div
      className={`overflow-hidden rounded-md border border-border bg-card ${showcase ? "" : "shadow-[0_1px_2px_rgba(15,23,42,.06),0_16px_40px_-16px_rgba(15,23,42,.22)]"}`}
    >
      <div className="p-6 sm:p-8">
        {showcase && logo}
        {(formTitle || formDescription) && (
          <div className="mb-7">
            {formTitle && (
              <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-foreground">{formTitle}</h1>
            )}
            {formDescription && <p className="mt-2 text-[15px] text-muted">{formDescription}</p>}
          </div>
        )}

        {children}
      </div>

      {footer && (
        <div className="border-t border-border bg-soft px-6 py-4 text-center text-sm text-muted sm:px-8">{footer}</div>
      )}
    </div>
  );

  if (showcase) {
    return (
      <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-[linear-gradient(160deg,var(--primary-strong)_0%,var(--primary-deep)_45%,#00306e_100%)] px-4 py-10 sm:px-6">
        <AuthBackdrop />
        <div className="relative flex w-full max-w-[1180px] items-center justify-center gap-12 lg:justify-between">
          <AuthShowcase />
          <div className="w-full max-w-[440px] shrink-0">{card}</div>
        </div>
      </main>
    );
  }

  return (
    <main className="brand-dots relative flex min-h-dvh w-full justify-center overflow-y-auto px-4 py-10 sm:items-center sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,var(--hero)_0%,rgba(234,245,254,0)_40%,rgba(234,245,254,0)_60%,var(--hero)_100%)]"
      />

      <div className="relative w-full max-w-[440px]">
        {logo}
        {card}
      </div>
    </main>
  );
}
