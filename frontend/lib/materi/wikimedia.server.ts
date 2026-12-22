import "server-only";
import { z } from "zod";
import type { GambarPenjelasan } from "./konten";

const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const TIMEOUT_MS = 6000;
const LEBAR_GAMBAR = 960;
const LISENSI_TERBUKA = /^(cc0|public domain|pd\b|cc by(-sa)? \d(\.\d)?)/i;

const metaSchema = z.object({ value: z.union([z.string(), z.number()]) }).optional();

const pageSchema = z.object({
  title: z.string(),
  index: z.number().optional(),
  imageinfo: z
    .array(
      z.object({
        thumburl: z.string().optional(),
        thumbwidth: z.number().optional(),
        thumbheight: z.number().optional(),
        descriptionurl: z.string(),
        mime: z.string().optional(),
        extmetadata: z
          .object({
            LicenseShortName: metaSchema,
            Artist: metaSchema,
            ObjectName: metaSchema,
          })
          .partial()
          .optional(),
      }),
    )
    .optional(),
});

const responseSchema = z.object({
  query: z.object({ pages: z.record(z.string(), pageSchema) }).optional(),
  error: z.object({ code: z.string() }).optional(),
});

function teksPolos(value: string | number | undefined, max: number) {
  if (value === undefined) return "";
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const HOST_GAMBAR = ["upload.wikimedia.org", "thumb.wikimedia.org"];

function hostAman(url: string, hosts: string[]) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && hosts.includes(parsed.hostname);
  } catch {
    return false;
  }
}

function urlPencarian(kataKunci: string) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${kataKunci} filetype:bitmap|drawing`,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: String(LEBAR_GAMBAR),
    iiextmetadatafilter: "LicenseShortName|Artist|ObjectName",
  });
  return `${COMMONS_API}?${params.toString()}`;
}

async function ambilHasil(kataKunci: string) {
  for (let percobaan = 0; percobaan < 2; percobaan++) {
    try {
      const response = await fetch(urlPencarian(kataKunci), {
        headers: { "User-Agent": "SmartifyEdu/1.0 (educational image lookup)" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
      if (!response.ok) return null;
      const parsed = responseSchema.safeParse(await response.json());
      if (!parsed.success) return null;
      if (parsed.data.query) return parsed.data.query;
      if (parsed.data.error?.code !== "cirrussearch-too-busy-error") return null;
    } catch {
      return null;
    }
    await new Promise((resolve) => setTimeout(resolve, 800));
  }
  return null;
}

export async function cariGambar(kataKunci: string, keterangan: string): Promise<GambarPenjelasan | null> {
  const query = await ambilHasil(kataKunci);
  if (!query) return null;

  const pages = Object.values(query.pages).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl || !info.thumbwidth || !info.thumbheight) continue;
    if (info.mime && !/^image\/(jpeg|png|svg\+xml|gif)$/.test(info.mime)) continue;
    if (!hostAman(info.thumburl, HOST_GAMBAR) || !hostAman(info.descriptionurl, ["commons.wikimedia.org"])) continue;

    const lisensi = teksPolos(info.extmetadata?.LicenseShortName?.value, 100);
    if (!LISENSI_TERBUKA.test(lisensi)) continue;

    const judul = teksPolos(info.extmetadata?.ObjectName?.value, 255) || page.title.replace(/^File:/, "").slice(0, 255);
    return {
      url: info.thumburl,
      sumberUrl: info.descriptionurl,
      judulSumber: judul,
      penulis: teksPolos(info.extmetadata?.Artist?.value, 255) || "Tidak disebutkan",
      lisensi,
      keterangan: keterangan.slice(0, 500),
      lebar: Math.min(info.thumbwidth, 4000),
      tinggi: Math.min(info.thumbheight, 4000),
    };
  }
  return null;
}
