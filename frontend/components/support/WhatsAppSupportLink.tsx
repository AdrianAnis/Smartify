import type { ReactNode } from "react";
import { whatsappUrl } from "@/lib/contact";

interface WhatsAppSupportLinkProps {
  message: string;
  children: ReactNode;
  className?: string;
}

export function WhatsAppSupportLink({ message, children, className = "btn-outline" }: WhatsAppSupportLinkProps) {
  return (
    <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (buka WhatsApp di tab baru)</span>
    </a>
  );
}
