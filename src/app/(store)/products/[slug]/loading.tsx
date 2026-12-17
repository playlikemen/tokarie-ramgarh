import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/shared/skeletons";

export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Skeleton className="h-4 w-56" />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-3 lg:col-span-6">
          <Skeleton className="mx-auto aspect-[4/5] w-full max-w-[520px] rounded-[24px]" />
          <div className="flex justify-center gap-2.5">
            <Skeleton className="size-16 rounded-[14px]" />
            <Skeleton className="size-16 rounded-[14px]" />
            <Skeleton className="size-16 rounded-[14px]" />
          </div>
        </div>
        <div className="space-y-5 lg:col-span-6">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-16 w-full rounded-[18px]" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-28 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Skeleton className="h-12 w-full rounded-full" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
      <ProductGridSkeleton count={4} />
    </div>
  );
}
