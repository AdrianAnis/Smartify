"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { LOGIN, REGISTER, featureLinks, navLinks, type SiteLink } from "./content/site";
import { ChevronMark, Glyph } from "./icons";
import { ButtonLink } from "./ui";

const SCROLL_THRESHOLD = 12;
const ITEM_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 px-2.5 text-base font-medium text-slate-700 transition-colors hover:text-primary-strong aria-[current=page]:text-primary-strong xl:px-4";

function isWithin(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function Logo() {
  return (
    <Link href="/" aria-label="Smartify, ke beranda" className="inline-flex min-h-11 shrink-0 items-center justify-self-start">
      <Image src="/logo_smartify.svg" alt="" width={124} height={29} priority className="h-auto w-[7.75rem]" />
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openedByHover = useRef(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeAll = () => {
    setMenuOpen(false);
    dialogRef.current?.close();
  };

  const onMenuBlur = (event: FocusEvent) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
  };

  const onTriggerClick = () => {
    const keepOpen = openedByHover.current && menuOpen;
    openedByHover.current = false;
    setMenuOpen(keepOpen || !menuOpen);
  };

  const featureActive = isWithin(pathname, "/fitur");

  return (
    <div className="site-nav" data-scrolled={scrolled}>
      <nav aria-label="Utama" className="site-nav-bar">
        <Logo />
        <ul className="hidden items-center lg:flex">
          <li
            ref={menuRef}
            className="relative"
            onBlur={onMenuBlur}
            onPointerEnter={(event) => {
              if (event.pointerType !== "mouse" || menuOpen) return;
              openedByHover.current = true;
              setMenuOpen(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setMenuOpen(false);
            }}
          >
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="menu-fitur"
              className={`${ITEM_CLASS} ${featureActive ? "text-primary-strong" : ""}`}
              onClick={onTriggerClick}
            >
              Fitur
              <ChevronMark className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="menu-fitur" hidden={!menuOpen} className="site-pop absolute left-1/2 top-full -ml-40 w-80 pt-3">
              <ul className="site-menu-panel">
                {featureLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={pathname === link.href ? "page" : undefined}
                      onClick={closeAll}
                      className="flex min-h-14 items-center gap-3.5 rounded-(--r-in) px-2.5 font-medium text-foreground transition-colors hover:bg-primary-tint aria-[current=page]:bg-primary-tint"
                    >
                      <Glyph name={link.glyph} width={36} height={36} className="shrink-0" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isWithin(pathname, link.href) ? "page" : undefined}
                className={ITEM_CLASS}
                onClick={closeAll}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-1">
          <Link href={LOGIN.href} className={`${ITEM_CLASS} hidden! sm:inline-flex!`}>
            {LOGIN.label}
          </Link>
          <ButtonLink href={REGISTER.href} small className="hidden sm:inline-flex">
            {REGISTER.label}
          </ButtonLink>
          <button
            type="button"
            aria-haspopup="dialog"
            className="site-btn site-btn-sm site-btn-ghost lg:hidden"
            onClick={() => dialogRef.current?.showModal()}
          >
            Menu
          </button>
        </div>
      </nav>

      <dialog
        ref={dialogRef}
        aria-label="Menu utama"
        className="site-menu m-0 h-dvh max-h-none w-full max-w-none bg-white text-foreground lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-[4.25rem] shrink-0 items-center justify-between px-5">
            <Logo />
            <button type="button" className="site-btn site-btn-sm site-btn-ghost" onClick={() => dialogRef.current?.close()}>
              Tutup
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-3">
            <MobileLinks links={featureLinks} pathname={pathname} onNavigate={closeAll} title="Fitur" />
            <MobileLinks links={navLinks} pathname={pathname} onNavigate={closeAll} title="Lainnya" />
          </div>
          <div className="grid shrink-0 grid-cols-[auto_1fr] gap-3 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <ButtonLink href={LOGIN.href} variant="ghost">
              {LOGIN.label}
            </ButtonLink>
            <ButtonLink href={REGISTER.href}>{REGISTER.label}</ButtonLink>
          </div>
        </div>
      </dialog>
    </div>
  );
}

interface MobileLinksProps {
  title: string;
  links: SiteLink[];
  pathname: string;
  onNavigate: () => void;
}

function MobileLinks({ title, links, pathname, onNavigate }: MobileLinksProps) {
  return (
    <div className="mb-6">
      <p className="text-[0.9375rem] text-muted">{title}</p>
      <ul className="mt-1">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={onNavigate}
              className="font-display flex min-h-12 items-center text-xl font-bold aria-[current=page]:text-primary-strong"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
