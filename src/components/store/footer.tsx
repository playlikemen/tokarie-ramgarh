import { cacheLife } from "next/cache";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { TokriPattern } from "@/components/shared/tokri-pattern";
import { FooterDirectory } from "@/components/store/footer-directory";
import { LanguageToggle } from "@/components/store/locale-provider";
import type { CategorySummary } from "@/server/services/catalog";
import type { LocalitySummary } from "@/server/services/sellers";
import type {
  SocialSettingsValue,
  StoreSettingsValue,
} from "@/server/validators/settings";
import { NewsletterForm } from "./newsletter-form";

interface FooterProps {
  store: StoreSettingsValue;
  social: SocialSettingsValue;
  categories: CategorySummary[];
  localities: LocalitySummary[];
}

async function getFooterYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer({
  store,
  social,
  categories,
  localities,
}: FooterProps) {
  const year = await getFooterYear();
  const socialLinks = [
    { label: "Instagram", href: social.instagram },
    { label: "Facebook", href: social.facebook },
    { label: "YouTube", href: social.youtube },
    { label: "WhatsApp", href: social.whatsapp },
  ].filter((item) => item.href && item.href.trim() !== "");

  return (
    <footer className="mt-16 bg-forest-900 text-cream-100">
      <TokriPattern className="text-forest-800" />
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-4">
            <Logo
              tone="light"
              showTagline
              name={store.name}
              tagline={store.tagline}
              logoUrl={store.logoUrl}
            />
            <p className="max-w-md text-sm text-cream-100/80">
              Made in Ramgarh. Found on Tokrie. Connecting local businesses,
              artisans, farmers, and producers across Ramgarh district with
              customers everywhere.
            </p>
            <div className="space-y-1.5 text-xs text-cream-100/75">
              {store.supportEmail ? (
                <p className="flex items-center gap-2">
                  <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{store.supportEmail}</span>
                </p>
              ) : null}
              {store.supportPhone ? (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{store.supportPhone}</span>
                </p>
              ) : null}
              {store.address ? (
                <p className="flex items-center gap-2">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{store.address}</span>
                </p>
              ) : null}
            </div>
            {socialLinks.length > 0 ? (
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-forest-700 px-2.5 py-1 text-cream-100 hover:bg-forest-800"
                  >
                    {s.label === "Instagram" ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="5" />
                        <circle cx="12" cy="12" r="4" />
                        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                      </svg>
                    ) : null}
                    {s.label === "Facebook" ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                      </svg>
                    ) : null}
                    <span>{s.label}</span>
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className="md:col-span-5">
            <FooterDirectory categories={categories} localities={localities} />
          </div>

          <div className="space-y-4 md:col-span-3">
            <div>
              <h2 className="font-sans text-xs font-semibold tracking-[0.06em] text-cream-100/70 uppercase">
                Stay in the loop
              </h2>
              <p className="mt-2.5 mb-3 text-sm text-cream-100/80">
                Receive updates when new verified Ramgarh producers and seasonal
                collections go live.
              </p>
              <NewsletterForm tone="dark" />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <span className="text-xs text-cream-100/70">Language</span>
              <LanguageToggle tone="dark" />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-forest-800 pt-6 text-xs text-cream-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {store.name}. Ramgarh district,
            Jharkhand.
          </p>
          <p>Made in Ramgarh · Found on Tokrie</p>
        </div>
      </div>
    </footer>
  );
}
