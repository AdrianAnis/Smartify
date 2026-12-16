import type { Metadata } from "next";
import { siteFonts } from "@/components/marketing/fonts";
import { ButtonLink } from "@/components/marketing/ui";
import "@/components/marketing/site.css";

export const metadata: Metadata = { title: "Halaman tidak ditemukan | Smartify" };

export default function NotFound() {
  return (
    <main className={`site site-sky grid min-h-dvh place-items-center px-5 text-center ${siteFonts}`}>
      <div>
        <h1 className="text-[clamp(2.125rem,5vw,3.5rem)]">Halaman ini tidak ada</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-slate-700">
          Alamatnya mungkin salah ketik atau halamannya sudah dipindah.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/">Kembali ke beranda</ButtonLink>
          <ButtonLink href="/bantuan" variant="ghost">
            Cari di bantuan
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
