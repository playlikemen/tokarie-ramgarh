import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ContentDisclosure } from "@/components/store/content-disclosure";
import { Badge } from "@/components/ui/badge";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import { getContentPageBySlug } from "@/server/services/content";

export async function getContentMetadata(slug: string): Promise<Metadata> {
  const page = await getContentPageBySlug(slug);
  if (!page) {
    return { title: "Page Not Found" };
  }
  const title = page.seoTitle || page.title;
  const description = page.seoDescription ?? undefined;
  const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/${slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...buildSocialMetadata({ title, description, url: canonicalUrl }),
  };
}

interface ContentPageViewProps {
  slug: string;
  children?: React.ReactNode;
}

export async function ContentPageView({ slug, children }: ContentPageViewProps) {
  const page = await getContentPageBySlug(slug);
  if (!page) {
    notFound();
  }

  const hasDraftMarker = page.body.includes("[[REPLACE BEFORE LAUNCH]]");
  const cleanBody = page.body
    .replaceAll("[[REPLACE BEFORE LAUNCH]]", "")
    .trim();

  return (
    <div className="mx-auto max-w-[1040px] space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: page.title },
        ]}
      />

      <header className="space-y-3 border-b border-beige-300 pb-6">
        {hasDraftMarker ? (
          <Badge variant="demo">Template copy — Replace before launch</Badge>
        ) : null}
        <h1 className="text-h1 text-ink-900">{page.title}</h1>
      </header>

      <ContentDisclosure markdown={cleanBody} />

      {children}
    </div>
  );
}
