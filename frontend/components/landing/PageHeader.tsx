import Link from "next/link";
import type { ReactNode } from "react";

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  crumbs: Crumb[];
  overline: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export function PageHeader({ crumbs, overline, title, description, children }: PageHeaderProps) {
  return (
    <header className="lp-page-header">
      <div className="landing-container lp-page-header-inner">
        <nav aria-label="Lokasi halaman">
          <ol className="lp-crumbs">
            {crumbs.map((crumb) => (
              <li key={crumb.label}>
                {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <span className="landing-overline">{overline}</span>
        <h1>{title}</h1>
        <p>{description}</p>
        {children && <div className="lp-header-actions">{children}</div>}
      </div>
    </header>
  );
}
