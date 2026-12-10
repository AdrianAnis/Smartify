import { Skeleton } from "@/components/ui/Skeleton";

export function QuizDetailSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Memuat detail kuis
      </span>
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-64 max-w-full" />
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
      <Skeleton className="mt-10 h-12 w-full max-w-md" />
      <Skeleton className="mt-6 h-40 w-full" />
    </div>
  );
}
