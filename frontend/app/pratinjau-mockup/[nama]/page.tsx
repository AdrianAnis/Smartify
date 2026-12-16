import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteFonts } from "@/components/marketing/fonts";
import { ShareCard, shareCards } from "@/components/mockups/ShareCard";
import { mockups } from "@/components/mockups/registry";
import "@/components/marketing/site.css";

interface MockupPageProps {
  params: Promise<{ nama: string }>;
}

const WIDTHS = { laptop: "w-[70rem] max-w-full", panel: "w-[30rem] max-w-full", phone: "w-80 max-w-full" };

export const metadata: Metadata = { title: "Pratinjau mockup", robots: { index: false, follow: false } };

export default async function MockupPage({ params }: MockupPageProps) {
  const { nama } = await params;
  const mockup = mockups[nama];
  const card = shareCards[nama];
  if (!mockup && !card) notFound();

  return (
    <main className={`site grid min-h-dvh place-items-center ${siteFonts} ${card ? "" : "p-6"}`}>
      {card ? (
        <ShareCard {...card} />
      ) : (
        <div id="mockup" className={WIDTHS[mockup.width]}>
          {mockup.node}
        </div>
      )}
    </main>
  );
}
