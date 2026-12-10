import { describe, expect, it } from "vitest";
import { isAnswerMode, toAnswerMode } from "@/lib/quiz/labels";

describe("answer mode", () => {
  it("accepts only digital and kertas", () => {
    expect(isAnswerMode("digital")).toBe(true);
    expect(isAnswerMode("kertas")).toBe(true);
    expect(isAnswerMode("paper")).toBe(false);
    expect(isAnswerMode(undefined)).toBe(false);
  });

  it("falls back to digital for missing or unknown values", () => {
    expect(toAnswerMode("kertas")).toBe("kertas");
    expect(toAnswerMode(null)).toBe("digital");
    expect(toAnswerMode("KERTAS")).toBe("digital");
  });
});
