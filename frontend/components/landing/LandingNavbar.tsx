"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/fitur", label: "Fitur" },
  { href: "/cara-kerja", label: "Cara kerja" },
  { href: "/paket", label: "Paket" },
  { href: "/artikel", label: "Artikel" },
  { href: "/faq", label: "FAQ" },
];

export function LandingNavbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="landing-nav">
      <div className="landing-nav-inner">
        <Link href="/" aria-label="Beranda Smartify" className="landing-logo">
          <Image
            src="/logo_smartify.svg"
            alt="Smartify"
            width={130}
            height={32}
            priority
          />
        </Link>
        <nav
          id="landing-navigation"
          aria-label="Navigasi utama"
          className="landing-nav-links"
          data-open={open}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <Link href="/auth/login" className="landing-mobile-login">
            Masuk ke akun
          </Link>
        </nav>
        <div className="landing-nav-actions">
          <Link href="/auth/login" className="landing-login">
            Masuk
          </Link>
          <Link
            href="/auth/register"
            className="landing-button landing-button-small"
          >
            Daftar
          </Link>
          <button
            type="button"
            className="landing-menu"
            aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={open}
            aria-controls="landing-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? "Tutup" : "Menu"}
          </button>
        </div>
      </div>
    </header>
  );
}
