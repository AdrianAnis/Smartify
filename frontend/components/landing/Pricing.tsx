import Link from "next/link";
import { PLANS, type PlanDefinition } from "@/lib/subscription/plans";
import { describePlanFeatures, formatPlanPrice } from "@/lib/subscription/plan-features";

function PlanCard({ plan, highlighted = false }: { plan: PlanDefinition; highlighted?: boolean }) {
  return (
    <article className={`landing-plan-card${highlighted ? " landing-plan-card-premium" : ""}`}>
      {highlighted && <span className="landing-overline">Paling dipilih</span>}
      <h3>{plan.name}</h3>
      <p className="landing-plan-price">
        <span>{formatPlanPrice(plan)}</span>
        {plan.priceIdr !== null && <span className="landing-plan-period">/ 30 hari</span>}
      </p>
      <ul>
        {describePlanFeatures(plan).map((feature) => (
          <li key={feature.label} className={feature.included ? "" : "is-unavailable"}>
            <span className={feature.included ? "lp-tick" : "lp-cross"} aria-hidden="true" />
            <span>
              {!feature.included && <span className="sr-only">Tidak termasuk:</span>}
              {feature.label}
            </span>
          </li>
        ))}
      </ul>
      {plan.checkout ? (
        <Link
          href="/auth/register"
          className={`landing-button${highlighted ? "" : " landing-button-outline"}`}
        >
          Daftar dan pilih {plan.name}
        </Link>
      ) : (
        <p className="landing-plan-note">Hubungi tim Smartify untuk penawaran sekolah.</p>
      )}
    </article>
  );
}

export function Pricing() {
  return (
    <section id="paket" className="landing-section" aria-labelledby="pricing-title">
      <div className="landing-container">
        <div className="landing-pricing-heading">
          <span className="landing-overline">Paket</span>
          <h2 id="pricing-title">
            Pilih paket yang <span>sesuai kebutuhanmu</span>
          </h2>
          <p>
            Starter dan Pro tersedia bulanan (30 hari) atau mingguan (7 hari), berlaku sejak pembayaran berhasil. Pilih Starter untuk kebutuhan dasar, atau Pro untuk remedial dan kisi-kisi.
          </p>
        </div>
        <div className="landing-pricing-cards">
          <PlanCard plan={PLANS.starter} />
          <PlanCard plan={PLANS.pro} highlighted />
          <PlanCard plan={PLANS.enterprise} />
        </div>
      </div>
    </section>
  );
}
