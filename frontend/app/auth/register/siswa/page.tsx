import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getSafeRedirect } from "@/lib/auth/safe-redirect";

export const metadata: Metadata = {
  title: "Daftar sebagai siswa | Smartify",
};

export default async function DaftarSiswaPage(props: PageProps<"/auth/register/siswa">) {
  const { redirect } = await props.searchParams;
  return <RegisterForm redirectTo={typeof redirect === "string" ? getSafeRedirect(redirect) : null} initialPeran="siswa" />;
}
