import { PageHero } from "./ui";

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  items?: string[];
  needsReview?: string;
}

interface LegalPageProps {
  name: string;
  title: string;
  description: string;
  sections: LegalSection[];
}

export function LegalPage({ name, title, description, sections }: LegalPageProps) {
  return (
    <>
      <PageHero crumbs={[{ href: "/", label: "Beranda" }, { label: name }]} title={title} description={description} />
      <div className="site-wrap pb-24 pt-12">
        <div className="max-w-3xl">
          <p className="rounded-[20px] border border-border bg-soft px-6 py-5 text-base">
            Dokumen ini masih kerangka awal. Bagian bertanda <strong className="text-foreground">perlu ditinjau</strong>{" "}
            menunggu pemeriksaan ahli hukum dan bisa berubah.
          </p>
          {sections.map((section, index) => (
            <section key={section.title} className="mt-11">
              <h2 className="text-2xl">
                {index + 1}. {section.title}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-3">
                  {paragraph}
                </p>
              ))}
              {section.items && (
                <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-primary">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.needsReview && (
                <p className="mt-4 rounded-2xl bg-warning-subtle px-5 py-4 text-base text-slate-800">
                  <strong>Perlu ditinjau.</strong> {section.needsReview}
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
