interface WizardProgressProps {
  steps: string[];
  current: number;
}

export function WizardProgress({ steps, current }: WizardProgressProps) {
  return (
    <div>
      <p className="text-base font-semibold text-primary-strong" aria-live="polite">
        Langkah {current + 1} dari {steps.length}: {steps[current]}
      </p>
      <ol className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((label, index) => {
          const state = index < current ? "Selesai" : index === current ? "Sedang diisi" : "Belum";
          return (
            <li key={label} aria-current={index === current ? "step" : undefined}>
              <span
                aria-hidden="true"
                className={`block h-1.5 rounded-sm ${index <= current ? "bg-primary" : "bg-primary-tint"}`}
              />
              <span
                className={`mt-2 hidden text-base sm:block ${
                  index === current ? "font-semibold text-foreground" : "text-muted"
                }`}
              >
                {label}
              </span>
              <span className="sr-only">
                Langkah {index + 1}, {label}: {state}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
