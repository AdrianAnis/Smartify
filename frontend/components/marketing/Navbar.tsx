"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { LOGIN, REGISTER, audienceLinks, featureLinks, mainLinks } from "./content/site";
import { ChevronMark, FeatureGlyph } from "./icons";
import { ButtonLink } from "./ui";

type MenuId = "fitur" | "untuk";

const SCROLL_THRESHOLD = 24;
const ITEM_CLASS =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[0.9375rem] font-medium text-foreground transition-colors xl:px-4";

function itemClass(active: boolean) {
  return `${ITEM_CLASS} ${active ? "bg-white text-primary-strong" : "hover:bg-white/70"}`;
}

function isWithin(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function Logo() {
  return (
    <Link href="/" aria-label="Smartify, ke beranda" className="inline-flex min-h-11 shrink-0 items-center">
      <Image src="/logo_smartify.svg" alt="" width={124} height={29} priority className="h-auto w-[7.75rem]" />
    </Link>
  );
}

export function Navbar({ highlight }: { highlight: ReactNode }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openedPassively = useRef(false);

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
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const trigger = navRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${openMenu}"]`);
      setOpenMenu(null);
      if (navRef.current?.querySelector("[data-panel]")?.contains(document.activeElement)) trigger?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const closeAll = () => {
    setOpenMenu(null);
    dialogRef.current?.close();
  };

  const onBlur = (event: FocusEvent) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
  };

  const trigger = (id: MenuId, label: string, active: boolean) => (
    <button
      type="button"
      data-menu={id}
      aria-expanded={openMenu === id}
      aria-controls={`menu-${id}`}
      className={itemClass(active)}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || openMenu === id) return;
        openedPassively.current = true;
        setOpenMenu(id);
      }}
      onClick={() => {
        const keepOpen = openedPassively.current && openMenu === id;
        openedPassively.current = false;
        setOpenMenu(openMenu === id && !keepOpen ? null : id);
      }}
    >
      {label}
      <ChevronMark className={`transition-transform ${openMenu === id ? "rotate-180" : ""}`} />
    </button>
  );

  const plainLink = ({ href, label }: { href: string; label: string }) => {
    const active = href === "/" ? pathname === "/" : isWithin(pathname, href);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={itemClass(active)}
          onClick={closeAll}
          onPointerEnter={() => setOpenMenu(null)}
        >
          {label}
        </Link>
      </li>
    );
  };

  const featureActive = isWithin(pathname, "/fitur");
  const audienceActive = audienceLinks.some((link) => pathname === link.href);

  return (
    <div className="sticky top-3 z-40 -mb-[4.25rem] px-3">
      <div
        ref={navRef}
        data-scrolled={scrolled}
        className="site-nav relative mx-auto max-w-[1120px]"
        onBlur={onBlur}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setOpenMenu(null);
        }}
      >
        <nav
          aria-label="Utama"
          className="site-nav-bar flex min-h-[4.25rem] items-center justify-between gap-3 rounded-full border border-border py-2 pl-5 pr-2.5"
        >
          <Logo />
          <ul className="hidden items-center rounded-full bg-primary-tint p-1 lg:flex">
            {plainLink(mainLinks.home)}
            <li>{trigger("fitur", "Fitur", featureActive)}</li>
            {plainLink(mainLinks.how)}
            <li className="relative">
              {trigger("untuk", "Untuk", audienceActive)}
              <div
                id="menu-untuk"
                data-panel=""
                hidden={openMenu !== "untuk"}
                className="site-pop absolute left-1/2 top-[calc(100%+1.25rem)] -ml-[12.5rem] w-[25rem]"
              >
                <ul className="grid gap-1 rounded-[24px] border border-border bg-white p-2.5 shadow-[0_32px_64px_-40px_rgb(11_42_111/0.55)]">
                  {audienceLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={pathname === link.href ? "page" : undefined}
                        onClick={closeAll}
                        className="block rounded-2xl px-4 py-3.5 hover:bg-primary-tint aria-[current=page]:bg-primary-tint"
                      >
                        <span className="font-semibold text-foreground">{link.label}</span>
                        <span className="mt-0.5 block text-[0.9375rem] leading-normal text-muted">{link.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
            {plainLink(mainLinks.pricing)}
            {plainLink(mainLinks.articles)}
          </ul>
          <div className="flex items-center gap-1">
            <Link
              href={LOGIN.href}
              className="hidden min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-semibold text-foreground hover:text-primary-strong sm:inline-flex"
            >
              {LOGIN.label}
            </Link>
            <div className="hidden sm:block">
              <ButtonLink href={REGISTER.href} arrow small>
                {REGISTER.label}
              </ButtonLink>
            </div>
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

        <div
          id="menu-fitur"
          data-panel=""
          hidden={openMenu !== "fitur"}
          className="site-pop absolute inset-x-0 top-full pt-2.5"
        >
          <div className="grid grid-cols-[1.55fr_1fr] gap-3 rounded-[28px] border border-border bg-white p-3 shadow-[0_32px_64px_-40px_rgb(11_42_111/0.55)]">
            <div className="p-2">
              <ul className="grid grid-cols-2 gap-1">
                {featureLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={pathname === link.href ? "page" : undefined}
                      onClick={closeAll}
                      className="flex h-full flex-col rounded-2xl p-4 hover:bg-primary-tint aria-[current=page]:bg-primary-tint"
                    >
                      <FeatureGlyph name={link.glyph} />
                      <span className="mt-3 font-semibold text-foreground">{link.label}</span>
                      <span className="mt-1 text-[0.9375rem] leading-normal text-muted">{link.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/fitur" onClick={closeAll} className="site-link ml-4 mt-1 inline-flex min-h-11 items-center text-[0.9375rem]">
                Lihat semua fitur
              </Link>
            </div>
            <Link href="/contoh" onClick={closeAll} className="group flex flex-col overflow-hidden rounded-[20px] bg-primary-tint p-5">
              <span className="font-semibold text-foreground">Penasaran hasilnya seperti apa?</span>
              <span className="mt-1 text-[0.9375rem] leading-normal text-muted">
                Buka contoh soal yang sudah jadi, tanpa daftar.
              </span>
              <span className="site-link mt-2 inline-flex min-h-8 items-center text-[0.9375rem]">Lihat contoh soal</span>
              <div className="relative -mb-5 mt-4 min-h-44 flex-1">
                <div className="absolute inset-0 overflow-hidden">{highlight}</div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Menu utama"
        className="site-menu m-0 h-dvh max-h-none w-full max-w-none bg-white text-foreground lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-[4.25rem] shrink-0 items-center justify-between border-b border-border px-5">
            <Logo />
            <button type="button" className="site-btn site-btn-sm site-btn-ghost" onClick={() => dialogRef.current?.close()}>
              Tutup
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-3">
            <MobileLink link={mainLinks.home} pathname={pathname} onNavigate={closeAll} />
            <MobileGroup
              title="Fitur"
              links={[...featureLinks, { href: "/fitur", label: "Semua fitur" }]}
              pathname={pathname}
              defaultOpen={featureActive}
              onNavigate={closeAll}
            />
            <MobileLink link={mainLinks.how} pathname={pathname} onNavigate={closeAll} />
            <MobileGroup
              title="Untuk"
              links={audienceLinks}
              pathname={pathname}
              defaultOpen={audienceActive}
              onNavigate={closeAll}
            />
            <MobileLink link={mainLinks.pricing} pathname={pathname} onNavigate={closeAll} />
            <MobileLink link={mainLinks.articles} pathname={pathname} onNavigate={closeAll} />
            <MobileLink link={{ href: "/contoh", label: "Contoh soal" }} pathname={pathname} onNavigate={closeAll} />
          </div>
          <div className="grid shrink-0 grid-cols-[auto_1fr] gap-3 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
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

interface MobileProps {
  pathname: string;
  onNavigate: () => void;
}

function MobileLink({ link, pathname, onNavigate }: MobileProps & { link: { href: string; label: string } }) {
  return (
    <Link
      href={link.href}
      aria-current={pathname === link.href ? "page" : undefined}
      onClick={onNavigate}
      className="font-display flex min-h-14 items-center border-b border-border text-lg font-bold text-foreground aria-[current=page]:text-primary-strong"
    >
      {link.label}
    </Link>
  );
}

interface MobileGroupProps extends MobileProps {
  title: string;
  links: { href: string; label: string }[];
  defaultOpen: boolean;
}

function MobileGroup({ title, links, pathname, defaultOpen, onNavigate }: MobileGroupProps) {
  return (
    <details className="site-details border-b border-border" open={defaultOpen}>
      <summary className="font-display flex min-h-14 items-center justify-between text-lg font-bold">
        {title}
        <ChevronMark className="site-chevron" width={18} height={18} />
      </summary>
      <ul className="pb-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={onNavigate}
              className="flex min-h-12 items-center rounded-xl px-4 text-base font-medium text-slate-700 aria-[current=page]:bg-primary-tint aria-[current=page]:text-primary-strong"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
