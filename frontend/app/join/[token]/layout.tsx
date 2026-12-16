import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Kamu diundang mengerjakan kuis",
  description: "Buka tautan ini, isi namamu, lalu mulai mengerjakan. Tidak perlu membuat akun.",
  image: "kuis",
});

export default function JoinLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
