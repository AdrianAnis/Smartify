export const STUDENT_HOME = "/siswa";
export const TEACHER_HOME = "/dashboard";
export const STUDENT_ONBOARDING = "/siswa/onboarding";

export type SelfServiceRole = "guru" | "siswa";

export function parseSelfServiceRole(value: unknown): SelfServiceRole | null {
  return value === "guru" || value === "siswa" ? value : null;
}

const STUDENT_API_PREFIX = "/api/siswa";

const TEACHER_API_PREFIXES = [
  "/api/ai",
  "/api/asisten",
  "/api/dashboard",
  "/api/generate",
  "/api/kelas",
  "/api/payment",
  "/api/pemeriksaan",
  "/api/quiz",
  "/api/remedial",
  "/api/user/billing",
  "/api/user/quota",
];

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function roleFromClaim(claim: unknown) {
  return typeof claim === "string" && claim ? claim : "guru";
}

export function isStudentRole(role: string) {
  return role === "siswa";
}

export function homePathForRole(role: string) {
  return role === "siswa" ? STUDENT_HOME : TEACHER_HOME;
}

export function studentRegisterHref(redirectTo: string | null) {
  const base = "/auth/register/siswa";
  return redirectTo ? `${base}?redirect=${encodeURIComponent(redirectTo)}` : base;
}

export function studentOnboardingHref(redirectTo: string | null) {
  return redirectTo ? `${STUDENT_ONBOARDING}?redirect=${encodeURIComponent(redirectTo)}` : STUDENT_ONBOARDING;
}

export function isStudentPath(pathname: string) {
  return matchesPrefix(pathname, STUDENT_HOME);
}

export function isApiAllowedForRole(pathname: string, role: string) {
  if (matchesPrefix(pathname, STUDENT_API_PREFIX)) return role === "siswa";
  if (role !== "siswa") return true;
  return !TEACHER_API_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}
