import { describe, expect, it } from "vitest";
import { canCreateKisi } from "@/lib/kisi-kisi/rules";
import { FULL_CROP, MIN_CROP_SIZE, isFullCrop, moveCrop, nextRotation, resizeCrop } from "@/lib/quiz/crop";

describe("moveCrop", () => {
  it("menggeser area tanpa keluar dari foto", () => {
    const rect = { x: 0.2, y: 0.2, width: 0.5, height: 0.5 };
    expect(moveCrop(rect, 0.1, -0.1)).toEqual({ x: 0.30000000000000004, y: 0.1, width: 0.5, height: 0.5 });
    expect(moveCrop(rect, 5, 5)).toEqual({ x: 0.5, y: 0.5, width: 0.5, height: 0.5 });
    expect(moveCrop(rect, -5, -5)).toEqual({ x: 0, y: 0, width: 0.5, height: 0.5 });
  });
});

describe("resizeCrop", () => {
  it("menarik sudut kiri atas ke dalam", () => {
    const result = resizeCrop(FULL_CROP, "nw", 0.25, 0.1);
    expect(result).toEqual({ x: 0.25, y: 0.1, width: 0.75, height: 0.9 });
  });

  it("menarik sudut kanan bawah ke dalam", () => {
    const result = resizeCrop(FULL_CROP, "se", -0.4, -0.3);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
    expect(result.width).toBeCloseTo(0.6);
    expect(result.height).toBeCloseTo(0.7);
  });

  it("tidak membiarkan area lebih kecil dari batas minimal", () => {
    const result = resizeCrop(FULL_CROP, "se", -5, -5);
    expect(result.width).toBeCloseTo(MIN_CROP_SIZE);
    expect(result.height).toBeCloseTo(MIN_CROP_SIZE);
  });

  it("tidak keluar dari tepi foto", () => {
    expect(resizeCrop(FULL_CROP, "nw", -5, -5)).toEqual(FULL_CROP);
    expect(resizeCrop(FULL_CROP, "se", 5, 5)).toEqual(FULL_CROP);
  });
});

describe("nextRotation", () => {
  it("berputar 90 derajat searah jarum jam dan kembali ke 0", () => {
    expect(nextRotation(0)).toBe(90);
    expect(nextRotation(90)).toBe(180);
    expect(nextRotation(180)).toBe(270);
    expect(nextRotation(270)).toBe(0);
  });
});

describe("isFullCrop", () => {
  it("mengenali area penuh", () => {
    expect(isFullCrop(FULL_CROP)).toBe(true);
    expect(isFullCrop({ x: 0.1, y: 0, width: 0.9, height: 1 })).toBe(false);
  });
});

describe("canCreateKisi", () => {
  it("hanya mengizinkan kuis yang belum dimulai", () => {
    expect(canCreateKisi("draft")).toBe(true);
    expect(canCreateKisi("published")).toBe(true);
    expect(canCreateKisi("waiting")).toBe(true);
    expect(canCreateKisi("ongoing")).toBe(false);
    expect(canCreateKisi("selesai")).toBe(false);
  });
});
