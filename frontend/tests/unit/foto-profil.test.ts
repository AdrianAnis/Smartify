import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { bacaFotoInternal, cekFileFoto, fotoTampil } from "@/lib/profil/foto";

vi.mock("@/lib/supabase/server", () => ({ supabaseServer: {} }));

const { FotoTidakValidError, prosesFoto } = await import("@/lib/profil/foto.server");

const FILE = "0123456789abcdef0123456789abcdef";

describe("alamat foto profil", () => {
  it("mengenali alamat foto internal yang sah saja", () => {
    expect(bacaFotoInternal(`/api/foto-profil/42/${FILE}`)).toEqual({ ownerId: "42", file: FILE });
    expect(bacaFotoInternal("/api/foto-profil/42/../../etc")).toBeNull();
    expect(bacaFotoInternal(`/api/foto-profil/abc/${FILE}`)).toBeNull();
  });

  it("hanya menampilkan foto internal atau foto akun Google", () => {
    expect(fotoTampil(`/api/foto-profil/7/${FILE}`)).toBe(`/api/foto-profil/7/${FILE}`);
    expect(fotoTampil("https://lh3.googleusercontent.com/a/abc")).toBe("https://lh3.googleusercontent.com/a/abc");
    expect(fotoTampil("https://contoh.invalid/foto.jpg")).toBeNull();
    expect(fotoTampil("javascript:alert(1)")).toBeNull();
    expect(fotoTampil(null)).toBeNull();
  });

  it("menolak file selain foto, file kosong, dan file terlalu besar", () => {
    expect(cekFileFoto({ size: 1000, type: "image/jpeg" })).toBeNull();
    expect(cekFileFoto({ size: 1000, type: "image/gif" })).not.toBeNull();
    expect(cekFileFoto({ size: 0, type: "image/png" })).not.toBeNull();
    expect(cekFileFoto({ size: 6 * 1024 * 1024, type: "image/webp" })).not.toBeNull();
  });
});

describe("pemrosesan foto profil", () => {
  it("memotong foto menjadi persegi 512 piksel WebP tanpa metadata", async () => {
    const asli = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#3366aa" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: "uji" } } })
      .toBuffer();
    const hasil = await sharp(await prosesFoto(asli)).metadata();
    expect(hasil.format).toBe("webp");
    expect(hasil.width).toBe(512);
    expect(hasil.height).toBe(512);
    expect(hasil.exif).toBeUndefined();
  });

  it("menolak isi file yang bukan gambar", async () => {
    await expect(prosesFoto(Buffer.from("bukan gambar"))).rejects.toBeInstanceOf(FotoTidakValidError);
  });
});
