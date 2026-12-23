import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, pageMetadata } from "@/lib/seo";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION }),
  icons: {
    icon: "/icon_smartify.svg",
    shortcut: "/icon_smartify.svg",
    apple: "/apple-icon.png",
  },
  appleWebApp: { title: SITE_NAME },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${dmSans.variable} h-full antialiased bg-background`}
    >
      <body
        className={`${dmSans.className} min-h-full flex flex-col font-sans`}
      >
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
