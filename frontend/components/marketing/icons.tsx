import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Stroke({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowMark(props: IconProps) {
  return (
    <Stroke width={16} height={16} {...props}>
      <path d="M3 10h13M11 5l5 5-5 5" />
    </Stroke>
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

export type FeatureGlyphName = "soal" | "remedial" | "analisis" | "penjelasan";

export function FeatureGlyph({ name, ...props }: IconProps & { name: FeatureGlyphName }) {
  return (
    <svg viewBox="0 0 44 44" width={44} height={44} aria-hidden="true" {...props}>
      <rect width="44" height="44" rx="12" fill="var(--primary-tint)" />
      {name === "soal" && (
        <>
          <rect x="11" y="9" width="22" height="26" rx="3" fill="#ffffff" stroke="var(--primary-deep)" strokeWidth="1.6" />
          <path d="M15 14.5h14" stroke="var(--primary-deep)" strokeWidth="2" />
          <circle cx="16.5" cy="20.5" r="1.8" fill="var(--primary-light)" />
          <circle cx="16.5" cy="25.5" r="1.8" fill="var(--primary)" />
          <circle cx="16.5" cy="30.5" r="1.8" fill="var(--primary-light)" />
          <path d="M20.5 20.5h8M20.5 30.5h6" stroke="var(--primary-light)" strokeWidth="2" />
          <path d="M20.5 25.5h9" stroke="var(--primary)" strokeWidth="2" />
        </>
      )}
      {name === "remedial" && (
        <>
          <path d="M10 18h24" stroke="var(--primary-deep)" strokeWidth="1.6" strokeDasharray="2.5 2.5" />
          <rect x="12" y="24" width="6" height="11" rx="1.5" fill="var(--primary-light)" />
          <rect x="26" y="12" width="6" height="23" rx="1.5" fill="var(--primary)" />
          <path d="M20 30l3.5-5" stroke="var(--primary-deep)" strokeWidth="1.8" />
        </>
      )}
      {name === "analisis" && (
        <>
          <path d="M10 35h24" stroke="var(--primary-deep)" strokeWidth="1.6" />
          <rect x="11.5" y="14" width="5" height="18" rx="1.5" fill="var(--primary-light)" />
          <rect x="19.5" y="22" width="5" height="10" rx="1.5" fill="var(--primary)" />
          <rect x="27.5" y="10" width="5" height="22" rx="1.5" fill="var(--primary-light)" />
        </>
      )}
      {name === "penjelasan" && (
        <>
          <path d="M9 12.5A3.5 3.5 0 0 1 12.5 9h19a3.5 3.5 0 0 1 3.5 3.5v13a3.5 3.5 0 0 1-3.5 3.5H21l-6 6v-6h-2.5A3.5 3.5 0 0 1 9 25.5z" fill="#ffffff" stroke="var(--primary-deep)" strokeWidth="1.6" />
          <path d="M14 15h16" stroke="var(--primary-light)" strokeWidth="2" />
          <path d="M14 19.5h11" stroke="var(--primary)" strokeWidth="2" />
          <path d="M14 24h14" stroke="var(--primary-light)" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
