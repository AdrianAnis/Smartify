import Link from "next/link";
import { GabungKelasForm } from "@/components/siswa/GabungKelasForm";

export default async function GabungKelasPage(props: PageProps<"/siswa/gabung/[kode]">) {
  const { kode } = await props.params;

  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">Gabung kelas</h1>
      <p className="mt-2 text-base text-muted">Periksa kodenya, lalu tekan tombol untuk bergabung.</p>
      <div className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-6">
        <GabungKelasForm initialKode={kode} submitLabel="Minta bergabung" />
      </div>
      <Link href="/siswa/kelas" className="focus-ring mt-6 inline-flex min-h-12 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline">
        Kembali ke daftar kelas
      </Link>
    </div>
  );
}
