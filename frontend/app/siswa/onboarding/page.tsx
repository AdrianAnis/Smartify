import type { Metadata } from "next";
import { OnboardingSiswa } from "@/components/siswa/OnboardingSiswa";
import { STUDENT_HOME, STUDENT_ONBOARDING, isStudentPath } from "@/lib/auth/roles";
import { getSafeRedirect } from "@/lib/auth/safe-redirect";

export const metadata: Metadata = {
  title: "Kenalan dulu | Smartify",
};

function tujuan(redirect: string | string[] | undefined) {
  if (typeof redirect !== "string") return STUDENT_HOME;
  const aman = getSafeRedirect(redirect);
  const bolehDituju = isStudentPath(aman) || aman.startsWith("/join/");
  return bolehDituju && !aman.startsWith(STUDENT_ONBOARDING) ? aman : STUDENT_HOME;
}

export default async function OnboardingPage(props: PageProps<"/siswa/onboarding">) {
  const { redirect } = await props.searchParams;
  return <OnboardingSiswa redirectTo={tujuan(redirect)} />;
}
