import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Smartify",
  description:
    "Smartify is a digital platform in Indonesia that helps users generate quizzes quickly and efficiently. It enables students to practice and improve their understanding, while allowing educators to create assessments in a more practical and scalable way using intelligent technology.",
  icons: {
    icon: "/icon_smartify.svg",
    shortcut: "/icon_smartify.svg",
    apple: "/apple-icon.png",
  },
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
      </body>
    </html>
  );
}
