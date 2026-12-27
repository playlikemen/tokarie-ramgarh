import type { Metadata } from "next";
import { Suspense } from "react";
import { Heart } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductCard } from "@/components/store/product-card";
import { requireUserPage } from "@/server/auth/guards";
import { listWishlistProducts } from "@/server/services/wishlist";

export const metadata: Metadata = {
  title: "My Wishlist",
  description: "Products saved to your Ramgarh की Tokrie wishlist.",
};

async function WishlistContent() {
  const user = await requireUserPage("/wishlist");
  const products = await listWishlistProducts(user.id);

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Wishlist" },
        ]}
      />

      <div className="space-y-2 border-b border-beige-300 pb-6">
        <p className="text-eyebrow text-terracotta-600">Saved Items</p>
        <h1 className="text-h1 text-ink-900">Your Wishlist</h1>
        <p className="text-sm text-ink-600">
          {products.length} {products.length === 1 ? "saved item" : "saved items"}
        </p>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product across Ramgarh की Tokrie to save items for later."
          actionLabel="Explore products"
          actionHref="/shop"
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function WishlistPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-10 w-48 animate-pulse rounded bg-beige-200" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/5] animate-pulse rounded-[var(--radius-md)] bg-beige-200"
              />
            ))}
          </div>
        </div>
      }
    >
      <WishlistContent />
    </Suspense>
  );
}
