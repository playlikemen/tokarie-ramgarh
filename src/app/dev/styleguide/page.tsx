import Image from "next/image";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Logo } from "@/components/shared/logo";
import { Pagination } from "@/components/shared/pagination";
import { Price } from "@/components/shared/price";
import { Rating } from "@/components/shared/rating";
import { SectionHeader } from "@/components/shared/section-header";
import { ProductGridSkeleton, TableSkeleton } from "@/components/shared/skeletons";
import { StatusBadge } from "@/components/shared/status-badge";
import { TokriPattern } from "@/components/shared/tokri-pattern";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StyleguideInteractive } from "./styleguide-interactive";

const COLOR_SWATCHES = [
  { name: "Forest 900", hex: "#0B2A1E", bg: "bg-forest-900 text-cream-50" },
  { name: "Forest 800", hex: "#103727", bg: "bg-forest-800 text-cream-50" },
  { name: "Forest 700", hex: "#174C37", bg: "bg-forest-700 text-cream-50" },
  { name: "Forest 500", hex: "#3F7A5F", bg: "bg-forest-500 text-cream-50" },
  { name: "Forest 100", hex: "#E3EEE7", bg: "bg-forest-100 text-forest-900" },
  { name: "Cream 50", hex: "#FDFBF6", bg: "bg-cream-50 text-ink-900 border" },
  { name: "Cream 100", hex: "#FAF7EF", bg: "bg-cream-100 text-ink-900 border" },
  { name: "Beige 200", hex: "#EFE8D9", bg: "bg-beige-200 text-ink-900" },
  { name: "Beige 300", hex: "#E2D8C3", bg: "bg-beige-300 text-ink-900" },
  { name: "Terracotta 600", hex: "#B85C2E", bg: "bg-terracotta-600 text-cream-50" },
  { name: "Terracotta 500", hex: "#D97745", bg: "bg-terracotta-500 text-ink-900" },
  { name: "Terracotta 100", hex: "#F8E3D6", bg: "bg-terracotta-100 text-ink-900" },
  { name: "Ink 900", hex: "#252923", bg: "bg-ink-900 text-cream-50" },
  { name: "Ink 600", hex: "#5C6057", bg: "bg-ink-600 text-cream-50" },
  { name: "Ink 500", hex: "#777A70", bg: "bg-ink-500 text-cream-50" },
];

