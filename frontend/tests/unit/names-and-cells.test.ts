import { describe, expect, it } from "vitest";
import { dedupeNames, normalizeName } from "@/lib/classroom/names";
import { safeCell } from "@/lib/export/safe-cell";

describe("normalizeName", () => {
  it("menyamakan huruf besar, aksen, tanda baca, dan spasi", () => {
    expect(normalizeName("  Siti   Ráhma ")).toBe("siti rahma");
    expect(normalizeName("M. Fauzi")).toBe(normalizeName("m fauzi"));
  });
});

describe("dedupeNames", () => {
  it("membuang nama kosong dan duplikat dengan menyimpan penulisan pertama", () => {
    expect(dedupeNames(["Budi", " budi ", "", "Ani"])).toEqual(["Budi", "Ani"]);
  });
});

describe("safeCell", () => {
  it("menetralkan sel yang bisa dibaca Excel sebagai rumus", () => {
    expect(safeCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(safeCell("-2")).toBe("'-2");
    expect(safeCell("@cmd")).toBe("'@cmd");
    expect(safeCell("Pecahan")).toBe("Pecahan");
  });
});
