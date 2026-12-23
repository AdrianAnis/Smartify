import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { isIosDevice } from "@/lib/pwa/platform";

const publicPath = (url: string) => new URL(`../../public${url}`, import.meta.url);

describe("manifest", () => {
  it("opens on the dashboard so the proxy can route each role", () => {
    expect(manifest().start_url).toBe("/dashboard");
    expect(manifest().display).toBe("standalone");
  });

  it("points at icons whose real size matches", () => {
    for (const icon of manifest().icons ?? []) {
      const file = publicPath(icon.src);
      expect(existsSync(file)).toBe(true);
      const png = readFileSync(file);
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
    }
  });
});

describe("isIosDevice", () => {
  it("detects iPhone and iPad, including iPad with a desktop user agent", () => {
    expect(isIosDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe(true);
    expect(isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
  });

  it("ignores Mac, Android and Windows", () => {
    expect(isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isIosDevice("Mozilla/5.0 (Linux; Android 15)", 5)).toBe(false);
    expect(isIosDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 10)).toBe(false);
  });
});
