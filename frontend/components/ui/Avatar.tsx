"use client";

import { useState } from "react";
import Image from "next/image";
import { getInitials } from "@/lib/format/initials";
import { fotoTampil } from "@/lib/profil/foto";

interface AvatarProps {
  nama: string;
  foto?: string | null;
  className?: string;
  tone?: "solid" | "tint";
}

export function Avatar({ nama, foto, className = "h-10 w-10 text-sm", tone = "solid" }: AvatarProps) {
  const [gagal, setGagal] = useState<string | null>(null);
  const src = fotoTampil(foto);
  const warna = tone === "solid" ? "bg-primary text-primary-foreground" : "bg-primary-tint text-primary-strong";
  return (
    <span aria-hidden="true" className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${warna} ${className}`}>
      {src && gagal !== src ? (
        <Image src={src} alt="" fill sizes="96px" unoptimized referrerPolicy="no-referrer" onError={() => setGagal(src)} className="object-cover" />
      ) : (
        getInitials(nama)
      )}
    </span>
  );
}
