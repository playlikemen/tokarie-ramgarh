import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ramgarh की Tokrie",
    short_name: "Tokrie",
    description:
      "Ramgarh ka apna local bazaar. Products made, grown, and crafted by local businesses, artisans, and farmers in Ramgarh district, Jharkhand.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7EF",
    theme_color: "#174C37",
    orientation: "portrait",
    lang: "en-IN",
    categories: ["shopping", "food", "lifestyle"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/tokrie-logo.png", sizes: "256x256", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
