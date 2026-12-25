import type { Metadata } from "next";

export const SITE_URL = "https://smartifyedu.vercel.app";
export const SITE_NAME = "Smartify";
export const SITE_TITLE = "Smartify, asisten kuis untuk guru SMA, SMK, dan MA";
export const SITE_DESCRIPTION =
  "Buat soal dari PDF materi, bagikan ke siswa tanpa akun, dan baca nilainya per topik. Remedial disiapkan dari hasil kuis.";

interface PageMeta {
  title: string;
  description: string;
  path?: string;
  image?: string;
  article?: { published: string };
}

export function pageMetadata({ title, description, path, image = "beranda", article }: PageMeta): Metadata {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const images = [{ url: `/layar/og-${image}.png`, width: 1200, height: 630, type: "image/png", alt: title }];
  const shared = { title: fullTitle, description, ...(path && { url: path }), siteName: SITE_NAME, locale: "id_ID", images };
  return {
    metadataBase: new URL(SITE_URL),
    title: fullTitle,
    description,
    applicationName: SITE_NAME,
    ...(path && { alternates: { canonical: path } }),
    openGraph: article ? { ...shared, type: "article", publishedTime: article.published } : { ...shared, type: "website" },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
