import Link from "next/link";
import type { ReactNode } from "react";
import { REGISTER } from "./content/site";
import type { Screen } from "./content/layar";
import { FramedScreen, PairedScreens } from "./Screens";

type ButtonVariant = "primary" | "white" | "ghost";

interface ButtonStyle {
  variant?: ButtonVariant;
  small?: boolean;
  className?: string;
}

export function buttonClass({ variant = "primary", small = false, className = "" }: ButtonStyle = {}) {
  return ["site-btn", `site-btn-${variant}`, small && "site-btn-sm", className].filter(Boolean).join(" ");
}

interface ButtonLinkProps extends ButtonStyle {
  href: string;
  children: ReactNode;
}

export function ButtonLink({ href, children, ...style }: ButtonLinkProps) {
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass(style)}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClass(style)}>
      {children}
    </Link>
  );
}

interface SectionHeadingProps {
  title: string;
  accent?: string;
  description?: ReactNode;
  center?: boolean;
  id?: string;
  className?: string;
}

export function SectionHeading({ title, accent, description, center = false, id, className = "" }: SectionHeadingProps) {
  return (
    <div data-reveal="" className={`max-w-2xl ${center ? "mx-auto text-center" : ""} ${className}`}>
      <h2 id={id}>
        {title}
        {accent && <span className="text-primary"> {accent}</span>}
      </h2>
      {description && <p className="mt-4 text-lg">{description}</p>}
    </div>
  );
}

interface ScreenRowProps {
  screen: Screen;
  phone?: Screen;
  title: string;
  text: string;
  number?: number;
  flip?: boolean;
  id?: string;
  children?: ReactNode;
}

export function ScreenRow({ screen, phone, title, text, number, flip = false, id, children }: ScreenRowProps) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-24">
      <div className={`max-w-md ${flip ? "lg:order-2" : ""}`}>
        {number && <span className="site-number">{number}</span>}
        <h2 id={id} className="text-[clamp(1.625rem,2.6vw,2.125rem)]">
          {title}
        </h2>
        <p className="mt-3 text-lg">{text}</p>
        {children}
      </div>
      <div data-reveal="" className="min-w-0">
        {phone ? <PairedScreens screen={screen} phone={phone} /> : <FramedScreen screen={screen} />}
      </div>
    </div>
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Lokasi halaman" className={className}>
      <ol className="flex flex-wrap items-center justify-center gap-x-2 text-[0.9375rem] text-slate-700">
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
}

export function PageHero({ crumbs, title, accent, description, children }: PageHeroProps) {
  return (
    <header className="site-panel site-panel-light">
      <div className="site-wrap text-center">
        {crumbs && <Breadcrumb items={crumbs} className="mb-3" />}
        <h1 className="mx-auto max-w-3xl text-[clamp(2rem,4.2vw,3.25rem)]">
          {title}
          {accent && <span className="text-primary-strong"> {accent}</span>}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-lg text-slate-700">{description}</p>
        {children && <div className="mt-8 flex flex-col items-center gap-3">{children}</div>}
      </div>
    </header>
  );
}

export function CtaBand({ title, text }: { title: string; text: string }) {
  return (
    <section className="site-panel site-panel-blue on-dark mt-24 sm:mt-36" aria-labelledby="penutup">
      <div className="site-wrap text-center">
        <h2 id="penutup" className="mx-auto max-w-2xl">
          {title}
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-lg text-blue-100">{text}</p>
        <ButtonLink href={REGISTER.href} variant="white" className="mt-8">
          {REGISTER.label}
        </ButtonLink>
      </div>
    </section>
  );
}
