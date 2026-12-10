import type { Metadata } from "next";
import Link from "next/link";
import { articles } from "@/components/landing/content";
import { PageHeader } from "@/components/landing/PageHeader";

export const metadata: Metadata = {
  title: "Artikel | Smartify",
  description: "Tulisan singkat tentang menyusun soal, membaca hasil kuis, dan praktik kuis di kelas.",
};

export default function ArticlesPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Artikel" }]}
        overline="Artikel"
        title="Catatan praktis untuk guru yang memakai kuis di kelas."
        description="Tips menyusun soal, membaca hasil, dan menjalankan kuis tanpa membebani siswa."
      />

      <section className="landing-section landing-container" aria-label="Daftar artikel">
        <ul className="lp-article-list">
          {articles.map((article) => (
            <li key={article.slug} className="lp-card lp-card-link">
              <span className="lp-card-tag">{article.category}</span>
              <h2>
                <Link href={`/artikel/${article.slug}`}>{article.title}</Link>
              </h2>
              <p>{article.excerpt}</p>
              <Link href={`/artikel/${article.slug}`} className="landing-text-link">
                Baca artikel
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
