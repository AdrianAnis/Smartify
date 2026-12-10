import Link from "next/link";
import { WizardProgress } from "@/components/ui/WizardProgress";

interface FeatureHeaderProps {
  title: string;
  description?: string;
  steps: string[];
  current: number;
  quizTitle?: string;
  changeHref?: string;
}

export function FeatureHeader({ title, description, steps, current, quizTitle, changeHref }: FeatureHeaderProps) {
  return (
    <header>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-base text-muted">{description}</p>}
      {quizTitle && (
        <div className="mt-4 flex flex-col gap-2 rounded-md border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-base text-muted">
            Kuis: <span className="font-semibold text-foreground">{quizTitle}</span>
          </p>
          {changeHref && (
            <Link
              href={changeHref}
              className="focus-ring inline-flex min-h-12 shrink-0 items-center rounded-md text-base font-semibold text-primary-strong underline-offset-4 hover:underline"
            >
              Ganti kuis
            </Link>
          )}
        </div>
      )}
      <div className="mt-6">
        <WizardProgress steps={steps} current={current} />
      </div>
    </header>
  );
}
