import type { CSSProperties, ReactNode } from "react";

interface FrameProps {
  label: string;
  children: ReactNode;
  className?: string;
}

function Scaled({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div className="mock-scale">
      <div className="mock" style={{ "--design": width } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

export function LaptopFrame({ label, children, className = "" }: FrameProps) {
  return (
    <div role="img" aria-label={`Contoh tampilan: ${label}`} className={`@container ${className}`}>
      <div aria-hidden="true" className="mock-laptop">
        <div className="overflow-hidden rounded-[1.6cqw] bg-white">
          <Scaled width={1120}>{children}</Scaled>
        </div>
      </div>
    </div>
  );
}

export function PhoneFrame({ label, children, className = "" }: FrameProps) {
  return (
    <div role="img" aria-label={`Contoh tampilan di HP: ${label}`} className={`@container ${className}`}>
      <div aria-hidden="true" className="mock-phone">
        <Scaled width={360}>{children}</Scaled>
      </div>
    </div>
  );
}

interface PanelFrameProps extends FrameProps {
  title: string;
  aside?: ReactNode;
}

export function PanelFrame({ label, title, aside = "Contoh data", children, className = "" }: PanelFrameProps) {
  return (
    <div
      role="img"
      aria-label={`Contoh tampilan: ${label}`}
      className={`mock @container overflow-hidden rounded-[18px] border border-border bg-white shadow-[0_24px_48px_-36px_rgb(11_42_111/0.5)] ${className}`}
    >
      <div aria-hidden="true">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 @sm:px-5">
          <span className="text-sm font-semibold">{title}</span>
          <span className="shrink-0 text-xs text-muted">{aside}</span>
        </div>
        {children}
      </div>
    </div>
  );
}
