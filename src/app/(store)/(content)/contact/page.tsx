import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/store/contact-form";
import {
  ContentPageView,
  getContentMetadata,
} from "@/components/store/content-page-view";
import { getStoreSettings } from "@/server/services/settings";

export async function generateMetadata(): Promise<Metadata> {
  return getContentMetadata("contact");
}

export default async function ContactPage() {
  const store = await getStoreSettings();

  return (
    <ContentPageView slug="contact">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 lg:col-span-4">
          <h2 className="font-display text-xl text-ink-900">Support Desk</h2>
          <div className="space-y-3 text-sm text-ink-700">
            {store.supportEmail ? (
              <p className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-forest-700" aria-hidden="true" />
                <span>{store.supportEmail}</span>
              </p>
            ) : null}
            {store.supportPhone ? (
              <p className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-forest-700" aria-hidden="true" />
                <span>{store.supportPhone}</span>
              </p>
            ) : null}
            {store.address ? (
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest-700" aria-hidden="true" />
                <span>{store.address}</span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-8">
          <ContactForm />
        </div>
      </div>
    </ContentPageView>
  );
}
