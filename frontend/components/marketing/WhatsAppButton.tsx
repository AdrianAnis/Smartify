import { whatsappUrl } from "@/lib/contact";
import { WhatsAppMark } from "./icons";

export function WhatsAppButton() {
  return (
    <aside aria-label="Bantuan lewat WhatsApp">
      <a
        href={whatsappUrl("Halo Smartify, saya ingin bertanya.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi Smartify lewat WhatsApp, membuka tab baru"
        className="site-whatsapp"
      >
        <WhatsAppMark width={32} height={32} />
      </a>
    </aside>
  );
}
