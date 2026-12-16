import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { featurePages, findFeaturePage } from "@/components/marketing/content/fitur";
import { REGISTER } from "@/components/marketing/content/site";
import { JsonLd } from "@/components/marketing/JsonLd";
import { CheckList, FaqAccordion } from "@/components/marketing/lists";
import { StepFlow } from "@/components/marketing/sections";
import { ButtonLink, CtaBand, NumberedCard, PageHero, SectionHeading } from "@/components/marketing/ui";
import { ExplanationPhone, ScorePhone } from "@/components/mockups/registry";
import { AnalysisPanel, QuestionsPanel, RemedialPanel, ScoresPanel, UploadPanel } from "@/components/mockups/teacher";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

interface FeaturePageProps {
  params: Promise<{ slug: string }>;
}

const visuals: Record<string, { hero: ReactNode; control: ReactNode }> = {
  "buat-soal": { hero: <QuestionsPanel />, control: <UploadPanel /> },
  "soal-remedial": { hero: <RemedialPanel />, control: <AnalysisPanel /> },
  "analisis-nilai": { hero: <AnalysisPanel />, control: <ScoresPanel /> },
  "penjelasan-siswa": {
    hero: (
      <div className="grid grid-cols-2 items-start gap-4 sm:gap-6">
        <ScorePhone className="mx-auto w-full max-w-64" />
        <ExplanationPhone className="mx-auto mt-10 w-full max-w-64" />
      </div>
    ),
    control: <QuestionsPanel />,
  },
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
  const visual = visuals[slug];

  return (
    <>
      <JsonLd data={faqJsonLd(page.faqs)} />
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { href: "/fitur", label: "Fitur" }, { label: page.name }]}
        title={page.title}
        accent={page.accent}
        description={page.description}
        visual={visual.hero}
      >
        <ButtonLink href={REGISTER.href} arrow>
          {REGISTER.label}
        </ButtonLink>
        <ButtonLink href="/contoh" variant="ghost">
          Coba contoh soal
        </ButtonLink>
        {page.pro && (
          <p className="w-full text-base text-slate-700">Tersedia di paket Pro dan Enterprise.</p>
        )}
      </PageHero>

      <section className="site-section site-wrap" aria-labelledby="manfaat">
        <SectionHeading id="manfaat" title={page.benefitsTitle} />
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {page.benefits.map((benefit, index) => (
            <NumberedCard key={benefit.title} number={index + 1} {...benefit} dark={index === 0} />
          ))}
        </ol>
      </section>

      <section className="site-section site-wrap" aria-labelledby="alur">
        <SectionHeading id="alur" title={page.stepsTitle} className="mb-10" />
        <StepFlow steps={page.steps} />
      </section>

      <section className="mt-20 bg-hero py-20 sm:mt-28 sm:py-28" aria-labelledby="kendali">
        <div className="site-wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading id="kendali" label="Guru tetap memegang kendali" title={page.controlTitle} />
            <CheckList items={page.control} className="mt-7" />
          </div>
          <div className="min-w-0" data-reveal="">
            {visual.control}
          </div>
        </div>
      </section>

      <section className="site-section site-wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16" aria-labelledby="tanya">
        <SectionHeading id="tanya" title="Pertanyaan tentang" accent={page.name.toLowerCase()} />
        <FaqAccordion items={page.faqs} />
      </section>

      <CtaBand {...page.cta} />
    </>
  );
}
