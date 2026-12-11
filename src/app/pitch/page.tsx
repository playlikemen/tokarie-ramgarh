import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe,
  HandHeart,
  IndianRupee,
  Megaphone,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Users,
  Video,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PrintPitchButton } from "./pitch-actions";

export const metadata: Metadata = {
  title: "DC Ramgarh Presentation · Ramgarh की Tokrie",
  description:
    "Executive presentation for the Deputy Commissioner, Ramgarh: vision, problem-solution flow, and end-to-end digital & marketing execution for Ramgarh की Tokrie.",
  robots: { index: false, follow: false, nocache: true },
};

const SHOW_PRICING = false;

const STAKEHOLDERS = [
  {
    icon: HandHeart,
    title: "SHGs & Women Collectives",
    body: "JSLPS self-help groups, Didi collectives, and rural producers get verified storefronts for pickles, papads, millets, honey, and crafts.",
  },
  {
    icon: Store,
    title: "Artisans, Weavers & Farmers",
    body: "Terracotta potters, bamboo weavers, brass & dokra artisans, and FPOs reach buyers across Ramgarh and India without middlemen.",
  },
  {
    icon: ShoppingBag,
    title: "Citizens & Gifting Buyers",
    body: "Shop authentic Ramgarh products with PIN-code delivery checks, Cash on Delivery, online UPI/cards, or trusted marketplace links.",
  },
  {
    icon: BarChart3,
    title: "District Administration",
    body: "Full visibility over verified producers, order volumes, delivery zones, and measurable local livelihood impact in one admin console.",
  },
] as const;

const PROBLEM_SOLUTIONS = [
  {
    problem: "Invisible beyond local haats & melas",
    impact: "Sales drop sharply once exhibitions end; out-of-district buyers cannot discover Ramgarh makers.",
    solution: "24×7 District Digital Storefront + SEO",
    detail:
      "Every verified maker gets a permanent storefront on tokrie.in with search, category filters, and block/locality tags.",
  },
  {
    problem: "Middlemen erode producer profits",
    impact: "Artisans and farmers receive only a small fraction of the final retail price.",
    solution: "Direct-to-Buyer Catalog & Transparent Orders",
    detail:
      "Products are listed directly under the producer's name with clear pricing, GST/COD support, and printable invoices.",
  },
  {
    problem: "Trust & payment hesitation online",
    impact: "New buyers hesitate on unfamiliar websites or prefer ordering on apps they already use.",
    solution: "COD + Verified Badges + Multi-Platform Links",
    detail:
      "District-verified seller badges, Cash on Delivery, AND direct 'Buy on Amazon / Flipkart / Myntra / Meesho' links on product pages.",
  },
  {
    problem: "Lack of photography, cataloging & tech skills",
    impact: "Rural SHGs and small workshops cannot manage websites, product shoots, or online ads on their own.",
    solution: "Done-For-You Onboarding & Content Team",
    detail:
      "Our team handles block-level product photography, Hindi/English copywriting, inventory setup, and seller training.",
  },
  {
    problem: "No centralized district livelihood data",
    impact: "Administration lacks real-time numbers on active sellers, orders fulfilled, and popular categories.",
    solution: "Live Admin & Operations Dashboard",
    detail:
      "Built-in admin portal for seller verification, order status tracking, coupons, inbox enquiries, and monthly reporting.",
  },
] as const;

const FLOW_STEPS = [
  {
    step: "01",
    title: "Producer Nominated or Applies",
    text: "Local artisans, SHGs, or FPOs submit details via /sell-with-us or through district/block nominations.",
  },
  {
    step: "02",
    title: "Verification & Product Shoot",
    text: "Admin verifies credentials; our team captures clean photos, specs, pricing, and Ramgarh origin story.",
  },
  {
    step: "03",
    title: "Live on Web & Social Media",
    text: "Products go live on tokrie.in and are promoted via Instagram Reels, Facebook, YouTube, and WhatsApp.",
  },
  {
    step: "04",
    title: "Flexible Customer Checkout",
    text: "Buyers order via COD / Online Checkout on tokrie.in OR click trusted links (Amazon, Flipkart, Myntra, Meesho).",
  },
  {
    step: "05",
    title: "Fulfilment & District Reporting",
    text: "Orders are tracked step-by-step with invoices, seller payouts, and monthly impact summaries for the DC office.",
  },
] as const;

