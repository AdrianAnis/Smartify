import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaSection } from "@/components/landing/CtaSection";
import { features, findFeature } from "@/components/landing/content";
import { PageHeader } from "@/components/landing/PageHeader";
import { FeatureMockup } from "@/components/landing/mockups";

interface FeaturePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return features.map((feature) => ({ slug: feature.slug }));
}

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { slug } = await params;
  const feature = findFeature(slug);
  if (!feature) return {};
  return {
    title: `${feature.title} | Smartify`,
    description: feature.text,
  };
}

export default async function FeatureDetailPage({ params }: FeaturePageProps) {
  const { slug } = await params;
  const feature = findFeature(slug);
  if (!feature) notFound();

  const otherFeatures = features.filter((item) => item.slug !== feature.slug);

  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/", label: "Beranda" },
          { href: "/fitur", label: "Fitur" },
          { label: feature.title },
        ]}
        overline={`Fitur ${feature.number}`}
        title={feature.title}
        description={feature.text}
      >
        <Link href="/auth/register" className="landing-button">
          Coba sekarang
        </Link>
        <Link href="/paket" className="landing-button landing-button-outline">
          Lihat paket
        </Link>
      </PageHeader>

      <section className="landing-section landing-container" aria-labelledby="steps-title">
        <div className="lp-detail-grid">
          <div>
            <span className="landing-overline">Cara kerjanya</span>
            <h2 id="steps-title" className="lp-section-title">Langkah demi langkah</h2>
            <ol className="lp-steps">
              {feature.steps.map((step, index) => (
                <li key={step}>
                  <span className="lp-step-index">{index + 1}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="lp-detail-visual">
            <FeatureMockup kind={feature.visual} />
          </div>
        </div>
      </section>

      <section className="landing-section landing-container" aria-labelledby="benefit-title">
        <div className="landing-section-heading">
          <span className="landing-overline">Yang kamu dapat</span>
          <h2 id="benefit-title">
            Lebih sedikit urusan teknis,
            <br />
            <span>lebih banyak waktu mengajar.</span>
          </h2>
        </div>
        <ul className="lp-card-grid">
          {feature.details.map((detail) => (
            <li key={detail.heading} className="lp-card">
              <h3>{detail.heading}</h3>
              <p>{detail.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="landing-section landing-container" aria-labelledby="other-title">
        <h2 id="other-title" className="lp-section-title">Fitur lainnya</h2>
        <ul className="lp-card-grid">
          {otherFeatures.map((item) => (
            <li key={item.slug} className="lp-card lp-card-link">
              <span className="lp-card-tag">Fitur {item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link href={`/fitur/${item.slug}`} className="landing-text-link">
                Lihat detail
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CtaSection />
    </>
  );
}
