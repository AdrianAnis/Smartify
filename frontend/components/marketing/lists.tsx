import type { Faq } from "./content/faq";
import { CheckMark, ChevronMark } from "./icons";

export function FaqAccordion({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((item) => (
        <details key={item.question} className="site-details group">
          <summary className="font-display flex min-h-16 items-center justify-between gap-6 py-4 text-lg font-bold hover:text-primary-strong">
            {item.question}
            <ChevronMark className="site-chevron shrink-0 text-primary-strong" width={18} height={18} />
          </summary>
          <p className="max-w-2xl pb-6 pr-8">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function CheckList({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`grid gap-3 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <CheckMark className="mt-1.5 shrink-0 text-primary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