const PLACEHOLDERS = [
  { src: "/images/placeholders/basket-weave.svg", label: "Basket Weave" },
  { src: "/images/placeholders/sal-leaf.svg", label: "Sal Leaf" },
  { src: "/images/placeholders/spice-jar.svg", label: "Spice Jar" },
  { src: "/images/placeholders/grain-harvest.svg", label: "Grain Harvest" },
  { src: "/images/placeholders/brass-craft.svg", label: "Brass & Clay Craft" },
  { src: "/images/placeholders/handloom-cloth.svg", label: "Handloom Cloth" },
  { src: "/images/placeholders/gift-hamper.svg", label: "Gift Hamper" },
];

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-cream-100 pb-20">
      <header className="border-b border-beige-300 bg-cream-50">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Logo showTagline />
          <Badge variant="demo">Dev Styleguide</Badge>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[1280px] space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Dev", href: "/dev/styleguide" },
            { label: "Design System Styleguide" },
          ]}
        />

        <section className="space-y-4">
          <p className="text-eyebrow text-terracotta-600">Design System</p>
          <h1 className="text-display">Discover the Taste and Treasures of Ramgarh.</h1>
          <p className="max-w-2xl text-lg text-ink-600">
            Warm, editorial, grounded in Ramgarh&apos;s craft and produce. Young Serif
            display headings paired with Mukta UI copy (Latin + Devanagari:
            रामगढ़ का अपना लोकल बाज़ार).
          </p>
        </section>

        <TokriPattern />

        {/* Tokens */}
        <section className="space-y-4">
          <SectionHeader
            eyebrow="Tokens"
            title="Colour Palette"
            subtitle="WCAG AA checked tokens for text and surfaces."
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {COLOR_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-cream-50"
              >
                <div className={`flex h-20 items-end p-2.5 text-xs font-semibold ${swatch.bg}`}>
                  {swatch.hex}
                </div>
                <div className="px-3 py-2 text-xs font-medium text-ink-900">
                  {swatch.name}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography & Buttons */}
        <section className="space-y-6">
          <SectionHeader eyebrow="Actions" title="Buttons & Typography" />
          <div className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Action</Button>
              <Button variant="accent">Accent CTA</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="primary" loading>
                Saving
              </Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>
            <Separator />
            <div className="space-y-2">
              <h1 className="text-h1">Heading H1 — Young Serif</h1>
              <h2 className="text-h2">Heading H2 — Section Title</h2>
              <h3 className="text-h3">Heading H3 — Card Group</h3>
              <p className="text-base text-ink-900">
                Body 16px Mukta — Clean, legible copy for product stories and checkout.
              </p>
              <p className="text-sm text-ink-600">
                Small 14px Ink 600 — Secondary details and shipping notes.
              </p>
            </div>
          </div>
        </section>

        {/* Badges, Price, Rating */}
        <section className="space-y-4">
          <SectionHeader eyebrow="Commerce" title="Prices, Ratings & Badges" />
          <div className="grid gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 md:grid-cols-3">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink-600 uppercase">Prices</p>
              <Price pricePaise={24900} mrpPaise={32000} size="lg" />
              <Price pricePaise={14900} mrpPaise={19900} size="md" />
              <Price pricePaise={8500} size="sm" />
            </div>
            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink-600 uppercase">Ratings &amp; Tags</p>
              <Rating average={4.7} count={28} />
              <Rating average={0} count={0} showEmptyLabel />
              <div className="flex flex-wrap gap-2">
                <Badge>New</Badge>
                <Badge variant="accent">Bestseller</Badge>
                <Badge variant="warning">Limited Stock</Badge>
                <Badge variant="verified">Verified Seller</Badge>
                <Badge variant="demo">Demo</Badge>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-xs font-semibold text-ink-600 uppercase">Order &amp; Payment Status</p>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status="placed" />
                <StatusBadge status="confirmed" />
                <StatusBadge status="packed" />
                <StatusBadge status="shipped" />
                <StatusBadge status="out_for_delivery" />
                <StatusBadge status="delivered" />
                <StatusBadge status="cancelled" />
                <StatusBadge status="paid" />
                <StatusBadge status="refunded" />
              </div>
            </div>
          </div>
        </section>

        {/* Table + Pagination */}
        <section className="space-y-4">
          <SectionHeader eyebrow="Admin" title="Data Table & Pagination" />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">TR-261206-1042</TableCell>
                <TableCell><StatusBadge status="packed" /></TableCell>
                <TableCell><StatusBadge status="pending" /></TableCell>
                <TableCell className="text-right font-semibold">₹649</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">TR-261206-1041</TableCell>
                <TableCell><StatusBadge status="delivered" /></TableCell>
                <TableCell><StatusBadge status="paid" /></TableCell>
                <TableCell className="text-right font-semibold">₹1,240</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Pagination
            currentPage={2}
            totalPages={6}
            buildHref={(p) => `/dev/styleguide?page=${p}`}
          />
        </section>

        <StyleguideInteractive />

        {/* Placeholder SVG Art */}
        <section className="space-y-4">
          <SectionHeader
            eyebrow="Imagery"
            title="On-brand Placeholder Art"
            subtitle="Flat beige & forest SVG illustrations clearly marked as Sample image."
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {PLACEHOLDERS.map((item) => (
              <div
                key={item.src}
                className="overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-cream-50"
              >
                <div className="relative aspect-[4/5] w-full bg-beige-200">
                  <Image
                    src={item.src}
                    alt={`${item.label} sample illustration`}
                    fill
                    sizes="(max-width: 640px) 50vw, 180px"
                    className="object-cover"
                  />
                </div>
                <p className="px-2.5 py-2 text-xs font-medium text-ink-900">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
          <div className="relative aspect-[15/8] w-full overflow-hidden rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200">
            <Image
              src="/images/placeholders/hero-bazaar.svg"
              alt="Ramgarh की Tokrie hero sample illustration"
              fill
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
          </div>
        </section>

        {/* Skeletons */}
        <section className="space-y-4">
          <SectionHeader eyebrow="Loading" title="Skeleton States" />
          <ProductGridSkeleton count={4} />
          <TableSkeleton rows={3} cols={4} />
        </section>
      </main>
    </div>
  );
}
