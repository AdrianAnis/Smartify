import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

export default function PaperCheckLayout({ children }: { children: ReactNode }) {
  if (!PAPER_CHECK_ENABLED) redirect("/dashboard");
  return <>{children}</>;
}
