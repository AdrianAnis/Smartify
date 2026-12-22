interface QuizFact {
  label: string;
  value: string;
}

export function QuizFacts({ items }: { items: QuizFact[] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
          <dt className="shrink-0 text-base text-muted">{item.label}</dt>
          <dd className="min-w-0 break-words text-right text-base font-semibold tabular-nums text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
