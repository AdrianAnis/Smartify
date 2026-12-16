import type { MetadataRoute } from "next";
import { articles } from "@/components/marketing/content/artikel";
import { featureLinks } from "@/components/marketing/content/site";
import { SITE_URL } from "@/lib/seo";

const PAGES = [
  "",
  "/fitur",
  ...featureLinks.map((link) => link.href),
  "/cara-kerja",
  "/untuk-guru",
  "/untuk-sekolah",
  "/harga",
  "/contoh",
  "/artikel",
  "/bantuan",
  "/tentang",
  "/kontak",
  "/privasi",
  "/syarat",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...articles.map((article) => ({ url: `${SITE_URL}/artikel/${article.slug}`, lastModified: article.published })),
  ];
}
