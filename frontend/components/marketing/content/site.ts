import type { FeatureGlyphName } from "../icons";

export const REGISTER = { href: "/auth/register", label: "Buat akun guru" };
export const LOGIN = { href: "/auth/login", label: "Masuk" };

export interface SiteLink {
  href: string;
  label: string;
}

export interface FeatureLink extends SiteLink {
  text: string;
  glyph: FeatureGlyphName;
}

export interface AudienceLink extends SiteLink {
  text: string;
}

export const featureLinks: FeatureLink[] = [
  {
    href: "/fitur/buat-soal",
    label: "Buat soal",
    text: "Dari PDF atau foto halaman buku, lengkap dengan kunci dan penjelasan.",
    glyph: "soal",
  },
  {
    href: "/fitur/soal-remedial",
    label: "Soal remedial",
    text: "Soal baru dari materi yang paling banyak salah.",
    glyph: "remedial",
  },
  {
    href: "/fitur/analisis-nilai",
    label: "Analisis nilai",
    text: "Lihat siapa yang belum lulus dan materi mana yang sulit.",
    glyph: "analisis",
  },
  {
    href: "/fitur/penjelasan-siswa",
    label: "Penjelasan untuk siswa",
    text: "Siswa tahu letak salahnya setelah kuis selesai.",
    glyph: "penjelasan",
  },
];

export const audienceLinks: AudienceLink[] = [
  {
    href: "/untuk-guru",
    label: "Untuk guru",
    text: "Siapkan ulangan harian, remedial, dan UTS dari materi sendiri.",
  },
  {
    href: "/untuk-sekolah",
    label: "Untuk sekolah",
    text: "Satu kesepakatan untuk banyak guru lewat paket Enterprise.",
  },
];

export const mainLinks = {
  home: { href: "/", label: "Beranda" },
  how: { href: "/cara-kerja", label: "Cara Kerja" },
  pricing: { href: "/harga", label: "Harga" },
  articles: { href: "/artikel", label: "Artikel" },
} satisfies Record<string, SiteLink>;

export interface FooterGroup {
  title: string;
  links: SiteLink[];
}

export const footerGroups: FooterGroup[] = [
  {
    title: "Produk",
    links: [
      ...featureLinks.map(({ href, label }) => ({ href, label })),
      { href: "/cara-kerja", label: "Cara kerja" },
      { href: "/harga", label: "Harga" },
      { href: "/contoh", label: "Contoh soal" },
    ],
  },
  {
    title: "Sumber",
    links: [
      { href: "/artikel", label: "Artikel" },
      { href: "/bantuan", label: "Bantuan" },
      ...audienceLinks.map(({ href, label }) => ({ href, label })),
    ],
  },
  {
    title: "Perusahaan",
    links: [
      { href: "/tentang", label: "Tentang Smartify" },
      { href: "/kontak", label: "Kontak" },
      { href: "/privasi", label: "Kebijakan privasi" },
      { href: "/syarat", label: "Syarat penggunaan" },
    ],
  },
];
