import { faqs } from "./content";

export function Faq() {
  return (
    <section
      id="faq"
      className="landing-section landing-container"
      aria-labelledby="faq-title"
    >
      <div className="landing-pricing-heading">
        <h2 id="faq-title">
          Pertanyaan yang <span>sering ditanyakan</span>
        </h2>
        <p>Belum menemukan jawabannya? Daftar akun guru dan coba langsung alurnya.</p>
      </div>
      <div className="landing-faq-list">
        {faqs.map((item) => (
          <details key={item.question}>
            <summary>
              <span>{item.question}</span>
              <span className="lp-chevron" aria-hidden="true" />
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