const MANAGED_SERVICES = [
  {
    icon: Globe,
    title: "Website, Hosting & Tech Ops",
    points: [
      "Custom Next.js storefront & admin portal on tokrie.in",
      "Cloud deployment, SSL, automated backups & uptime monitoring",
      "Razorpay / COD checkout, PIN-code rules & ongoing feature updates",
    ],
  },
  {
    icon: Video,
    title: "Full Social Media Management",
    points: [
      "End-to-end handling of Instagram, Facebook & YouTube Shorts",
      "12–16 Reels, carousels & artisan story videos every month",
      "Festive campaigns (Sarhul, Karma, Diwali, Chhath, New Year gifting)",
    ],
  },
  {
    icon: Megaphone,
    title: "Digital Marketing & Outreach",
    points: [
      "Targeted Meta & Google Ads for local and pan-India buyers",
      "WhatsApp Business catalog & broadcast updates for repeat orders",
      "Corporate & CSR bulk gifting outreach (schools, PSUs, events)",
    ],
  },
  {
    icon: Camera,
    title: "On-Ground Cataloging & Shoots",
    points: [
      "Block-level visits across Ramgarh for studio-style product photos",
      "Clean product descriptions, SEO tags & packaging guidance",
      "Hands-on onboarding workshops for SHGs and local sellers",
    ],
  },
  {
    icon: ExternalLink,
    title: "Amazon / Flipkart / Meesho Sync",
    points: [
      "Assist eligible makers in listing on major marketplaces",
      "Embed verified 'Buy on Amazon / Flipkart / Myntra / Meesho' links",
      "Unified brand discovery under Ramgarh की Tokrie",
    ],
  },
  {
    icon: TrendingUp,
    title: "Monthly DC Office Analytics",
    points: [
      "Monthly review deck: sellers onboarded, orders, top categories",
      "Social reach, campaign ROI & customer feedback insights",
      "Dedicated single point of contact for district coordination",
    ],
  },
] as const;

const PRICING_TIERS = [
  {
    name: "Phase 1 · Pilot Setup & Launch",
    badge: "One-Time Setup",
    price: "₹45,000 – ₹75,000",
    cadence: "one-time (4 weeks)",
    highlight: false,
    summary:
      "Launch Ramgarh की Tokrie with a curated pilot cohort of local artisans, SHGs, and FPOs.",
    includes: [
      "Production portal setup on tokrie.in + Admin & Seller Console",
      "Onboarding & product photography for 15–25 sellers (up to 50 SKUs)",
      "Ramgarh PIN-code delivery zones, COD & payment gateway integration",
      "Brand launch kit & training session for district / seller operators",
    ],
  },
  {
    name: "Plan A · Platform & Catalog Ops",
    badge: "Tech Maintenance",
    price: "₹12,000 – ₹18,000",
    cadence: "per month",
    highlight: false,
    summary:
      "Keep the platform fast, secure, and updated while onboarding new district makers.",
    includes: [
      "Cloud hosting, SSL, database backups & security patching",
      "Ongoing seller verification & up to 25 new product uploads/month",
      "Marketplace link management (Amazon, Flipkart, Myntra, Meesho)",
      "Bug fixes, minor enhancements & monthly order/sales report",
    ],
  },
  {
    name: "Plan B · Full Growth (Tech + Social + Marketing)",
    badge: "Recommended",
    price: "₹30,000 – ₹45,000",
    cadence: "per month",
    highlight: true,
    summary:
      "Complete turnkey execution: technology, social media, content shoots, and demand generation.",
    includes: [
      "Everything in Plan A (Full Tech Ops & Catalog Management)",
      "Full Instagram, Facebook & YouTube management (12–16 Reels/posts/mo)",
      "Monthly on-ground artisan storytelling & product photography",
      "WhatsApp Business marketing, CSR/bulk gifting outreach & DC monthly deck",
      "Paid ad spend (Meta/Google) billed separately at actuals if approved",
    ],
  },
] as const;

