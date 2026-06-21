import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/profile/setup"],
    },
    sitemap: "https://track-mate-webpage.vercel.app/sitemap.xml",
  };
}
