"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { GabungKelasButton } from "@/components/siswa/GabungKelasButton";
import { KelasSiswaList } from "@/components/siswa/KelasSiswaList";
import { KuisSiswaItem } from "@/components/siswa/KuisSiswaItem";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAutoRefresh } from "@/lib/api/use-auto-refresh";
import { useResource } from "@/lib/api/use-resource";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { kelasMeta, withoutTrailingPeriod } from "@/lib/kelas/format";
import type { BerandaSiswaResponse } from "@/lib/kelas/types";

const LINK_CLASS =
  "focus-ring inline-flex min-h-12 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline";

function BerandaSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <span className="sr-only" role="status">
        Memuat beranda
      </span>
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function SectionHeader({ id, title, action }: { id: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="text-xl font-bold text-foreground">
        {title}
      </h2>
      {action}
    </div>
  );
}

function GabungHero({ onRequested }: { onRequested: () => void }) {
  return (
    <section aria-labelledby="gabung-title" className="brand-dots flex items-center justify-between gap-8 rounded-xl border border-border p-6 sm:p-8">
      <div className="min-w-0 flex-1">
        <h2 id="gabung-title" className="text-2xl font-bold text-foreground">
          Gabung ke kelas pertama Anda
        </h2>
        <p className="mt-2 max-w-lg text-balance text-base leading-7 text-muted">
          Siapkan kode 6 karakter dari guru, atau pindai QR kelas. Materi, kuis, dan nilai muncul di sini setelah guru menyetujui.
        </p>
        <GabungKelasButton onRequested={onRequested} className="mt-6 w-full sm:w-auto" />
      </div>
      <Image
        src="/images/join-class.jpg"
        alt=""
        width={2400}
        height={1350}
        sizes="400px"
        priority
        className="hidden h-auto w-[40%] max-w-[400px] shrink-0 rounded-lg object-cover lg:block"
      />
    </section>
  );
}

function ProfilCard() {
  return (
    <section
      aria-labelledby="profil-title"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div>
        <h2 id="profil-title" className="text-lg font-semibold text-foreground">
          Lengkapi profil belajar
        </h2>
        <p className="mt-1 max-w-xl text-base text-muted">
          Hobi dan pelajaran favorit Anda dipakai agar penjelasan materi terasa lebih dekat.
        </p>
      </div>
      <Link href="/siswa/profil" className="btn-outline w-full shrink-0 sm:w-auto">
        Isi profil belajar
      </Link>
    </section>
  );
}

function PermintaanSection({ data }: { data: BerandaSiswaResponse }) {
  if (data.permintaan.length === 0) return null;
  return (
    <section aria-labelledby="permintaan-title">
      <SectionHeader id="permintaan-title" title="Menunggu persetujuan guru" />
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {data.permintaan.map((kelas) => (
          <li key={kelas.id} className="px-5 py-4">
            <p className="break-words text-base font-semibold text-foreground">{kelas.nama}</p>
            <p className="text-base text-muted">
              {kelasMeta(kelas)}. Guru: {kelas.namaGuru}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function KuisSection({ data }: { data: BerandaSiswaResponse }) {
  return (
    <section aria-labelledby="kuis-tertunda-title">
      <SectionHeader id="kuis-tertunda-title" title="Kuis yang belum dikerjakan" />
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {data.kuis.map((kuis) => (
          <li key={kuis.id}>
            <KuisSiswaItem kuis={kuis} kelasNama={kuis.kelas.nama} kelasHref={`/siswa/kelas/${kuis.kelas.id}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function KelasTerbaruSection({ data }: { data: BerandaSiswaResponse }) {
  return (
    <section aria-labelledby="kelas-terbaru-title">
      <SectionHeader
        id="kelas-terbaru-title"
        title="Kelas dengan pembaruan terbaru"
        action={
          <Link href="/siswa/kelas" className={LINK_CLASS}>
            Lihat semua kelas
          </Link>
        }
      />
      {data.kelasTerbaru.length > 0 ? (
        <div className="mt-3">
          <KelasSiswaList label="Kelas dengan pembaruan terbaru" items={data.kelasTerbaru} />
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-border bg-card px-5 py-4 text-base text-muted">
          Semua kelas Anda sudah diarsipkan guru. Nilai lama tetap bisa dilihat di halaman Kelas.
        </p>
      )}
    </section>
  );
}

export default function BerandaSiswaPage() {
  const user = useCurrentUser();
  const { state, retry, refresh } = useResource<BerandaSiswaResponse>("/api/siswa/beranda", "Beranda belum bisa dimuat");
  useAutoRefresh(refresh, state.status === "ready" && (state.data.kuis.length > 0 || state.data.permintaan.length > 0));
  const firstName = user?.nama.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">
        {firstName ? `Halo, ${firstName}` : "Beranda"}
      </h1>

      {state.status === "loading" && <BerandaSkeleton />}

      {state.status === "error" && (
        <LoadError title="Beranda belum bisa dimuat" message={withoutTrailingPeriod(state.message)} onRetry={retry} />
      )}

      {state.status === "ready" &&
        (state.data.jumlahKelas === 0 ? (
          <>
            <GabungHero onRequested={refresh} />
            <PermintaanSection data={state.data} />
            {!state.data.punyaProfil && <ProfilCard />}
          </>
        ) : (
          <>
            {!state.data.punyaProfil && <ProfilCard />}
            {state.data.kuis.length > 0 && <KuisSection data={state.data} />}
            <KelasTerbaruSection data={state.data} />
            <PermintaanSection data={state.data} />
          </>
        ))}
    </div>
  );
}
