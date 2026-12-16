import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowMark } from "./icons";
import { REGISTER } from "./content/site";

type ButtonVariant = "primary" | "dark" | "ghost";

interface ButtonStyle {
  variant?: ButtonVariant;
  arrow?: boolean;
  small?: boolean;
  className?: string;
}

export function buttonClass({ variant = "primary", arrow = false, small = false, className = "" }: ButtonStyle) {
  return ["site-btn", `site-btn-${variant}`, arrow && "site-btn-arrow", small && "site-btn-sm", className]
    .filter(Boolean)
    .join(" ");
}

export function ButtonArrow() {
  return (
    <span>
      <ArrowMark />
    </span>
  );
}

interface ButtonLinkProps extends ButtonStyle {
  href: string;
  children: ReactNode;
}

export function ButtonLink({ href, children, ...style }: ButtonLinkProps) {
  const content = (
    <>
      <span>{children}</span>
      {style.arrow && <ButtonArrow />}
    </>
  );
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass(style)}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClass(style)}>
      {content}
    </Link>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-foreground">
      {children}
    </p>
  );
}

interface SectionHeadingProps {
  title: string;
  accent?: string;
  label?: string;
  description?: ReactNode;
  center?: boolean;
  id?: string;
  className?: string;
}

export function SectionHeading({ title, accent, label, description, center = false, id, className = "" }: SectionHeadingProps) {
  return (
    <div data-reveal="" className={`max-w-3xl ${center ? "mx-auto text-center" : ""} ${className}`}>
      {label && (
        <div className="mb-5">
          <SectionLabel>{label}</SectionLabel>
        </div>
      )}
      <h2 id={id}>
        {title}
        {accent && <span className="text-primary"> {accent}</span>}
      </h2>
      {description && <p className={`mt-5 max-w-2xl text-lg ${center ? "mx-auto" : ""}`}>{description}</p>}
    </div>
  );
}

interface NumberedCardProps {
  number: number;
  title: string;
  text: string;
  dark?: boolean;
  tall?: boolean;
}

export function NumberedCard({ number, title, text, dark = false, tall = false }: NumberedCardProps) {
  return (
    <li
      data-reveal=""
      className={`flex flex-col rounded-[24px] border p-6 sm:p-7 ${
        dark ? "on-dark border-primary-deep bg-primary-deep text-blue-100" : "border-border bg-soft"
      }`}
    >
      <span className={`font-display text-sm font-semibold tabular-nums ${dark ? "text-blue-200" : "text-muted"}`}>
        /{String(number).padStart(2, "0")}
      </span>
      <h3 className={`text-xl ${tall ? "mt-10 lg:mt-28" : "mt-8"}`}>{title}</h3>
      <p className="mt-2.5 text-base">{text}</p>
    </li>
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Lokasi halaman" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-slate-700">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-foreground">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface PageHeroProps {
  crumbs?: Crumb[];
  title: string;
  accent?: string;
  description: string;
  children?: ReactNode;
  visual?: ReactNode;
}

export function PageHero({ crumbs, title, accent, description, children, visual }: PageHeroProps) {
  const copy = (
    <div className={visual ? "min-w-0" : "max-w-3xl"}>
      {crumbs && <Breadcrumb items={crumbs} className="mb-4" />}
      <h1 className="text-[clamp(2.125rem,4.2vw,3.5rem)]">
        {title}
        {accent && <span className="text-primary-strong"> {accent}</span>}
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-slate-700">{description}</p>
      {children && <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>}
    </div>
  );
  return (
    <header className="site-sky pb-16 pt-32 sm:pb-20 sm:pt-40">
      <div className="site-wrap">
        {visual ? (
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            {copy}
            <div className="min-w-0">{visual}</div>
          </div>
        ) : (
          copy
        )}
      </div>
    </header>
  );
}

interface CtaBandProps {
  title: string;
  accent: string;
  text: string;
  secondary?: { href: string; label: string };
}

export function CtaBand({ title, accent, text, secondary = { href: "/contoh", label: "Coba contoh soal" } }: CtaBandProps) {
  return (
    <section className="site-sky-end mt-20 pb-28 pt-40 sm:mt-28 sm:pb-36 sm:pt-52" aria-labelledby="penutup">
      <div className="site-wrap text-center">
        <h2 id="penutup" className="mx-auto max-w-3xl">
          {title} <span className="text-primary-strong">{accent}</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-slate-700">{text}</p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href={REGISTER.href} arrow>
            {REGISTER.label}
          </ButtonLink>
          <ButtonLink href={secondary.href} variant="ghost">
            {secondary.label}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
