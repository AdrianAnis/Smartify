import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const outDir = "public/mockups";
const desktop = ["ringkasan-nilai", "unggah-materi", "periksa-soal", "remedial", "analisis-nilai", "tabel-nilai"];
const mobile = ["soal-siswa", "hasil-siswa", "penjelasan-siswa"];
const shareCards = ["og-beranda", "og-buat-soal", "og-soal-remedial", "og-analisis-nilai", "og-penjelasan-siswa"];

const groups = [
  { names: desktop, width: 1440, scale: 2, webp: true },
  { names: mobile, width: 390, scale: 2, webp: true },
  { names: shareCards, width: 1200, scale: 1, webp: false },
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

for (const { names, width, scale, webp } of groups) {
  const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: scale });
  for (const name of names) {
    await page.goto(`${baseUrl}/_mockups/${name}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.locator("#mockup").screenshot({ omitBackground: true });
    const { width: w, height: h } = await sharp(shot).png({ palette: true, quality: 90 }).toFile(`${outDir}/${name}.png`);
    if (webp) await sharp(`${outDir}/${name}.png`).webp({ lossless: true }).toFile(`${outDir}/${name}.webp`);
    console.log(`${name} ${w}x${h}`);
  }
  await page.close();
}

await browser.close();
