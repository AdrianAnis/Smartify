import type { Metadata } from "next";

export const SITE_URL = "https://smartifyedu.web.id";
export const SITE_NAME = "Smartify";

interface PageMeta {
  title: string;
  description: string;
  path: string;
  image?: string;
  article?: { published: string };
}

export function pageMetadata({ title, description, path, image = "beranda", article }: PageMeta): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${SITE_NAME}`;
  const images = [{ url: `/mockups/og-${image}.png`, width: 1200, height: 630, alt: title }];
  const shared = { title: fullTitle, description, url: path, siteName: SITE_NAME, locale: "id_ID", images };
  return {
    metadataBase: new URL(SITE_URL),
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: article ? { ...shared, type: "article", publishedTime: article.published } : { ...shared, type: "website" },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: images.map(({ url }) => url) },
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
