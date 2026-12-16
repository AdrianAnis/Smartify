import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ARTICLE_AUTHOR,
  articles,
  findArticle,
  formatArticleDate,
  headingId,
  readingMinutes,
  type ArticleBlock,
} from "@/components/marketing/content/artikel";
import { JsonLd } from "@/components/marketing/JsonLd";
import { ArticleCard } from "@/components/marketing/sections";
import { Breadcrumb, CtaBand, SectionHeading } from "@/components/marketing/ui";
import { SITE_NAME, SITE_URL, pageMetadata } from "@/lib/seo";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

const RELATED_COUNT = 3;

export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) return {};
  return pageMetadata({
    title: article.title,
    description: article.excerpt,
    path: `/artikel/${slug}`,
    article: { published: article.published },
  });
}

function Block({ block }: { block: ArticleBlock }) {
  if (block.type === "h2") {
    return (
      <h2 id={headingId(block.text)} className="mb-3 mt-11 text-2xl">
        {block.text}
      </h2>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="my-5 list-disc space-y-2.5 pl-5 marker:text-primary">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p className="my-4">{block.text}</p>;
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = findArticle(slug);
  if (!article) notFound();

  const headings = article.body.flatMap((block) => (block.type === "h2" ? [block.text] : []));
  const others = articles.filter((item) => item.slug !== slug).slice(0, RELATED_COUNT);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.excerpt,
          datePublished: article.published,
          inLanguage: "id",
          mainEntityOfPage: `${SITE_URL}/artikel/${slug}`,
          image: `${SITE_URL}/mockups/og-beranda.png`,
          author: { "@type": "Organization", name: ARTICLE_AUTHOR, url: `${SITE_URL}/tentang` },
          publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        }}
      />
      <article>
        <header className="site-sky pb-14 pt-32 sm:pt-40">
          <div className="site-wrap">
            <Breadcrumb
              items={[{ href: "/", label: "Beranda" }, { href: "/artikel", label: "Artikel" }, { label: article.category }]}
              className="mb-4"
            />
            <h1 className="max-w-4xl text-[clamp(2rem,4.2vw,3.25rem)]">{article.title}</h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-700">{article.excerpt}</p>
            <p className="mt-6 text-base text-slate-700">
              {ARTICLE_AUTHOR}, <time dateTime={article.published}>{formatArticleDate(article.published)}</time>,{" "}
              {readingMinutes(article)} menit baca
            </p>
          </div>
        </header>
        <div className="site-wrap grid gap-10 pt-12 lg:grid-cols-[16rem_minmax(0,42rem)] lg:gap-16">
          <nav aria-label="Daftar isi" className="lg:sticky lg:top-28 lg:self-start">
            <p className="font-semibold text-foreground">Daftar isi</p>
            <ol className="mt-2 border-l border-border">
              {headings.map((heading) => (
                <li key={heading}>
                  <a
                    href={`#${headingId(heading)}`}
                    className="flex min-h-11 items-center py-1.5 pl-4 text-base leading-snug hover:text-primary-strong"
                  >
                    {heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="text-lg text-slate-700">
            {article.body.map((block, index) =>
              index === 0 ? (
                <div key={index}>
                  <Block block={block} />
                  <figure className="my-8 rounded-[24px] bg-hero p-5 sm:p-10">
                    <Image
                      src={article.image.src}
                      alt={article.image.alt}
                      width={article.image.width}
                      height={article.image.height}
                      sizes="(min-width: 1024px) 480px, 80vw"
                      className="mx-auto h-auto w-full max-w-md"
                    />
                    <figcaption className="mt-4 text-center text-[0.9375rem]">Contoh tampilan di Smartify</figcaption>
                  </figure>
                </div>
              ) : (
                <Block key={index} block={block} />
              ),
            )}
          </div>
        </div>
      </article>

      <section className="site-section site-wrap" aria-labelledby="lainnya">
        <SectionHeading id="lainnya" title="Baca juga" />
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {others.map((item) => (
            <li key={item.slug}>
              <ArticleCard article={item} />
            </li>
          ))}
        </ul>
      </section>

      <CtaBand
        title="Mau langsung dipraktikkan?"
        accent="Mulai dari satu materi."
        text="Buat akun guru, atau coba contoh soal tanpa mendaftar."
      />
    </>
  );
}
