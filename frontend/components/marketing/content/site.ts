import type { GlyphName } from "../icons";

export const REGISTER = { href: "/auth/register", label: "Buat akun guru" };
export const LOGIN = { href: "/auth/login", label: "Masuk" };

export interface SiteLink {
  href: string;
  label: string;
}

export interface FeatureLink extends SiteLink {
  text: string;
  glyph: GlyphName;
}

export const featureLinks: FeatureLink[] = [
  {
    href: "/fitur/buat-soal",
    label: "Buat soal",
    text: "Unggah PDF atau foto halaman buku. Soal, kunci jawaban, dan penjelasannya disusun otomatis.",
    glyph: "soal",
  },
  {
    href: "/fitur/soal-remedial",
    label: "Soal remedial",
    text: "Siswa di bawah KKM sudah ditandai. Soal baru disusun dari semua topik kuis asal.",
    glyph: "remedial",
  },
  {
    href: "/fitur/analisis-nilai",
    label: "Analisis nilai",
    text: "Lihat siapa yang belum lulus dan topik mana yang perlu diulang.",
    glyph: "analisis",
  },
  {
    href: "/fitur/penjelasan-siswa",
    label: "Penjelasan untuk siswa",
    text: "Setelah kuis selesai, siswa membaca kunci jawaban dan penjelasan tiap nomor.",
    glyph: "penjelasan",
  },
];

export const navLinks: SiteLink[] = [
  { href: "/", label: "Beranda" },
  { href: "/cara-kerja", label: "Cara kerja" },
  { href: "/harga", label: "Harga" },
  { href: "/artikel", label: "Artikel" },
  { href: "/tentang", label: "Tentang" },
  { href: "/bantuan", label: "Bantuan" },
];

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
    ],
  },
  {
    title: "Panduan",
    links: [
      { href: "/artikel", label: "Artikel" },
      { href: "/bantuan", label: "Bantuan" },
      { href: "/untuk-guru", label: "Untuk guru SMA/SMK/MA" },
    ],
  },
  {
    title: "Perusahaan",
    links: [
      { href: "/tentang", label: "Tentang Smartify" },
      { href: "/tentang#roadmap", label: "Rencana pengembangan" },
      { href: "/kontak", label: "Kontak" },
      { href: "/privasi", label: "Kebijakan privasi" },
      { href: "/syarat", label: "Syarat penggunaan" },
    ],
  },
];
