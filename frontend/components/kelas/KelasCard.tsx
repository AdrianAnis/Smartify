import Link from "next/link";
import type { ReactNode } from "react";
import { KelasMotif } from "@/components/kelas/KelasMotif";
import { Avatar } from "@/components/ui/Avatar";
import { temaKelas, type PilihanTema, type TemaKelas } from "@/lib/kelas/tema";

export function KelasBanner({ tema, className = "", children }: { tema: TemaKelas; className?: string; children?: ReactNode }) {
  return (
    <div className={`relative overflow-hidden text-white ${className}`} style={{ backgroundColor: tema.warna }}>
      <KelasMotif motif={tema.motif} className="absolute inset-y-0 right-0 h-full w-3/4 text-white/25" />
      {children && <div className="relative min-w-0">{children}</div>}
    </div>
  );
}

interface KelasCardProps {
  href: string;
  kelas: { id: string; nama: string; mataPelajaran: string | null; isArchived: boolean; tema?: PilihanTema };
  subjudul: string;
  guru?: { nama: string; foto: string | null };
  footer?: ReactNode;
  children: ReactNode;
}

export function KelasCard({ href, kelas, subjudul, guru, footer, children }: KelasCardProps) {
  return (
    <Link
      href={href}
      className="focus-ring group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md active:shadow-sm"
    >
      <KelasBanner tema={temaKelas(kelas)} className="h-32 px-5 py-4">
        <div className={guru ? "pr-20" : ""}>
          <h3 className="truncate text-xl font-semibold leading-tight group-hover:underline">{kelas.nama}</h3>
          <p className="mt-1 truncate text-base">{subjudul}</p>
          {guru && <p className="mt-3 truncate text-base font-semibold">{guru.nama}</p>}
        </div>
      </KelasBanner>
      {guru && (
        <span className="absolute right-5 top-[92px] rounded-full border-4 border-card bg-card">
          <Avatar nama={guru.nama} foto={guru.foto} tone="tint" className="h-14 w-14 text-lg" />
        </span>
      )}
      <div className="flex-1 px-5 pb-5 pt-6">{children}</div>
      {footer && <div className="border-t border-border px-5 py-3 text-base text-muted">{footer}</div>}
    </Link>
  );
}

export function KelasCardGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 [&>li]:min-w-0">
      {children}
    </ul>
  );
}
