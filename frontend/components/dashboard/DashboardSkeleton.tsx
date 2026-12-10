import { Skeleton } from "@/components/ui/Skeleton";

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex flex-col gap-3 border-b border-border px-5 py-4 last:border-b-0 md:flex-row md:items-center md:gap-6">
          <Skeleton className="h-5 w-3/4 md:w-1/2" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-5 w-20 md:ml-auto" />
        </div>
      ))}
    </div>
  );
}

export function QuizListSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Memuat daftar kuis
      </span>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-3 h-5 w-80 max-w-full" />
      <Skeleton className="mt-8 h-12 w-full max-w-sm" />
      <div className="mt-6">
        <RowsSkeleton rows={5} />
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Memuat beranda
      </span>
      <Skeleton className="h-9 w-64 max-w-full" />
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
      <div className="mt-8">
        <RowsSkeleton rows={3} />
      </div>
    </div>
  );
}
