import Link from "next/link";
import type { ReactNode } from "react";
import type { TitledText } from "./content/fitur";
import { formatArticleDate, readingMinutes, type Article } from "./content/artikel";
import { testimonials } from "./content/testimoni";
import { ArrowMark } from "./icons";

export interface FlowStep extends TitledText {
  visual?: ReactNode;
}

export function StepFlow({ steps }: { steps: FlowStep[] }) {
  return (
    <ol className={`grid gap-x-5 gap-y-10 sm:grid-cols-2 ${steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {steps.map((step, index) => (
        <li key={step.title} data-reveal="" className="min-w-0">
          {step.visual && (
            <div className="mock-mini mb-6 h-60 overflow-hidden rounded-[20px] border border-border bg-hero px-4 pt-5 sm:px-5">
              {step.visual}
            </div>
          )}
          <p className="flex items-center gap-3 text-sm font-semibold text-primary-strong">
            Langkah {index + 1}
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </p>
          <h3 className="mt-3 text-xl">{step.title}</h3>
          <p className="mt-2 text-base">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}

interface BentoCardProps {
  href: string;
  title: string;
  text: string;
  linkLabel: string;
  visual: ReactNode;
  dark?: boolean;
  className?: string;
}

export function BentoCard({ href, title, text, linkLabel, visual, dark = false, className = "" }: BentoCardProps) {
  return (
    <article
      data-reveal=""
      className={`relative flex flex-col overflow-hidden rounded-[28px] border ${
        dark ? "on-dark border-primary-deep bg-primary-deep text-blue-100" : "site-lift border-border bg-soft"
      } ${className}`}
    >
      <div className="p-6 sm:p-8">
        <h3 className="text-2xl">{title}</h3>
        <p className="mt-2.5 max-w-md text-base">{text}</p>
        <Link
          href={href}
          className={`mt-4 inline-flex min-h-11 items-center gap-2 text-base font-semibold underline-offset-4 after:absolute after:inset-0 hover:underline ${
            dark ? "text-white" : "text-primary-strong"
          }`}
        >
          {linkLabel}
          <ArrowMark />
        </Link>
      </div>
      <div className="mt-auto px-6 sm:px-8">{visual}</div>
    </article>
  );
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article
      data-reveal=""
      className="site-lift relative flex h-full flex-col rounded-[24px] border border-border bg-white p-6 sm:p-7"
    >
      <p className="text-sm font-semibold text-primary-strong">{article.category}</p>
      <h3 className="mt-8 text-xl font-bold leading-snug tracking-tight">
        <Link href={`/artikel/${article.slug}`} className="after:absolute after:inset-0 hover:text-primary-strong">
          {article.title}
        </Link>
      </h3>
      <p className="mt-3 text-base">{article.excerpt}</p>
      <p className="mt-auto pt-6 text-sm">
        {formatArticleDate(article.published)}, {readingMinutes(article)} menit baca
      </p>
    </article>
  );
}

export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <ul className="mb-12 grid gap-5 md:grid-cols-2">
      {testimonials.map((item) => (
        <li key={item.quote}>
          <figure className="h-full rounded-[24px] border border-border bg-white p-7">
            <blockquote className="text-lg text-foreground">{item.quote}</blockquote>
            <figcaption className="mt-5 text-base">
              <span className="font-semibold text-foreground">{item.name}</span>, {item.role}, {item.school}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
