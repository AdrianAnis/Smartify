import { expect, test } from "@playwright/test";

const MARKETING_PAGES = ["/", "/fitur", "/harga", "/bantuan"];

test("halaman utama membawa guru ke pendaftaran", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dari materi ajar jadi soal dalam hitungan menit");
  await page.getByRole("main").getByRole("link", { name: "Buat akun" }).first().click();
  await expect(page).toHaveURL("/auth/register");
});

for (const path of MARKETING_PAGES) {
  test(`isi halaman ${path} tidak terpotong di tepi layar`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.getByRole("main").evaluate((main) => main.scrollWidth - main.clientWidth);
    expect(overflow).toBe(0);
  });
}
