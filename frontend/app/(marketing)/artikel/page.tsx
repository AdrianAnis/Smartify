import type { Metadata } from "next";
import { ArticleList } from "@/components/marketing/ArticleList";
import { articles } from "@/components/marketing/content/artikel";
import { ArticleCard } from "@/components/marketing/sections";
import { CtaBand, PageHero } from "@/components/marketing/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Artikel",
  description:
    "Tips praktis untuk guru SMA/SMK/MA sederajat tentang menyusun soal, menjalankan remedial, dan membaca hasil ulangan. Singkat dan bisa langsung dipakai.",
  path: "/artikel",
});

const categories = [...new Set(articles.map((article) => article.category))];

export default function ArticlesPage() {
  return (
    <>
      <PageHero
        title="Bacaan singkat"
        accent="untuk kelas besok"
        description="Tentang menyusun soal, remedial, dan membaca hasil ulangan."
      />
      <div className="site-wrap pt-12">
        <h2 className="sr-only">Daftar artikel</h2>
        <ArticleList
          categories={categories}
          items={articles.map((article) => ({
            slug: article.slug,
            category: article.category,
            card: <ArticleCard article={article} />,
          }))}
        />
      </div>
      <CtaBand
        title="Sudah punya materinya? Buat soalnya sekarang."
        text="Membuat akun tidak dipungut biaya. Pilih paket saat Anda siap."
      />
    </>
  );
}
