import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";

export interface AuthLayoutProps {
  children: ReactNode;
  formTitle?: string;
  formDescription?: ReactNode;
}

export function AuthLayout({ children, formTitle, formDescription }: AuthLayoutProps) {
  return (
    <main className="brand-dots relative flex min-h-dvh w-full justify-center overflow-y-auto px-4 py-10 sm:items-center sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,var(--hero)_0%,rgba(228,241,250,0)_40%,rgba(228,241,250,0)_60%,var(--hero)_100%)]"
      />

      <div className="relative w-full max-w-[440px]">
        <Link href="/" className="focus-ring mx-auto mb-8 flex w-fit rounded-md">
          <Image src="/logo_smartify.svg" alt="Smartify, kembali ke beranda" width={150} height={36} priority />
        </Link>

        <div className="rounded-md border border-border bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,.06),0_16px_40px_-16px_rgba(15,23,42,.22)] sm:p-8">
          {(formTitle || formDescription) && (
            <div className="mb-7">
              {formTitle && (
                <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-foreground">
                  {formTitle}
                </h1>
              )}
              {formDescription && <p className="mt-2 text-[15px] text-muted">{formDescription}</p>}
            </div>
          )}

          {children}
        </div>
      </div>
    </main>
  );
}
