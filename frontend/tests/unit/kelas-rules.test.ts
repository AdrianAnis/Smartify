import { describe, expect, it } from "vitest";
import { generateKodeGabung } from "@/lib/kelas/kode.server";
import {
  KODE_GABUNG_ALPHABET,
  anggotaActionSchema,
  candidateName,
  defaultTahunAjaran,
  gabungKelasSchema,
  isKodeGabung,
  isTahunAjaran,
  isUuid,
  kelasInputSchema,
  kelasUpdateSchema,
} from "@/lib/kelas/rules";

describe("kode gabung", () => {
  it("generates 6 characters from the unambiguous alphabet", () => {
    for (let i = 0; i < 200; i += 1) {
      const kode = generateKodeGabung();
      expect(isKodeGabung(kode)).toBe(true);
      expect([...kode].every((char) => KODE_GABUNG_ALPHABET.includes(char))).toBe(true);
    }
  });

  it("rejects ambiguous characters and wrong lengths", () => {
    expect(isKodeGabung("ABCDE1")).toBe(false);
    expect(isKodeGabung("ABCDEO")).toBe(false);
    expect(isKodeGabung("ABCDEI")).toBe(false);
    expect(isKodeGabung("ABCDE")).toBe(false);
    expect(isKodeGabung("ABCDEFG")).toBe(false);
  });

  it("normalizes typed codes before validating", () => {
    expect(gabungKelasSchema.parse({ kode: " k7m-p2q " })).toEqual({ kode: "K7MP2Q" });
    expect(gabungKelasSchema.safeParse({ kode: "K7MP2" }).success).toBe(false);
    expect(gabungKelasSchema.safeParse({ kode: "K7MP2Q", kelas_id: 1 }).success).toBe(false);
  });
});

describe("tahun ajaran", () => {
  it("requires consecutive years", () => {
    expect(isTahunAjaran("2026/2027")).toBe(true);
    expect(isTahunAjaran("2026/2028")).toBe(false);
    expect(isTahunAjaran("2026-2027")).toBe(false);
  });

  it("starts a new school year in July, Jakarta time", () => {
    expect(defaultTahunAjaran(new Date("2026-06-30T12:00:00Z"))).toBe("2025/2026");
    expect(defaultTahunAjaran(new Date("2026-06-30T17:30:00Z"))).toBe("2026/2027");
    expect(defaultTahunAjaran(new Date("2027-01-10T00:00:00Z"))).toBe("2026/2027");
  });
});

describe("kelas input schema", () => {
  const valid = { nama: "  XI IPA 2 ", jenjang: "SMA", mata_pelajaran: "Fisika", tahun_ajaran: "2026/2027" };

  it("trims and accepts valid input", () => {
    expect(kelasInputSchema.parse(valid).nama).toBe("XI IPA 2");
  });

  it("enforces length, jenjang and strict keys", () => {
    expect(kelasInputSchema.safeParse({ ...valid, nama: "X" }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...valid, nama: "x".repeat(101) }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...valid, jenjang: "SMP" }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...valid, guru_id: 9 }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...valid, max_siswa: 500 }).success).toBe(false);
  });

  it("does not fill missing fields on partial updates", () => {
    expect(kelasUpdateSchema.parse({ nama: "XI IPA 3" })).toEqual({ nama: "XI IPA 3" });
    expect(kelasUpdateSchema.safeParse({ is_archived: true }).success).toBe(false);
  });

  it("accepts only known member actions", () => {
    expect(anggotaActionSchema.safeParse({ aksi: "keluarkan" }).success).toBe(true);
    expect(anggotaActionSchema.safeParse({ aksi: "hapus" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("checks uuid format", () => {
    expect(isUuid("93f7acb2-9fe2-402a-b3cb-58ae47e67406")).toBe(true);
    expect(isUuid("1")).toBe(false);
  });

  it("builds unique participant names within 50 characters", () => {
    expect(candidateName("  Budi   Santoso ", 0)).toBe("Budi Santoso");
    expect(candidateName("Budi", 1)).toBe("Budi (2)");
    expect(candidateName("x".repeat(60), 0)).toHaveLength(50);
    expect(candidateName("x".repeat(60), 9)).toHaveLength(50);
    expect(candidateName("   ", 0)).toBe("Siswa");
  });
});

describe("recent class activity", () => {
  it("picks the latest valid timestamp", async () => {
    const { latestTimestamp } = await import("@/lib/kelas/rules");
    expect(latestTimestamp(["2026-01-01T00:00:00Z", null, "bukan tanggal", "2026-03-01T00:00:00Z"])).toBe("2026-03-01T00:00:00Z");
    expect(latestTimestamp([null, undefined])).toBeNull();
  });

  it("lists active classes by latest activity, limited", async () => {
    const { recentlyActiveKelas } = await import("@/lib/kelas/rules");
    const kelas = [
      { id: "a", isArchived: false, aktivitasTerakhir: "2026-01-01T00:00:00Z" },
      { id: "b", isArchived: true, aktivitasTerakhir: "2026-12-01T00:00:00Z" },
      { id: "c", isArchived: false, aktivitasTerakhir: "2026-06-01T00:00:00Z" },
      { id: "d", isArchived: false, aktivitasTerakhir: "2026-03-01T00:00:00Z" },
    ];
    expect(recentlyActiveKelas(kelas, 2).map((item) => item.id)).toEqual(["c", "d"]);
    expect(kelas.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("class capacity", () => {
  it("defaults to the maximum and accepts 1 to 50", async () => {
    const { kelasInputSchema, kelasUpdateSchema } = await import("@/lib/kelas/rules");
    const base = { nama: "XI IPA 2", jenjang: "SMA", tahun_ajaran: "2026/2027" };
    expect(kelasInputSchema.parse(base).max_siswa).toBe(50);
    expect(kelasInputSchema.parse({ ...base, max_siswa: 30 }).max_siswa).toBe(30);
    expect(kelasInputSchema.safeParse({ ...base, max_siswa: 0 }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...base, max_siswa: 51 }).success).toBe(false);
    expect(kelasInputSchema.safeParse({ ...base, max_siswa: 2.5 }).success).toBe(false);
    expect(kelasUpdateSchema.parse({ nama: "XI IPA 3" })).toEqual({ nama: "XI IPA 3" });
  });
});

describe("member actions", () => {
  it("accepts only known actions", async () => {
    const { anggotaActionSchema } = await import("@/lib/kelas/rules");
    for (const aksi of ["keluarkan", "pulihkan", "terima", "tolak"]) {
      expect(anggotaActionSchema.safeParse({ aksi }).success).toBe(true);
    }
    expect(anggotaActionSchema.safeParse({ aksi: "hapus" }).success).toBe(false);
    expect(anggotaActionSchema.safeParse({ aksi: "terima", siswaId: "9" }).success).toBe(false);
  });
});
