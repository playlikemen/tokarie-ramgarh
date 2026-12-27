import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans, Young_Serif } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const youngSerif = Young_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-young-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  weight: ["400", "500", "600", "700"],
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono-source",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Ramgarh की Tokrie · Ramgarh ka apna local bazaar",
    template: "%s · Ramgarh की Tokrie",
  },
  description:
    "Discover products made, grown, and crafted by local businesses, artisans, and farmers in Ramgarh district, Jharkhand.",
  applicationName: "Ramgarh की Tokrie",
  keywords: [
    "Ramgarh",
    "Jharkhand",
    "local products",
    "online marketplace",
    "handicrafts",
    "local food",
    "artisans",
    "Tokrie",
  ],
  category: "shopping",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tokrie",
  },
  formatDetection: { telephone: false, email: false, address: false },
  twitter: {
    card: "summary_large_image",
    title: "Ramgarh की Tokrie · Ramgarh ka apna local bazaar",
    description:
      "Discover products made, grown, and crafted by local businesses, artisans, and farmers in Ramgarh district, Jharkhand.",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Ramgarh की Tokrie",
    url: "/",
    title: "Ramgarh की Tokrie · Ramgarh ka apna local bazaar",
    description:
      "Discover products made, grown, and crafted by local businesses, artisans, and farmers in Ramgarh district, Jharkhand.",
  },
};

export const viewport: Viewport = {
  themeColor: "#174C37",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${youngSerif.variable} ${plusJakarta.variable} ${notoDevanagari.variable} ${jetbrainsMono.variable} min-h-full font-sans`}
    >
      <body className="min-h-full flex flex-col bg-cream-100 text-ink-900 font-sans antialiased">
        <TooltipProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-forest-700 focus:px-4 focus:py-2 focus:text-cream-50 focus:shadow-md"
          >
            Skip to main content
          </a>
          {children}
          <Toaster position="top-right" />
        </TooltipProvider>
      </body>
    </html>
  );
}
