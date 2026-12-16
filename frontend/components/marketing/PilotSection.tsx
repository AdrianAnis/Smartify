import { CheckList } from "./lists";
import { Testimonials } from "./sections";
import { SectionHeading } from "./ui";
import { WhatsAppForm } from "./WhatsAppForm";

export function PilotSection() {
  return (
    <section className="mt-20 bg-soft py-20 sm:mt-28 sm:py-28" aria-labelledby="pilot">
      <div className="site-wrap">
        <Testimonials />
        <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              id="pilot"
              title="Jadi guru pilot kami"
              description="Smartify masih baru. Kami mencari guru yang mau mencobanya di kelas sungguhan dan bercerita apa adanya."
            />
            <CheckList
              className="mt-7"
              items={[
                "Pakai untuk satu ulangan di kelasmu.",
                "Ceritakan bagian yang membantu dan yang menyulitkan.",
                "Masukanmu dibaca langsung oleh tim pembuat Smartify.",
              ]}
            />
          </div>
          <WhatsAppForm
            id="pilot"
            intro="Halo Smartify, saya tertarik menjadi guru pilot."
            submitLabel="Kirim minat lewat WhatsApp"
            fields={[
              { name: "nama", label: "Nama", autoComplete: "name" },
              { name: "sekolah", label: "Sekolah", autoComplete: "organization" },
              { name: "mapel", label: "Mata pelajaran dan kelas", placeholder: "Contoh: IPA kelas 7" },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
