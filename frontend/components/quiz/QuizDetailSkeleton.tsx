import { Skeleton } from "@/components/ui/Skeleton";

export function QuizDetailSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Memuat detail kuis
      </span>
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-64 max-w-full" />
      <Skeleton className="mt-6 h-40 w-full" />
      <Skeleton className="mt-10 h-12 w-full max-w-md" />
      <Skeleton className="mt-6 h-40 w-full" />
    </div>
  );
}
