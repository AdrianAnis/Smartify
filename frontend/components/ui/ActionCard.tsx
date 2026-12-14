import Link from "next/link";
import type { IconComponent } from "@/components/icons/SmartifyIcons";

interface ActionCardProps {
  title: string;
  description: string;
  actionLabel: string;
  icon: IconComponent;
  href: string;
  download?: boolean;
  primary?: boolean;
}

export function ActionCard({
  title,
  description,
  actionLabel,
  icon: Icon,
  href,
  download = false,
  primary = false,
}: ActionCardProps) {
  const buttonClass = `${primary ? "btn-primary" : "btn-outline"} w-full`;

  return (
    <article
      className={`flex flex-col rounded-md border bg-card p-5 sm:p-6 ${
        primary ? "border-primary shadow-[0_16px_40px_-24px_rgba(10,133,238,.45)]" : "border-border"
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-tint text-primary-strong"
        >
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-snug text-foreground">{title}</h3>
          <p className="mt-1 text-base leading-6 text-muted">{description}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-1 items-end">
        {download ? (
          <a href={href} download className={buttonClass}>
            {actionLabel}
          </a>
        ) : (
          <Link href={href} className={buttonClass}>
            {actionLabel}
          </Link>
        )}
      </div>
    </article>
  );
}
