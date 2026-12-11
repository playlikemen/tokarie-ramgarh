import type { MetadataRoute } from "next";
import { env } from "@/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/account/",
          "/checkout/",
          "/cart",
          "/wishlist",
          "/api/",
          "/dev/",
          "/pitch",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
