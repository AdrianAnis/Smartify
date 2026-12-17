import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Undangan mengerjakan kuis",
  description: "Buka tautan ini, isi nama, lalu mulai mengerjakan. Tidak perlu membuat akun.",
  image: "kuis",
});

export default function JoinLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
