import type { Metadata } from "next";
import { CtaSection } from "@/components/landing/CtaSection";
import { PageHeader } from "@/components/landing/PageHeader";

export const metadata: Metadata = {
  title: "Cara kerja | Smartify",
  description:
    "Alur lengkap Smartify dari sisi guru dan siswa, mulai dari menyiapkan soal sampai membaca hasil kuis.",
};

const teacherSteps = [
  {
    title: "Siapkan soal",
    text: "Tulis topik atau unggah PDF materi. Atur jumlah soal dan tingkat kesulitan, lalu periksa hasilnya satu per satu.",
  },
  {
    title: "Bagikan kuis",
    text: "Salin tautan atau tampilkan QR code kuis di kelas. Kamu bisa membuka ruang tunggu untuk melihat siapa saja yang sudah masuk.",
  },
  {
    title: "Pantau berjalan",
    text: "Lihat progres setiap siswa secara langsung. Catatan pindah tab atau jendela muncul di layar pantau.",
  },
  {
    title: "Akhiri dan baca hasil",
    text: "Setelah kuis diakhiri, nilai dan rekap tersedia. Pembahasan dan kunci jawaban dibuka untuk siswa.",
  },
];

const studentSteps = [
  {
    title: "Buka tautan",
    text: "Siswa membuka tautan atau memindai QR code dari guru di perangkatnya.",
  },
  {
    title: "Isi nama dan masuk",
    text: "Nama diisi sekali sebelum kuis dimulai. Tidak ada akun yang perlu dibuat.",
  },
  {
    title: "Kerjakan dan kumpulkan",
    text: "Siswa mengerjakan soal sampai selesai, lalu mengirim jawabannya. Pembahasan muncul setelah guru mengakhiri kuis.",
  },
];

const timeline = [
  { time: "Sebelum kelas", activity: "Buat soal dari materi dan periksa setiap soal, termasuk penjelasannya." },
  { time: "Awal kelas", activity: "Bagikan tautan, tunggu siswa masuk, lalu mulai kuis bersama." },
  { time: "Selama kuis", activity: "Pantau progres dan catatan pelanggaran tanpa mengganggu konsentrasi siswa." },
  { time: "Setelah kuis", activity: "Baca rekap, lihat soal yang sering keliru, lalu tentukan pembahasan berikutnya." },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Cara kerja" }]}
        overline="Cara kerja"
        title="Dari bahan ajar sampai pemahaman siswa, langkah demi langkah."
        description="Smartify dipakai dua kali dalam satu kuis: saat guru menyiapkan dan membaca hasil, dan saat siswa mengerjakan di kelas."
      />

      <section className="landing-section landing-container" aria-labelledby="teacher-title">
        <div className="lp-split-heading">
          <span className="landing-overline">Dari sisi guru</span>
          <h2 id="teacher-title" className="lp-section-title">Empat langkah utama</h2>
        </div>
        <ol className="lp-numbered-grid">
          {teacherSteps.map((step, index) => (
            <li key={step.title} data-number={`0${index + 1}`} className="lp-card lp-ghost-number">
              <span className="landing-step-number">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section landing-container" aria-labelledby="student-title">
        <div className="lp-split-heading">
          <span className="landing-overline">Dari sisi siswa</span>
          <h2 id="student-title" className="lp-section-title">Tiga langkah tanpa akun</h2>
        </div>
        <ol className="lp-numbered-grid lp-numbered-grid-three">
          {studentSteps.map((step, index) => (
            <li key={step.title} data-number={`0${index + 1}`} className="lp-card lp-ghost-number">
              <span className="landing-step-number">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section landing-container" aria-labelledby="timeline-title">
        <div className="lp-split-heading">
          <span className="landing-overline">Contoh satu pertemuan</span>
          <h2 id="timeline-title" className="lp-section-title">Bagaimana satu kuis berjalan di kelas</h2>
        </div>
        <ol className="lp-timeline">
          {timeline.map((item) => (
            <li key={item.time}>
              <span className="lp-timeline-time">{item.time}</span>
              <p>{item.activity}</p>
            </li>
          ))}
        </ol>
      </section>

      <CtaSection />
    </>
  );
}
