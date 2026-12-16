import Link from "next/link";
import { formatArticleDate, readingMinutes, type Article } from "./content/artikel";
import type { TitledText } from "./content/fitur";

export function TextColumns({ items }: { items: TitledText[] }) {
  return (
    <dl className={`grid gap-x-12 gap-y-9 ${items.length === 4 ? "sm:grid-cols-2" : "md:grid-cols-3"}`}>
      {items.map((item) => (
        <div key={item.title}>
          <dt className="font-display text-xl font-bold">{item.title}</dt>
          <dd className="mt-2">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="relative flex h-full flex-col rounded-(--r) border border-border bg-white p-6 transition-colors hover:border-primary">
      <p className="text-sm font-semibold text-primary-strong">{article.category}</p>
      <h3 className="mt-3 text-xl">
        <Link href={`/artikel/${article.slug}`} className="after:absolute after:inset-0">
          {article.title}
        </Link>
      </h3>
      <p className="mt-auto pt-6 text-[0.9375rem]">
        {formatArticleDate(article.published)}, {readingMinutes(article)} menit baca
      </p>
    </article>
  );
}
