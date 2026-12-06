import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/shared/skeletons";

export default function StoreHomeLoading() {
  return (
    <div className="mx-auto max-w-[1280px] space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-6 w-4/5" />
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-12 w-40" />
            <Skeleton className="h-12 w-44" />
          </div>
        </div>
        <Skeleton className="aspect-[15/8] w-full rounded-[var(--radius-lg)] lg:col-span-6" />
      </div>
      <ProductGridSkeleton count={4} />
      <ProductGridSkeleton count={4} />
    </div>
  );
}
