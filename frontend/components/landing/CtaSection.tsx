import Link from "next/link";

export function CtaSection() {
  return (
    <section className="landing-cta" aria-labelledby="cta-title">
      <div className="landing-container landing-cta-inner">
        <span className="landing-overline">Untuk pertemuan berikutnya</span>
        <h2 id="cta-title">
          Bawa rasa ingin tahu.
          <br />
          <span>Kuisnya, kita siapkan.</span>
        </h2>
        <p>Satu topik hari ini bisa jadi awal pemahaman baru di kelasmu.</p>
        <Link href="/auth/register" className="landing-button">
          Buat kuis pertamamu
        </Link>
      </div>
    </section>
  );
}
