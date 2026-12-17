import type { Metadata } from "next";
import { pricingFaqs } from "@/components/marketing/content/faq";
import { CheckMark, DashMark } from "@/components/marketing/icons";
import { JsonLd } from "@/components/marketing/JsonLd";
import { FaqAccordion } from "@/components/marketing/lists";
import { Pricing } from "@/components/marketing/Pricing";
import { CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { formatPlanPrice } from "@/lib/subscription/plan-features";
import { PLAN_BY_CODE, type PlanDefinition } from "@/lib/subscription/plans";

export const metadata: Metadata = pageMetadata({
  title: "Harga paket untuk guru dan sekolah",
  description: `Paket guru mulai ${formatPlanPrice(PLAN_BY_CODE.starter_weekly)} untuk 7 hari. Bayar lewat QRIS, tanpa perpanjangan otomatis. Tersedia paket sekolah.`,
  path: "/harga",
  image: "harga",
});

const columns = [PLAN_BY_CODE.starter_monthly, PLAN_BY_CODE.pro_monthly, PLAN_BY_CODE.enterprise];
const AGREED = "Sesuai kesepakatan";

interface CompareRow {
  label: string;
  value: (plan: PlanDefinition) => string | boolean;
}

const rows: CompareRow[] = [
  {
    label: "Buat soal dalam 30 hari",
    value: (plan) => (plan.generatePerPeriod === null ? AGREED : `${plan.generatePerPeriod} kali`),
  },
  {
    label: "Buat soal dalam 7 hari",
    value: (plan) => {
      if (plan.id === "enterprise") return AGREED;
      return `${PLAN_BY_CODE[`${plan.id}_weekly`].generatePerPeriod} kali`;
    },
  },
  {
    label: "Jumlah soal sekali buat",
    value: (plan) => (plan.maxQuestionsPerGenerate === null ? AGREED : `Sampai ${plan.maxQuestionsPerGenerate}`),
  },
  { label: "Pilihan ganda dan isian singkat", value: () => true },
  { label: "Dua jenis soal dalam satu kuis", value: (plan) => plan.mixedQuestionTypes },
  { label: "Tingkat kesulitan Sulit", value: (plan) => plan.hardDifficulty },
  { label: "Nilai dan analisis per materi", value: () => true },
  { label: "Unduh Excel, CSV, dan Word", value: () => true },
  { label: "Soal remedial", value: (plan) => plan.remedial },
  { label: "Kisi-kisi", value: (plan) => plan.kisiKisi },
];

function CompareValue({ value }: { value: string | boolean }) {
  if (typeof value === "string") return <span className="text-foreground">{value}</span>;
  return (
    <>
      {value ? <CheckMark className="text-primary" width={20} height={20} /> : <DashMark className="text-slate-500" width={20} height={20} />}
      <span className="sr-only">{value ? "Termasuk" : "Tidak termasuk"}</span>
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(pricingFaqs)} />
      <PageHero
        title="Pilih masa pakainya,"
        accent="bayar sekali"
        description="Paket dibutuhkan saat guru ingin membuat soal, dan tidak diperpanjang otomatis."
      />

      <section className="site-wrap pt-14" aria-labelledby="pilih-paket">
        <h2 id="pilih-paket" className="sr-only">
          Pilih paket
        </h2>
        <Pricing />
      </section>

      <section className="site-section site-wrap" aria-labelledby="banding">
        <SectionHeading id="banding" center title="Bandingkan" accent="isi setiap paket" />
        <div
          className="relative mx-auto mt-10 max-w-4xl overflow-x-auto rounded-(--r) border border-border"
          tabIndex={0}
          role="region"
          aria-label="Tabel perbandingan paket"
        >
          <table className="w-full text-left text-sm sm:text-base">
            <thead>
              <tr className="bg-hero">
                <th scope="col" className="py-4 pl-4 pr-2 font-semibold text-foreground sm:px-7">
                  Isi paket
                </th>
                {columns.map((plan) => (
                  <th key={plan.code} scope="col" className="font-display px-2 py-4 font-bold sm:px-5 sm:text-lg">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <th
                    scope="row"
                    className="w-[34%] py-4 pl-4 pr-2 font-medium text-foreground sm:w-[38%] sm:px-7"
                  >
                    {row.label}
                  </th>
                  {columns.map((plan) => (
                    <td key={plan.code} className="px-2 py-4 sm:px-5">
                      <CompareValue value={row.value(plan)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="site-section site-wrap" aria-labelledby="tanya">
        <SectionHeading id="tanya" center title="Pertanyaan" accent="soal pembayaran" className="mb-10" />
        <div className="mx-auto max-w-3xl">
          <FaqAccordion items={pricingFaqs} />
        </div>
      </section>

      <CtaBand
        title="Baru mau mencoba? Paket 7 hari sudah cukup."
        text="Buat akun dulu tanpa biaya, pilih paketnya belakangan."
      />
    </>
  );
}
