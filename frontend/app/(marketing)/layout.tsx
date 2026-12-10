import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingMotion } from "@/components/landing/LandingMotion";
import "@/components/landing/landing.css";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="landing-page" id="top">
      <LandingMotion />
      <a className="landing-skip" href="#konten">Langsung ke konten</a>
      <LandingNavbar />
      <main id="konten">{children}</main>
      <LandingFooter />
    </div>
  );
}
