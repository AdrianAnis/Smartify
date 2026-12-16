import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { featurePages, findFeaturePage } from "@/components/marketing/content/fitur";
import { screens, type Screen } from "@/components/marketing/content/layar";
import { REGISTER } from "@/components/marketing/content/site";
import { JsonLd } from "@/components/marketing/JsonLd";
import { CheckList, FaqAccordion } from "@/components/marketing/lists";
import { FramedScreen } from "@/components/marketing/Screens";
import { TextColumns } from "@/components/marketing/sections";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

interface FeaturePageProps {
  params: Promise<{ slug: string }>;
}

const featureScreens: Record<string, { main: Screen; control: Screen }> = {
  "buat-soal": { main: screens.questions, control: screens.settings },
  "soal-remedial": { main: screens.remedial, control: screens.analysis },
  "analisis-nilai": { main: screens.analysis, control: screens.scores },
  "penjelasan-siswa": { main: screens.studentReview, control: screens.studentScore },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return featurePages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = findFeaturePage(slug);
  if (!page) return {};
  return pageMetadata({ title: page.name, description: page.metaDescription, path: `/fitur/${slug}`, image: slug });
}

export default async function FeatureDetailPage({ params }: FeaturePageProps) {
  const { slug } = await params;
  const page = findFeaturePage(slug);
  if (!page) notFound();
  const { main, control } = featureScreens[slug];

  return (
    <>
      <JsonLd data={faqJsonLd(page.faqs)} />
      <PageHero
        crumbs={[{ href: "/fitur", label: "Fitur" }, { label: page.name }]}
        title={page.title}
        accent={page.accent}
        description={page.description}
      >
        <ButtonLink href={REGISTER.href}>{REGISTER.label}</ButtonLink>
        {page.pro && <p className="text-base text-slate-700">Tersedia di paket Pro dan Enterprise.</p>}
      </PageHero>

      <div className="site-wrap pt-16 sm:pt-24" data-reveal="">
        <FramedScreen screen={main} className="mx-auto max-w-3xl" />
      </div>

      <section className="site-section site-wrap" aria-labelledby="manfaat">
        <SectionHeading id="manfaat" title={page.benefitsTitle} className="mb-10" />
        <TextColumns items={page.benefits} />
      </section>

      <section className="site-section site-wrap grid items-center gap-10 lg:grid-cols-2 lg:gap-24" aria-labelledby="kendali">
        <div className="min-w-0 lg:order-2" data-reveal="">
          <FramedScreen screen={control} />
        </div>
        <div className="max-w-md">
          <SectionHeading id="kendali" title={page.controlTitle} />
          <CheckList items={page.control} className="mt-7" />
        </div>
      </section>

      <section className="site-section site-wrap" aria-labelledby="tanya">
        <SectionHeading id="tanya" center title="Pertanyaan tentang" accent={page.name.toLowerCase()} className="mb-10" />
        <div className="mx-auto max-w-3xl">
          <FaqAccordion items={page.faqs} />
        </div>
      </section>

      <CtaBand {...page.cta} />
    </>
  );
}
