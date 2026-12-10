import Link from "next/link";
import { features } from "./content";
import { FeatureMockup } from "./mockups";

export function Features() {
  return (
    <section id="fitur" className="landing-section" aria-labelledby="features-title">
      <div className="landing-container">
        <div className="landing-section-heading">
          <span className="landing-overline">Kenapa Smartify</span>
          <h2 id="features-title">
            Persiapannya ringkas.
            <br />
            <span>Mengajarnya tetap milikmu.</span>
          </h2>
          <p>Teknologi membantu menyusun dan merangkum. Kamu tetap menentukan apa yang terbaik untuk kelasmu.</p>
        </div>

        <div className="landing-feature-grid">
          {features.map((feature) => (
            <article
              key={feature.slug}
              data-number={feature.number}
              className={`landing-feature lp-ghost-number${feature.visual === "classroom" ? " landing-feature-class" : ""}`}
            >
              <div className="landing-feature-copy">
                <span className="landing-feature-number">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <ul className="lp-points">
                  {feature.points.map((point) => (
                    <li key={point}>
                      <span className="lp-tick" aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link href={`/fitur/${feature.slug}`} className="landing-text-link lp-feature-link">
                  Lihat detail fitur
                </Link>
              </div>
              <FeatureMockup kind={feature.visual} />
            </article>
          ))}
        </div>

        <div className="landing-feature-summary">
          <Link href="/fitur" className="landing-text-link">
            Lihat semua fitur
          </Link>
        </div>
      </div>
    </section>
  );
}
