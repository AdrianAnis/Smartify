import Image from "next/image";
import Link from "next/link";
import { footerGroups } from "./content/site";

export function Footer() {
  return (
    <footer className="mt-16">
      <div className="site-wrap grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr] lg:gap-16">
        <div>
          <Image src="/logo_smartify.svg" alt="Smartify" width={132} height={31} className="h-auto w-32" />
          <p className="mt-4 max-w-xs text-base">Asisten kuis untuk guru SMA/SMK/MA sederajat. Soal, nilai, dan remedial dari materi ajar sendiri.</p>
        </div>
        <nav aria-label="Tautan kaki halaman" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-base leading-normal tracking-normal">{group.title}</h2>
              <ul className="mt-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-[0.9375rem] underline-offset-4 hover:text-primary-strong hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <p className="site-wrap pb-10 text-[0.9375rem]">© {new Date().getFullYear()} Smartify</p>
    </footer>
  );
}
