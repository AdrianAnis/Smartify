import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Stroke({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ChevronMark(props: IconProps) {
  return (
    <Stroke width={14} height={14} {...props}>
      <path d="M4 7.5l6 6 6-6" />
    </Stroke>
  );
}

export function CheckMark(props: IconProps) {
  return (
    <Stroke width={16} height={16} {...props}>
      <path d="M4 10.5l4 4 8-9" />
    </Stroke>
  );
}

export function DashMark(props: IconProps) {
  return (
    <Stroke width={16} height={16} {...props}>
      <path d="M5 10h10" />
    </Stroke>
  );
}

export function WhatsAppMark(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

const LIGHT = "#bfd6ff";
const BASE = "var(--primary)";

const glyphs = {
  soal: (
    <>
      <rect x="14" y="11" width="20" height="26" rx="3.5" fill="#fff" />
      <circle cx="19.2" cy="18" r="1.9" fill={BASE} />
      <circle cx="19.2" cy="24" r="1.9" fill={BASE} />
      <circle cx="19.2" cy="30" r="1.9" fill={BASE} />
      <path d="M23.5 18h6M23.5 24h6M23.5 30h4" stroke="#8fb5fb" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  remedial: (
    <>
      <path d="M34 24a10 10 0 1 1-3.4-7.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M33.6 10.6v8.2h-8.2z" fill="#fff" />
      <path d="M19.6 24.4l3.2 3.2 5.6-6" fill="none" stroke={LIGHT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  analisis: (
    <>
      <rect x="12.5" y="24" width="6.4" height="11.5" rx="2" fill={LIGHT} />
      <rect x="20.8" y="12.5" width="6.4" height="23" rx="2" fill="#fff" />
      <rect x="29.1" y="19" width="6.4" height="16.5" rx="2" fill={LIGHT} />
    </>
  ),
  penjelasan: (
    <>
      <path d="M11 16a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-9l-6.5 5.2V32H15a4 4 0 0 1-4-4z" fill="#fff" />
      <path d="M17 19h14" stroke={BASE} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M17 25h9" stroke="#8fb5fb" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  hp: (
    <>
      <rect x="15" y="10" width="18" height="28" rx="4" fill="#fff" />
      <path d="M19.8 22.4l3 3 5.4-5.8" fill="none" stroke={BASE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 33.6h4" stroke="#8fb5fb" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  berkas: (
    <>
      <path d="M14 14a3.5 3.5 0 0 1 3.5-3.5H27l7 7V34a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 14 34z" fill="#fff" />
      <path d="M27 10.5v5a2 2 0 0 0 2 2h5z" fill="#8fb5fb" />
      <path d="M24 32v-8.5M20.2 26.8l3.8-3.8 3.8 3.8" fill="none" stroke={BASE} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  qris: (
    <>
      <path d="M12 14a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM25 14a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM12 27a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" fill="#fff" />
      <path d="M15.7 15.7h3.6v3.6h-3.6zM28.7 15.7h3.6v3.6h-3.6zM15.7 28.7h3.6v3.6h-3.6z" fill={BASE} />
      <path d="M25.5 25.5h4v4h-4zM32 25.5h4v4h-4zM28.75 32h4v4h-4z" fill={LIGHT} />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type GlyphName = keyof typeof glyphs;

export function Glyph({ name, ...props }: IconProps & { name: GlyphName }) {
  return (
    <svg viewBox="0 0 48 48" width={48} height={48} aria-hidden="true" {...props}>
      <rect width="48" height="48" rx="14" fill={BASE} />
      {glyphs[name]}
    </svg>
  );
}
