import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaSection } from "@/components/landing/CtaSection";
import { articles, findArticle, type ArticleBlock } from "@/components/landing/content";
import { PageHeader } from "@/components/landing/PageHeader";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) return {};
  return {
    title: `${article.title} | Smartify`,
    description: article.excerpt,
  };
}

function renderBlock(block: ArticleBlock) {
  if (block.type === "h2") return <h2 key={block.text}>{block.text}</h2>;
  if (block.type === "ul") {
    return (
      <ul key={block.items[0]}>
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p key={block.text}>{block.text}</p>;
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) notFound();

  const others = articles.filter((item) => item.slug !== article.slug);

  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/", label: "Beranda" },
          { href: "/artikel", label: "Artikel" },
          { label: article.title },
        ]}
        overline={article.category}
        title={article.title}
        description={article.excerpt}
      />

      <article className="landing-container lp-article-body">
        {article.body.map(renderBlock)}
      </article>

      <section className="landing-section landing-container" aria-labelledby="more-articles-title">
        <h2 id="more-articles-title" className="lp-section-title">Artikel lainnya</h2>
        <ul className="lp-article-list">
          {others.map((item) => (
            <li key={item.slug} className="lp-card lp-card-link">
              <span className="lp-card-tag">{item.category}</span>
              <h3>
                <Link href={`/artikel/${item.slug}`}>{item.title}</Link>
              </h3>
              <p>{item.excerpt}</p>
            </li>
          ))}
        </ul>
      </section>

      <CtaSection />
    </>
  );
}
