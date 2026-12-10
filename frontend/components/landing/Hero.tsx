import Link from "next/link";
import { HeroMockup } from "./mockups";
import { QuizDemo } from "./QuizDemo";

const facts = [
  "Siswa bergabung tanpa akun",
  "Materi dari PDF sampai 10 MB",
  "Nilai dan analisis terbaca otomatis",
];

export function Hero() {
  return (
    <>
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="landing-container">
          <div className="landing-hero-copy">
            <span className="landing-overline">Platform kuis untuk guru</span>
            <h1 id="hero-title">
              Soal tersusun otomatis.
              <br />
              <span>Kelas berjalan lebih cerdas.</span>
            </h1>
            <p className="landing-hero-description">
              Smartify membantu guru membuat kuis dari topik atau materi dalam hitungan detik, menjalankannya langsung di kelas, lalu membaca hasil belajar siswa tanpa repot menghitung manual.
            </p>
            <div className="landing-hero-actions">
              <Link href="/auth/register" className="landing-button">
                Buat kuis pertamamu
              </Link>
              <a href="#demo" className="landing-button landing-button-outline">
                Coba contohnya
              </a>
            </div>
            <ul className="landing-facts">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
          <HeroMockup />
        </div>
      </section>
      <QuizDemo />
    </>
  );
}
