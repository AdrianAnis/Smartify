import { BookOpen, Clock, Users } from "lucide-react";

interface QuizFactsProps {
  totalSoal: number;
  durasiMenit: number;
  jumlahPeserta?: number;
}

export function QuizFacts({ totalSoal, durasiMenit, jumlahPeserta }: QuizFactsProps) {
  const facts = [
    { icon: BookOpen, label: "Soal", value: totalSoal },
    { icon: Clock, label: "Menit", value: durasiMenit },
    ...(jumlahPeserta === undefined ? [] : [{ icon: Users, label: "Peserta", value: jumlahPeserta }]),
  ];

  return (
    <dl className="flex gap-3">
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-1 flex-col items-center rounded-md bg-primary-tint px-2 py-3">
          <fact.icon className="h-4 w-4 text-primary" aria-hidden="true" />
          <dt className="order-last text-sm text-muted">{fact.label}</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
