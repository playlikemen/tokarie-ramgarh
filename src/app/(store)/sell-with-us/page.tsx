import type { Metadata } from "next";
import { ShieldCheck, Store, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import { SellWithUsForm } from "@/components/store/sell-with-us-form";
import { listAllActiveLocalities } from "@/server/services/localities";

const pageTitle = "Sell With Us";
const pageDescription =
  "Join Ramgarh की Tokrie as a verified local seller, artisan, farmer, or self-help group.";
const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/sell-with-us`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: canonicalUrl,
  },
  ...buildSocialMetadata({
    title: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
  }),
};

export default async function SellWithUsPage() {
  const localities = await listAllActiveLocalities();

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Sell With Us" },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <p className="text-eyebrow text-terracotta-600">
              Partner With Ramgarh की Tokrie
            </p>
            <h1 className="text-h1 text-ink-900">
              Bring Your Ramgarh Craft & Produce Online
            </h1>
            <p className="text-base leading-relaxed text-ink-700">
              We partner with local workshops, food kitchens, farmers, women
              self-help groups, and small businesses across Ramgarh district.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
              <ShieldCheck
                className="mt-0.5 size-5 shrink-0 text-forest-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-sans text-sm font-semibold text-ink-900">
                  Verified Local Trust
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  Every business application is reviewed manually before seller
                  verification and catalog activation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
              <Store
                className="mt-0.5 size-5 shrink-0 text-forest-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-sans text-sm font-semibold text-ink-900">
                  Dedicated Seller Profile
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  Showcase your brand story, Ramgarh locality, and entire
                  product range on your own seller page.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
              <Truck
                className="mt-0.5 size-5 shrink-0 text-forest-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-sans text-sm font-semibold text-ink-900">
                  Honest Order & Dispatch Workflow
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  We coordinate packaging, PIN-code serviceability, and local or
                  regional delivery once your catalogue is verified.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <SellWithUsForm localities={localities} />
        </div>
      </div>
    </div>
  );
}
