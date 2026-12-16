"use client";

import { useState, type ReactNode } from "react";

interface ArticleListProps {
  categories: string[];
  items: { slug: string; category: string; card: ReactNode }[];
}

const ALL = "Semua";

export function ArticleList({ categories, items }: ArticleListProps) {
  const [active, setActive] = useState(ALL);
  const visible = items.filter((item) => active === ALL || item.category === active);

  return (
    <>
      <div role="group" aria-label="Kategori artikel" className="flex flex-wrap justify-center gap-2.5">
        {[ALL, ...categories].map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={active === category}
            onClick={() => setActive(category)}
            className="min-h-11 rounded-(--r) border border-slate-300 bg-white px-5 text-base font-semibold text-foreground transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
          >
            {category}
          </button>
        ))}
      </div>
      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => (
          <li key={item.slug}>{item.card}</li>
        ))}
      </ul>
    </>
  );
}
