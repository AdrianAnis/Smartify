import type { Metadata } from "next";
import { StudentShell } from "@/components/siswa/StudentShell";

export const metadata: Metadata = {
  title: "Smartify",
};

export default function SiswaLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
