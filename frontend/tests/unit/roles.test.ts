import { describe, expect, it } from "vitest";
import { homePathForRole, isApiAllowedForRole, isStudentPath, roleFromClaim, studentRegisterHref } from "@/lib/auth/roles";
import { buildSiswaBreadcrumbs } from "@/lib/dashboard/breadcrumbs";

describe("role routing", () => {
  it("treats tokens without a role claim as teachers", () => {
    expect(roleFromClaim(undefined)).toBe("guru");
    expect(roleFromClaim("")).toBe("guru");
    expect(roleFromClaim("siswa")).toBe("siswa");
  });

  it("sends each role to its own home", () => {
    expect(homePathForRole("siswa")).toBe("/siswa");
    expect(homePathForRole("guru")).toBe("/dashboard");
    expect(isStudentPath("/siswa/kelas/x")).toBe(true);
    expect(isStudentPath("/siswaku")).toBe(false);
  });

  it("blocks students from teacher APIs and teachers from student APIs", () => {
    expect(isApiAllowedForRole("/api/kelas", "siswa")).toBe(false);
    expect(isApiAllowedForRole("/api/quiz/abc/start", "siswa")).toBe(false);
    expect(isApiAllowedForRole("/api/generate", "siswa")).toBe(false);
    expect(isApiAllowedForRole("/api/join/token", "siswa")).toBe(true);
    expect(isApiAllowedForRole("/api/siswa/kelas", "siswa")).toBe(true);
    expect(isApiAllowedForRole("/api/siswa/kelas", "guru")).toBe(false);
    expect(isApiAllowedForRole("/api/siswa/profil", "admin")).toBe(false);
    expect(isApiAllowedForRole("/api/kelas", "guru")).toBe(true);
  });

  it("sends student sign-ups to onboarding and keeps the return path", () => {
    expect(studentRegisterHref(null)).toBe("/auth/register/siswa");
    expect(studentRegisterHref("/siswa/gabung/ABC234")).toBe("/auth/register/siswa?redirect=%2Fsiswa%2Fgabung%2FABC234");
  });

  it("builds student breadcrumbs from the student menu", () => {
    expect(buildSiswaBreadcrumbs("/siswa").map((crumb) => crumb.label)).toEqual(["Beranda"]);
    expect(buildSiswaBreadcrumbs("/siswa/kelas/abc").map((crumb) => crumb.label)).toEqual(["Kelas", "Detail kelas"]);
    expect(buildSiswaBreadcrumbs("/siswa/gabung/ABC234").map((crumb) => crumb.label)).toEqual(["Kelas", "Gabung kelas"]);
    expect(buildSiswaBreadcrumbs("/siswa/nilai").map((crumb) => crumb.label)).toEqual(["Nilai"]);
    expect(buildSiswaBreadcrumbs("/siswa/materi/abc").map((crumb) => crumb.label)).toEqual(["Kelas", "Materi"]);
  });
});
