import { describe, expect, it } from "vitest";
import { profilInputSchema } from "@/lib/kelas/profil";
import { computeProfilKey } from "@/lib/kelas/profil-key.server";

const base = {
  hobi: ["Sepak Bola", "memasak"],
  mapel_favorit: ["Matematika"],
  tentang_diri: "Ingin jadi  perawat",
  tingkat_bacaan: "menengah",
};

function key(input: Record<string, unknown>) {
  return computeProfilKey(profilInputSchema.parse(input));
}

describe("profil input schema", () => {
  it("fills defaults for an empty profile", () => {
    expect(profilInputSchema.parse({})).toEqual({ hobi: [], mapel_favorit: [], tentang_diri: "", tingkat_bacaan: "menengah" });
  });

  it("rejects too many choices, long text and unknown keys", () => {
    expect(profilInputSchema.safeParse({ ...base, hobi: ["a", "b", "c", "d", "e", "f"] }).success).toBe(false);
    expect(profilInputSchema.safeParse({ ...base, mapel_favorit: ["a", "b", "c", "d"] }).success).toBe(false);
    expect(profilInputSchema.safeParse({ ...base, hobi: ["x".repeat(41)] }).success).toBe(false);
    expect(profilInputSchema.safeParse({ ...base, tentang_diri: "x".repeat(301) }).success).toBe(false);
    expect(profilInputSchema.safeParse({ ...base, profil_key: "a".repeat(64) }).success).toBe(false);
  });

  it("deduplicates choices regardless of case and spacing", () => {
    expect(profilInputSchema.parse({ ...base, hobi: [" musik ", "Musik", "", "main   game"] }).hobi).toEqual(["musik", "main game"]);
  });
});

describe("profil_key", () => {
  it("is a 64 character hex digest", () => {
    expect(key(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("ignores choice order, case and spacing", () => {
    expect(key(base)).toBe(key({ ...base, hobi: ["MEMASAK", "sepak bola"], tentang_diri: " ingin jadi perawat " }));
  });

  it("changes when any personalisation field changes", () => {
    expect(key(base)).not.toBe(key({ ...base, tingkat_bacaan: "dasar" }));
    expect(key(base)).not.toBe(key({ ...base, hobi: ["catur"] }));
    expect(key(base)).not.toBe(key({ ...base, mapel_favorit: ["Fisika"] }));
    expect(key(base)).not.toBe(key({ ...base, tentang_diri: "Tinggal di pesisir" }));
  });
});
