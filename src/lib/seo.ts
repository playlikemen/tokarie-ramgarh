import type { Metadata } from "next";

const SITE_NAME = "Ramgarh की Tokrie";

// A page-level openGraph object replaces the root one, including the root
// opengraph-image.png, so every override must carry its own image.
const DEFAULT_SOCIAL_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

interface SocialImage {
  url: string;
  alt?: string;
}

export function buildSocialMetadata({
  title,
  description,
  url,
  images,
}: {
  title: string;
  description?: string;
  url: string;
  images?: SocialImage[];
}): Pick<Metadata, "openGraph" | "twitter"> {
  const socialImages =
    images && images.length > 0 ? images : [DEFAULT_SOCIAL_IMAGE];
  return {
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title,
      description,
      url,
      images: socialImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: socialImages,
    },
  };
}