const ROADMAP = [
  {
    phase: "Days 1 – 30 · Pilot Launch",
    title: "Foundation & First 20 Verified Makers",
    points: [
      "Finalize district guidelines & verify first 15–20 SHGs / artisans",
      "Complete product shoots, catalog setup & PIN-code delivery rules",
      "Official soft-launch presentation & social media kickoff",
    ],
  },
  {
    phase: "Days 31 – 60 · District Expansion",
    title: "All 6 Blocks & Marketplace Links",
    points: [
      "Onboard producers from Ramgarh, Patratu, Gola, Mandu, Chitarpur & Dulmi",
      "Add Amazon, Flipkart, Myntra & Meesho links on eligible products",
      "Launch weekly artisan spotlight Reels & WhatsApp buyer broadcasts",
    ],
  },
  {
    phase: "Days 61 – 90 · Scale & Gifting",
    title: "Pan-India Reach & Institutional Orders",
    points: [
      "Curated 'Made in Ramgarh' gift hampers for events, guests & CSR partners",
      "Performance review with DC office: revenue, repeat buyers & top SKUs",
      "Expand logistics partners for nationwide shipping",
    ],
  },
] as const;

export default function PitchPage() {
  return (
    <div className="min-h-screen bg-cream-100 text-ink-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-beige-300 bg-cream-100/95 backdrop-blur-xs print:static print:border-b">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0">
              <Logo showTagline={false} />
            </Link>
            <Badge variant="accent" className="hidden sm:inline-flex">
              DC Ramgarh Pitch
            </Badge>
          </div>

          <nav
            aria-label="Presentation sections"
            className="hidden items-center gap-5 text-sm font-medium text-ink-700 md:flex print:hidden"
          >
            <a href="#overview" className="hover:text-forest-700">
              Overview
            </a>
            <a href="#problems" className="hover:text-forest-700">
              Problems &amp; Solution
            </a>
            <a href="#services" className="hover:text-forest-700">
              What We Handle
            </a>
            {SHOW_PRICING ? (
              <a href="#pricing" className="hover:text-forest-700">
                Pricing
              </a>
            ) : null}
          </nav>

          <div className="flex items-center gap-2 print:hidden">
            <PrintPitchButton />
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link href="/">Live Store</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href="/admin">Admin Portal</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] space-y-16 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Hero */}
        <section id="overview" className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Proposal for Deputy Commissioner, Ramgarh</Badge>
                <Badge variant="outline">District Livelihood &amp; Digital Commerce</Badge>
              </div>
              <h1 className="font-display text-3xl tracking-tight text-ink-900 sm:text-5xl">
                Ramgarh की Tokrie
              </h1>
              <p className="text-lg font-medium text-forest-700">
                Ramgarh ka apna local bazaar — connecting local SHGs, artisans, and farmers directly with buyers everywhere.
              </p>
              <p className="max-w-2xl text-base text-ink-700">
                A complete, ready-to-launch digital marketplace and managed growth engine for Ramgarh district. Built to showcase authentic local products, simplify online &amp; Cash-on-Delivery sales, and handle end-to-end marketing, social media, and onboarding.
              </p>

              <div className="flex flex-wrap gap-3 pt-2 print:hidden">
                <Button asChild variant="primary" size="lg">
                  <Link href="/">
                    <span>Explore Live Storefront</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/products/demo-terracotta-chai-kulhad-set">
                    View Sample Product
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <a href={SHOW_PRICING ? "#pricing" : "#services"}>
                    {SHOW_PRICING ? "See Pricing & Plan" : "See What We Handle"}
                  </a>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-4">
              <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4">
                <p className="text-xs font-semibold tracking-wide text-terracotta-600 uppercase">
                  Coverage
                </p>
                <p className="mt-1 font-display text-2xl text-ink-900">6 Blocks</p>
                <p className="mt-0.5 text-xs text-ink-600">
                  Ramgarh, Patratu, Gola, Mandu, Chitarpur &amp; Dulmi
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4">
                <p className="text-xs font-semibold tracking-wide text-terracotta-600 uppercase">
                  Buying Modes
                </p>
                <p className="mt-1 font-display text-2xl text-ink-900">COD + UPI</p>
                <p className="mt-0.5 text-xs text-ink-600">
                  Plus Amazon, Flipkart, Myntra &amp; Meesho links
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4">
                <p className="text-xs font-semibold tracking-wide text-terracotta-600 uppercase">
                  Operations
                </p>
                <p className="mt-1 font-display text-2xl text-ink-900">Turnkey</p>
                <p className="mt-0.5 text-xs text-ink-600">
                  Tech, shoots, social media &amp; marketing included
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4">
                <p className="text-xs font-semibold tracking-wide text-terracotta-600 uppercase">
                  Trust Layer
                </p>
                <p className="mt-1 font-display text-2xl text-ink-900">Verified</p>
                <p className="mt-0.5 text-xs text-ink-600">
                  Admin approval before any seller goes live
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* What is this & Who it helps */}
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-eyebrow text-terracotta-600">What It Is &amp; Who Benefits</p>
            <h2 className="text-h2 text-ink-900">
              One trusted district platform for Ramgarh&apos;s makers and buyers
            </h2>
            <p className="text-base text-ink-600">
              Ramgarh की Tokrie turns scattered village crafts, SHG foods, and farm produce into an organized, trusted digital brand.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAKEHOLDERS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-2xs"
                >
                  <div className="mb-3 inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] bg-forest-100 text-forest-700">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg text-ink-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-ink-600">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Problems & Solutions */}
        <section id="problems" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-eyebrow text-terracotta-600">Problems &amp; Solutions</p>
            <h2 className="text-h2 text-ink-900">
              Solving every bottleneck local producers face today
            </h2>
          </div>

          <div className="space-y-3">
            {PROBLEM_SOLUTIONS.map((row, idx) => (
              <div
                key={row.problem}
                className="grid gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 md:grid-cols-12 md:items-center"
              >
                <div className="space-y-1 md:col-span-5">
                  <span className="text-xs font-semibold text-terracotta-600 uppercase">
                    Challenge 0{idx + 1}
                  </span>
                  <h3 className="font-semibold text-ink-900">{row.problem}</h3>
                  <p className="text-sm text-ink-600">{row.impact}</p>
                </div>

                <div className="hidden justify-center md:col-span-1 md:flex">
                  <ArrowRight className="size-5 text-forest-700" aria-hidden="true" />
                </div>

                <div className="space-y-1 rounded-[var(--radius-sm)] border border-forest-500/20 bg-forest-100/50 p-4 md:col-span-6">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-forest-800 uppercase">
                    <CheckCircle2 className="size-4 shrink-0 text-forest-700" aria-hidden="true" />
                    <span>Our Solution · {row.solution}</span>
                  </div>
                  <p className="text-sm text-ink-800">{row.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* End-to-End Flow */}
        <section className="rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200/60 p-6 sm:p-8">
          <div className="mb-6 max-w-2xl space-y-2">
            <p className="text-eyebrow text-terracotta-600">How It Works</p>
            <h2 className="text-h2 text-ink-900">
              Simple 5-step journey from village producer to doorstep
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FLOW_STEPS.map((s) => (
              <div
                key={s.step}
                className="flex flex-col justify-between rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4"
              >
                <div className="space-y-2">
                  <span className="inline-flex rounded-[var(--radius-sm)] bg-forest-700 px-2 py-0.5 text-xs font-semibold text-cream-50">
                    Step {s.step}
                  </span>
                  <h3 className="font-display text-base text-ink-900">{s.title}</h3>
                  <p className="text-xs leading-relaxed text-ink-600">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Full-Stack Execution: What else we can do */}
        <section id="services" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-eyebrow text-terracotta-600">Beyond Just A Website</p>
            <h2 className="text-h2 text-ink-900">
              End-to-end execution: Website, Social Media, Marketing &amp; Seller Support
            </h2>
            <p className="text-base text-ink-600">
              A portal only succeeds when people know about it and sellers stay supported. Our team handles the complete digital and promotional engine.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {MANAGED_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5"
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-terracotta-100 text-terracotta-700">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg text-ink-900">{svc.title}</h3>
                  </div>
                  <ul className="space-y-2 text-sm text-ink-700">
                    {svc.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-forest-700" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Probable Pricing (hidden for now via SHOW_PRICING) */}
        {SHOW_PRICING ? (
          <section id="pricing" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-eyebrow text-terracotta-600">Probable Pricing</p>
                <h2 className="text-h2 text-ink-900">
                  Flexible engagement &amp; pricing options for discussion
                </h2>
                <p className="text-sm text-ink-600">
                  Indicative estimates based on scope. Final pricing can be customized to district priorities, block coverage, and monthly campaign volume.
                </p>
              </div>
              <Badge variant="demo" className="px-3 py-1 text-xs">
                <IndianRupee className="size-3.5" aria-hidden="true" />
                <span>Indicative Proposal · Excl. GST &amp; Paid Ad Budget</span>
              </Badge>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={
                    tier.highlight
                      ? "flex flex-col justify-between rounded-[var(--radius-lg)] border-2 border-forest-700 bg-cream-50 p-6 shadow-[var(--shadow-card)]"
                      : "flex flex-col justify-between rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6"
                  }
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={tier.highlight ? "default" : "secondary"}>
                        {tier.badge}
                      </Badge>
                      {tier.highlight ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700">
                          <Sparkles className="size-3.5" aria-hidden="true" />
                          Full Service
                        </span>
                      ) : null}
                    </div>
                    <div>
                      <h3 className="font-display text-xl text-ink-900">{tier.name}</h3>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-2xl text-forest-800 sm:text-3xl">
                          {tier.price}
                        </span>
                        <span className="text-xs text-ink-600">{tier.cadence}</span>
                      </div>
                      <p className="mt-2 text-sm text-ink-600">{tier.summary}</p>
                    </div>

                    <ul className="space-y-2 border-t border-beige-300 pt-4 text-sm text-ink-800">
                      {tier.includes.map((inc) => (
                        <li key={inc} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-forest-700" aria-hidden="true" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* 90-Day Rollout Plan */}
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-eyebrow text-terracotta-600">Rollout Plan</p>
            <h2 className="text-h2 text-ink-900">90-Day District Launch Roadmap</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {ROADMAP.map((r) => (
              <div
                key={r.phase}
                className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5"
              >
                <p className="text-xs font-semibold tracking-wide text-forest-700 uppercase">
                  {r.phase}
                </p>
                <h3 className="mt-1 font-display text-lg text-ink-900">{r.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-ink-700">
                  {r.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <PackageCheck className="mt-0.5 size-4 shrink-0 text-terracotta-600" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Live Walkthrough Banner */}
        <section className="rounded-[var(--radius-lg)] bg-forest-900 p-7 text-cream-100 sm:p-10 print:bg-cream-50 print:text-ink-900 print:border print:border-beige-300">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-terracotta-500 uppercase">
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>Ready for Live Walkthrough</span>
              </div>
              <h2 className="font-display text-2xl text-cream-50 sm:text-3xl print:text-ink-900">
                Let&apos;s bring Ramgarh&apos;s local economy online together.
              </h2>
              <p className="text-sm text-cream-100/80 print:text-ink-700">
                Test the live buyer journey, trusted marketplace links, seller onboarding form, and admin console right now.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 print:hidden">
              <Button asChild variant="accent" size="lg">
                <Link href="/">
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  <span>Open Storefront</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/sell-with-us">
                  <Users className="size-4" aria-hidden="true" />
                  <span>Seller Onboarding</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/admin">
                  <Truck className="size-4" aria-hidden="true" />
                  <span>Admin Console</span>
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
